from __future__ import annotations

from datetime import datetime, timezone
from typing import Any


def correlate_events(logs: list[dict[str, Any]], threat_intel: dict[str, Any]) -> dict[str, Any]:
    """Build an incident timeline and high-level attack chain."""

    timeline = []
    for log in sorted(logs, key=_timestamp):
        text = " ".join(str(value) for value in log.values() if value is not None)
        timeline.append(
            {
                "timestamp": _timestamp(log).isoformat(),
                "source": log.get("source") or log.get("ingest_source") or log.get("Computer") or "unknown",
                "event_type": log.get("event_type") or log.get("EventId") or "unknown",
                "description": text[:300],
                "stage": _stage(text),
            }
        )

    stages = [entry["stage"] for entry in timeline]
    attack_chain = []
    for stage in ("Reconnaissance", "Credential Access", "Account Compromise", "Privilege Escalation", "Command and Control", "Exfiltration"):
        if stage in stages:
            attack_chain.append(stage)

    if not attack_chain and threat_intel.get("mitre_techniques"):
        attack_chain.append("Suspicious Activity")

    return {"timeline": timeline, "attack_chain": attack_chain}


def _timestamp(log: dict[str, Any]) -> datetime:
    value = log.get("timestamp") or log.get("@timestamp") or log.get("TimeCreated") or log.get("event_time")
    if isinstance(value, datetime):
        return value
    if isinstance(value, str):
        try:
            return datetime.fromisoformat(value.replace("Z", "+00:00"))
        except ValueError:
            pass
    return datetime.now(timezone.utc)


def _stage(text: str) -> str:
    lowered = text.lower()
    if "failed" in lowered and "login" in lowered:
        return "Credential Access"
    if "accepted password" in lowered or "4624" in lowered:
        return "Account Compromise"
    if any(term in lowered for term in ("privilege", "domain admins", "sudo", "4672")):
        return "Privilege Escalation"
    if any(term in lowered for term in ("c2", "command_and_control", "beacon")):
        return "Command and Control"
    if any(term in lowered for term in ("exfil", "large outbound", "bytes_out", "transfer")):
        return "Exfiltration"
    return "Suspicious Activity"
