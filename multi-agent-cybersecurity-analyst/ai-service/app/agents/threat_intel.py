from __future__ import annotations

import ipaddress
from typing import Any

import httpx

from app.core.config import Settings
from app.models.schemas import Citation
from app.rag.qdrant_store import QdrantKnowledgeStore


MITRE_RULES = [
    ("failed_login brute_force password", "T1110", "Brute Force"),
    ("valid account account compromise accepted password 4624", "T1078", "Valid Accounts"),
    ("privilege escalation domain admins sudo 4672", "T1078", "Valid Accounts / Privilege Escalation"),
    ("exfil large outbound bytes_out transfer", "T1041", "Exfiltration Over C2 Channel"),
    ("command_and_control c2 evil-c2 beacon", "T1071", "Application Layer Protocol"),
    ("malware suspicious hash detected", "T1204", "User Execution"),
]


def enrich_indicators(
    indicators: list[dict[str, Any]],
    logs: list[dict[str, Any]],
    knowledge_store: QdrantKnowledgeStore,
    settings: Settings,
) -> dict[str, Any]:
    """Enrich indicators using optional external feeds and local MITRE RAG."""

    text = " ".join(str(value) for log in logs for value in log.values())
    mapped = _map_mitre(text)
    citations = knowledge_store.search(f"{text} {' '.join(mapped)}", limit=5)

    enriched = []
    for indicator in indicators:
        value = str(indicator["value"])
        reputation = _local_reputation(indicator["type"], value)
        external = _external_reputation(indicator["type"], value, settings)
        if external:
            reputation.update(external)
        enriched.append({**indicator, **reputation})

    confidence = max((item.get("threat_score", 0.0) for item in enriched), default=0.2)
    return {
        "enriched_indicators": enriched,
        "mitre_techniques": mapped,
        "confidence": confidence,
        "citations": citations,
    }


def _map_mitre(text: str) -> list[str]:
    lowered = text.lower()
    techniques = []
    for terms, technique_id, _name in MITRE_RULES:
        if any(term in lowered for term in terms.split()):
            techniques.append(technique_id)
    return sorted(set(techniques)) or ["T1078"]


def _local_reputation(kind: str, value: str) -> dict[str, Any]:
    score = 0.25
    tags: list[str] = []
    if kind == "ip":
        try:
            ip = ipaddress.ip_address(value)
            if ip.is_private:
                tags.append("private-address")
                score = 0.1
            else:
                tags.append("public-address")
                score = 0.55
        except ValueError:
            score = 0.4
    if kind == "domain" and any(term in value.lower() for term in ("evil", "c2", "drop", "sync")):
        score = 0.85
        tags.append("suspicious-domain")
    if kind == "file_hash":
        score = 0.8
        tags.append("malware-indicator")
    return {"threat_score": score, "reputation": "suspicious" if score >= 0.7 else "unknown", "tags": tags}


def _external_reputation(kind: str, value: str, settings: Settings) -> dict[str, Any]:
    if kind != "ip":
        return {}
    result: dict[str, Any] = {}
    if settings.abuseipdb_api_key:
        try:
            response = httpx.get(
                "https://api.abuseipdb.com/api/v2/check",
                params={"ipAddress": value, "maxAgeInDays": "90"},
                headers={"Key": settings.abuseipdb_api_key, "Accept": "application/json"},
                timeout=5.0,
            )
            if response.status_code == 200:
                score = response.json().get("data", {}).get("abuseConfidenceScore", 0) / 100
                result["abuseipdb_confidence"] = score
                result["threat_score"] = max(float(result.get("threat_score", 0)), score)
        except Exception:
            pass
    if settings.otx_api_key:
        try:
            response = httpx.get(
                f"https://otx.alienvault.com/api/v1/indicators/IPv4/{value}/general",
                headers={"X-OTX-API-KEY": settings.otx_api_key},
                timeout=5.0,
            )
            if response.status_code == 200:
                pulses = len(response.json().get("pulse_info", {}).get("pulses", []))
                result["otx_pulse_count"] = pulses
                if pulses:
                    result["threat_score"] = max(float(result.get("threat_score", 0)), min(1.0, 0.5 + pulses / 20))
        except Exception:
            pass
    return result
