from __future__ import annotations

import json
from typing import Any

from app.models.schemas import Citation
from app.rag.ollama import OllamaClient


def generate_report(
    summary: str,
    indicators: list[dict[str, Any]],
    threat_intel: dict[str, Any],
    correlation: dict[str, Any],
    risk: dict[str, Any],
    citations: list[Citation],
    ollama: OllamaClient,
) -> dict[str, Any]:
    """Generate an explainable incident report with required citations."""

    remediation = _recommended_actions(correlation.get("attack_chain", []), threat_intel.get("mitre_techniques", []))
    prompt = f"""
You are a cybersecurity incident analyst. Produce a concise incident report using only the evidence below.
Every claim must be supported by the provided citations.

Summary: {summary}
Risk: {risk}
Indicators: {json.dumps(indicators[:20])}
Threat intelligence: {json.dumps(threat_intel, default=str)[:4000]}
Timeline: {json.dumps(correlation.get("timeline", []), default=str)[:4000]}
Citations: {json.dumps([citation.model_dump() for citation in citations], default=str)}
"""
    narrative = ollama.generate(prompt)
    citation_ids = [citation.doc_id for citation in citations]
    return {
        "executive_summary": summary,
        "timeline": correlation.get("timeline", []),
        "indicators_of_compromise": indicators,
        "mitre_attack_techniques": threat_intel.get("mitre_techniques", []),
        "risk_score": risk.get("risk_score"),
        "severity": risk.get("severity"),
        "risk_components": risk.get("components", {}),
        "recommended_remediation_actions": remediation,
        "narrative": narrative,
        "citation_ids": citation_ids,
    }


def _recommended_actions(attack_chain: list[str], techniques: list[str]) -> list[str]:
    actions = {
        "Disable or reset suspected compromised accounts and revoke active sessions.",
        "Collect endpoint, authentication, and network telemetry for the incident window.",
        "Preserve relevant logs and create an incident review task for affected assets.",
    }
    if "Credential Access" in attack_chain or "T1110" in techniques:
        actions.add("Enforce MFA, lock out repeated failures, and review password spray detections.")
    if "Privilege Escalation" in attack_chain or "T1078" in techniques:
        actions.add("Review privileged group changes and remove unauthorized memberships.")
    if "Command and Control" in attack_chain or "T1071" in techniques:
        actions.add("Block suspicious domains and inspect proxy/firewall traffic for beaconing.")
    if "Exfiltration" in attack_chain or "T1041" in techniques:
        actions.add("Identify transferred data, block destination endpoints, and start data exposure assessment.")
    return sorted(actions)
