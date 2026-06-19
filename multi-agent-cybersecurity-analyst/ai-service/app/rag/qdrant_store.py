from __future__ import annotations

import logging
from datetime import datetime, timezone
from uuid import uuid5, NAMESPACE_URL

import httpx

from app.core.config import Settings
from app.models.schemas import Citation, RagDocument
from app.rag.ollama import OllamaClient

logger = logging.getLogger(__name__)


DEFAULT_DOCUMENTS: list[RagDocument] = [
    RagDocument(
        doc_id="mitre-t1110",
        source_type="mitre",
        title="MITRE ATT&CK T1110 Brute Force",
        url="https://attack.mitre.org/techniques/T1110/",
        techniques=["T1110"],
        tags=["authentication", "credential-access"],
        text="Adversaries may use brute force techniques to gain access to accounts when passwords are unknown or weak.",
    ),
    RagDocument(
        doc_id="mitre-t1078",
        source_type="mitre",
        title="MITRE ATT&CK T1078 Valid Accounts",
        url="https://attack.mitre.org/techniques/T1078/",
        techniques=["T1078"],
        tags=["persistence", "defense-evasion", "privilege-escalation"],
        text="Adversaries may obtain and abuse credentials of existing accounts as a means of gaining access and elevated privileges.",
    ),
    RagDocument(
        doc_id="mitre-t1041",
        source_type="mitre",
        title="MITRE ATT&CK T1041 Exfiltration Over C2 Channel",
        url="https://attack.mitre.org/techniques/T1041/",
        techniques=["T1041"],
        tags=["exfiltration"],
        text="Adversaries may steal data by exfiltrating it over an existing command and control channel.",
    ),
    RagDocument(
        doc_id="mitre-t1071",
        source_type="mitre",
        title="MITRE ATT&CK T1071 Application Layer Protocol",
        url="https://attack.mitre.org/techniques/T1071/",
        techniques=["T1071"],
        tags=["command-and-control"],
        text="Adversaries may communicate using application layer protocols to avoid detection and blend in with normal traffic.",
    ),
    RagDocument(
        doc_id="internal-kb-privilege-escalation",
        source_type="internal_kb",
        title="Internal playbook: suspected privilege escalation",
        url="internal://playbooks/privilege-escalation",
        techniques=["T1078"],
        tags=["remediation", "identity"],
        text="For suspected privilege escalation, disable the account, revoke sessions, review group membership changes, rotate credentials, and collect host telemetry.",
    ),
    RagDocument(
        doc_id="historical-incident-vpn-compromise",
        source_type="historical_incident",
        title="Historical incident: VPN brute force to data exfiltration",
        url="internal://incidents/vpn-bruteforce-2025",
        techniques=["T1110", "T1078", "T1041"],
        tags=["vpn", "exfiltration"],
        text="A prior incident began with repeated VPN failures, followed by a successful login, privileged group changes, and outbound file transfer.",
    ),
]


class QdrantKnowledgeStore:
    """Qdrant-backed knowledge store used for cited RAG responses."""

    def __init__(self, settings: Settings, ollama: OllamaClient) -> None:
        self.settings = settings
        self.ollama = ollama
        self.client = httpx.Client(base_url=settings.qdrant_url, timeout=5.0)

    def ensure_collection(self) -> None:
        try:
            response = self.client.get(f"/collections/{self.settings.qdrant_collection}")
            if response.status_code == 404:
                self.client.put(
                    f"/collections/{self.settings.qdrant_collection}",
                    json={
                        "vectors": {
                            "size": self.settings.vector_size,
                            "distance": "Cosine",
                        }
                    },
                )
        except Exception as exc:  # pragma: no cover - dependency fallback
            logger.warning("Qdrant collection setup skipped: %s", exc)

    def seed_defaults(self) -> None:
        self.index_documents(DEFAULT_DOCUMENTS)

    def index_documents(self, documents: list[RagDocument]) -> int:
        self.ensure_collection()
        points: list[dict[str, object]] = []
        for document in documents:
            points.append({
                "id": str(uuid5(NAMESPACE_URL, document.doc_id)),
                "vector": self.ollama.embed(document.text),
                "payload": {
                    "doc_id": document.doc_id,
                    "source_type": document.source_type,
                    "title": document.title,
                    "url": document.url,
                    "text": document.text,
                    "techniques": document.techniques,
                    "tags": document.tags,
                    "created_at": datetime.now(timezone.utc).isoformat(),
                },
            })
        try:
            if points:
                self.client.put(
                    f"/collections/{self.settings.qdrant_collection}/points",
                    params={"wait": "true"},
                    json={"points": points},
                )
        except Exception as exc:  # pragma: no cover - dependency fallback
            logger.warning("Qdrant upsert skipped: %s", exc)
        return len(documents)

    def search(self, query: str, limit: int = 5) -> list[Citation]:
        self.ensure_collection()
        vector = self.ollama.embed(query)
        try:
            response = self.client.post(
                f"/collections/{self.settings.qdrant_collection}/points/search",
                json={"vector": vector, "limit": limit, "with_payload": True},
            )
            response.raise_for_status()
            results = response.json().get("result", [])
            citations = [self._to_citation(result.get("payload", {})) for result in results]
            if citations:
                return citations
        except Exception as exc:  # pragma: no cover - dependency fallback
            logger.warning("Qdrant search fallback used: %s", exc)
        return self._fallback_search(query, limit)

    def health(self) -> dict[str, object]:
        try:
            response = self.client.get("/healthz")
            return {"ok": response.status_code < 500, "status_code": response.status_code}
        except Exception as exc:
            return {"ok": False, "error": str(exc)}

    def _fallback_search(self, query: str, limit: int) -> list[Citation]:
        tokens = {token.lower() for token in query.replace("-", " ").split() if len(token) > 2}

        def score(document: RagDocument) -> int:
            text = f"{document.title} {document.text} {' '.join(document.tags)} {' '.join(document.techniques)}".lower()
            return sum(1 for token in tokens if token in text)

        ranked = sorted(DEFAULT_DOCUMENTS, key=score, reverse=True)
        return [
            Citation(
                doc_id=document.doc_id,
                title=document.title,
                source_type=document.source_type,
                url=document.url,
                snippet=document.text[:300],
            )
            for document in ranked[:limit]
        ]

    def _to_citation(self, payload: dict[str, object]) -> Citation:
        text = str(payload.get("text", ""))
        return Citation(
            doc_id=str(payload.get("doc_id", "unknown")),
            title=str(payload.get("title", "Untitled source")),
            source_type=str(payload.get("source_type", "unknown")),
            url=str(payload.get("url")) if payload.get("url") else None,
            snippet=text[:300],
        )
