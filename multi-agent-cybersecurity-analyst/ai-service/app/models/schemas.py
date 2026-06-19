from __future__ import annotations

from datetime import datetime
from typing import Any
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class LogEvent(BaseModel):
    """Flexible normalized security log event."""

    model_config = ConfigDict(extra="allow")

    timestamp: datetime | None = None
    source: str | None = None
    event_type: str | None = None
    username: str | None = None
    src_ip: str | None = None
    dest_ip: str | None = None
    dest_domain: str | None = None
    message: str | None = None


class Citation(BaseModel):
    doc_id: str
    title: str
    source_type: str
    snippet: str
    url: str | None = None


class AgentTrace(BaseModel):
    agent: str
    status: str = "completed"
    details: dict[str, Any] = Field(default_factory=dict)
    citations: list[Citation] = Field(default_factory=list)


class AnalysisRequest(BaseModel):
    logs: list[dict[str, Any]]
    source: str = "api"


class AnalysisResponse(BaseModel):
    title: str
    summary: str
    risk_score: int
    severity: str
    mitre_techniques: list[str]
    report: dict[str, Any]
    citations: list[Citation]
    traces: list[AgentTrace]


class ChatRequest(BaseModel):
    question: str
    incident_id: UUID | None = None


class ChatResponse(BaseModel):
    answer: str
    citations: list[Citation]


class RagDocument(BaseModel):
    doc_id: str
    source_type: str
    title: str
    text: str
    url: str | None = None
    tags: list[str] = Field(default_factory=list)
    techniques: list[str] = Field(default_factory=list)


class RagIndexRequest(BaseModel):
    documents: list[RagDocument]


class RagIndexResponse(BaseModel):
    indexed: int
