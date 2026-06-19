from __future__ import annotations

from typing import Any, TypedDict

from langgraph.graph import END, StateGraph

from app.agents.correlation import correlate_events
from app.agents.log_analysis import analyze_logs
from app.agents.report import generate_report
from app.agents.risk import assess_risk
from app.agents.threat_intel import enrich_indicators
from app.core.config import Settings
from app.models.schemas import AgentTrace, Citation
from app.rag.ollama import OllamaClient
from app.rag.qdrant_store import QdrantKnowledgeStore


class AgentState(TypedDict, total=False):
    logs: list[dict[str, Any]]
    source: str
    summary: str
    indicators: list[dict[str, Any]]
    anomalies: list[dict[str, Any]]
    threat_intel: dict[str, Any]
    timeline: list[dict[str, Any]]
    attack_chain: list[str]
    risk_score: int
    severity: str
    risk: dict[str, Any]
    report: dict[str, Any]
    citations: list[Citation]
    traces: list[AgentTrace]
    mitre_techniques: list[str]
    title: str


def build_workflow(settings: Settings, knowledge_store: QdrantKnowledgeStore, ollama: OllamaClient):
    graph = StateGraph(AgentState)

    def log_analysis_node(state: AgentState) -> AgentState:
        result = analyze_logs(state["logs"])
        trace = AgentTrace(agent="Log Analysis Agent", details={"indicator_count": len(result["indicators"]), "anomalies": result["anomalies"]})
        return {
            **state,
            "summary": result["summary"],
            "indicators": result["indicators"],
            "anomalies": result["anomalies"],
            "traces": [*state.get("traces", []), trace],
        }

    def threat_intel_node(state: AgentState) -> AgentState:
        result = enrich_indicators(state.get("indicators", []), state["logs"], knowledge_store, settings)
        citations = result.pop("citations")
        trace = AgentTrace(
            agent="Threat Intelligence Agent",
            details={"mitre_techniques": result["mitre_techniques"], "confidence": result["confidence"]},
            citations=citations,
        )
        return {
            **state,
            "threat_intel": result,
            "mitre_techniques": result["mitre_techniques"],
            "citations": [*state.get("citations", []), *citations],
            "traces": [*state.get("traces", []), trace],
        }

    def correlation_node(state: AgentState) -> AgentState:
        result = correlate_events(state["logs"], state.get("threat_intel", {}))
        trace = AgentTrace(agent="Correlation Agent", details={"attack_chain": result["attack_chain"], "timeline_events": len(result["timeline"])})
        return {
            **state,
            "timeline": result["timeline"],
            "attack_chain": result["attack_chain"],
            "traces": [*state.get("traces", []), trace],
        }

    def risk_node(state: AgentState) -> AgentState:
        correlation = {"timeline": state.get("timeline", []), "attack_chain": state.get("attack_chain", [])}
        result = assess_risk(state["logs"], state.get("anomalies", []), state.get("threat_intel", {}), correlation)
        trace = AgentTrace(agent="Risk Assessment Agent", details=result)
        return {
            **state,
            "risk": result,
            "risk_score": result["risk_score"],
            "severity": result["severity"],
            "traces": [*state.get("traces", []), trace],
        }

    def report_node(state: AgentState) -> AgentState:
        correlation = {"timeline": state.get("timeline", []), "attack_chain": state.get("attack_chain", [])}
        citations = _dedupe_citations(state.get("citations", []))
        report = generate_report(
            state.get("summary", ""),
            state.get("indicators", []),
            state.get("threat_intel", {}),
            correlation,
            state.get("risk", {}),
            citations,
            ollama,
        )
        title = _title(state.get("severity", "LOW"), state.get("attack_chain", []))
        trace = AgentTrace(agent="Incident Report Agent", details={"citation_count": len(citations)})
        return {
            **state,
            "title": title,
            "report": report,
            "citations": citations,
            "traces": [*state.get("traces", []), trace],
        }

    graph.add_node("log_analysis_agent", log_analysis_node)
    graph.add_node("threat_intelligence_agent", threat_intel_node)
    graph.add_node("correlation_agent", correlation_node)
    graph.add_node("risk_assessment_agent", risk_node)
    graph.add_node("incident_report_agent", report_node)
    graph.set_entry_point("log_analysis_agent")
    graph.add_edge("log_analysis_agent", "threat_intelligence_agent")
    graph.add_edge("threat_intelligence_agent", "correlation_agent")
    graph.add_edge("correlation_agent", "risk_assessment_agent")
    graph.add_edge("risk_assessment_agent", "incident_report_agent")
    graph.add_edge("incident_report_agent", END)
    return graph.compile()


def _dedupe_citations(citations: list[Citation]) -> list[Citation]:
    deduped: dict[str, Citation] = {}
    for citation in citations:
        deduped[citation.doc_id] = citation
    return list(deduped.values())


def _title(severity: str, attack_chain: list[str]) -> str:
    if attack_chain:
        return f"{severity.title()} risk incident: {' -> '.join(attack_chain)}"
    return f"{severity.title()} risk suspicious activity"
