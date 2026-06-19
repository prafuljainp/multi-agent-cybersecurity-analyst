from __future__ import annotations

from fastapi import APIRouter, Request

from app.models.schemas import AnalysisRequest, AnalysisResponse, ChatRequest, ChatResponse, RagIndexRequest, RagIndexResponse

router = APIRouter(prefix="/api/v1")


@router.get("/health")
def health(request: Request) -> dict[str, object]:
    return {
        "service": "ok",
        "ollama": request.app.state.ollama.health(),
        "qdrant": request.app.state.knowledge_store.health(),
    }


@router.post("/analyze", response_model=AnalysisResponse)
def analyze(request_body: AnalysisRequest, request: Request) -> AnalysisResponse:
    state = request.app.state.workflow.invoke(
        {"logs": request_body.logs, "source": request_body.source, "traces": [], "citations": []}
    )
    return AnalysisResponse(
        title=state.get("title", "AI detected security incident"),
        summary=state.get("summary", ""),
        risk_score=state.get("risk_score", 0),
        severity=state.get("severity", "LOW"),
        mitre_techniques=state.get("mitre_techniques", []),
        report=state.get("report", {}),
        citations=state.get("citations", []),
        traces=state.get("traces", []),
    )


@router.post("/chat", response_model=ChatResponse)
def chat(request_body: ChatRequest, request: Request) -> ChatResponse:
    citations = request.app.state.knowledge_store.search(request_body.question, limit=5)
    citation_text = "\n".join(f"[{citation.doc_id}] {citation.title}: {citation.snippet}" for citation in citations)
    prompt = f"""
Answer the analyst's question using the cited knowledge below.
Question: {request_body.question}
Incident id: {request_body.incident_id or "not provided"}
Citations:
{citation_text}

Return a direct answer and mention the citation ids that support it.
"""
    answer = request.app.state.ollama.generate(prompt)
    if "Local LLM unavailable" in answer:
        answer = f"{answer} Relevant sources: {', '.join(citation.doc_id for citation in citations)}."
    return ChatResponse(answer=answer, citations=citations)


@router.post("/rag/index", response_model=RagIndexResponse)
def index_documents(request_body: RagIndexRequest, request: Request) -> RagIndexResponse:
    indexed = request.app.state.knowledge_store.index_documents(request_body.documents)
    return RagIndexResponse(indexed=indexed)
