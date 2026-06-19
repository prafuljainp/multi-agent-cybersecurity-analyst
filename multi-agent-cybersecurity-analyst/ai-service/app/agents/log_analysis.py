from __future__ import annotations

import re
from collections import Counter
from typing import Any

IP_RE = re.compile(r"\b(?:\d{1,3}\.){3}\d{1,3}\b")
DOMAIN_RE = re.compile(r"\b(?:[a-zA-Z0-9-]+\.)+[a-zA-Z]{2,}\b")
HASH_RE = re.compile(r"\b[a-fA-F0-9]{32}\b|\b[a-fA-F0-9]{40}\b|\b[a-fA-F0-9]{64}\b")


def analyze_logs(logs: list[dict[str, Any]]) -> dict[str, Any]:
    """Parse and summarize logs while extracting indicators of compromise."""

    indicators: list[dict[str, Any]] = []
    event_counter: Counter[str] = Counter()
    username_counter: Counter[str] = Counter()
    failed_logins = 0
    suspicious_events: list[str] = []

    for log in logs:
        text = " ".join(str(value) for value in log.values() if value is not None)
        event_type = str(log.get("event_type") or log.get("EventId") or log.get("event") or "unknown").lower()
        event_counter[event_type] += 1

        username = str(log.get("username") or log.get("TargetUserName") or "").strip()
        if username:
            username_counter[username] += 1
            indicators.append(_indicator("username", username, 0.55, text))

        for ip in set(IP_RE.findall(text)):
            indicators.append(_indicator("ip", ip, 0.65, text))
        for domain in set(DOMAIN_RE.findall(text)):
            if not domain.endswith(".local"):
                indicators.append(_indicator("domain", domain, 0.7, text))
        for file_hash in set(HASH_RE.findall(text)):
            indicators.append(_indicator("file_hash", file_hash.lower(), 0.8, text))

        lowered = text.lower()
        if "failed" in lowered and "login" in lowered:
            failed_logins += 1
        if any(term in lowered for term in ("privilege", "domain admins", "sudo", "4672")):
            suspicious_events.append("privilege_escalation")
        if any(term in lowered for term in ("exfil", "large outbound", "bytes_out")):
            suspicious_events.append("data_exfiltration")
        if any(term in lowered for term in ("c2", "command_and_control", "malware")):
            suspicious_events.append("malware_or_c2")

    deduped_indicators = _dedupe_indicators(indicators)
    anomalies = []
    if failed_logins >= 3:
        anomalies.append({"type": "brute_force", "confidence": 0.8, "evidence": f"{failed_logins} failed login events"})
    anomalies.extend({"type": event, "confidence": 0.75, "evidence": event.replace("_", " ")} for event in sorted(set(suspicious_events)))

    top_events = ", ".join(f"{event}:{count}" for event, count in event_counter.most_common(5)) or "no events"
    top_users = ", ".join(f"{user}:{count}" for user, count in username_counter.most_common(5)) or "no users"
    summary = f"Analyzed {len(logs)} logs. Top event types: {top_events}. Top users: {top_users}. Extracted {len(deduped_indicators)} indicators."

    return {
        "summary": summary,
        "indicators": deduped_indicators,
        "anomalies": anomalies,
        "event_counts": dict(event_counter),
    }


def _indicator(kind: str, value: str, confidence: float, evidence: str) -> dict[str, Any]:
    return {"type": kind, "value": value, "confidence": confidence, "evidence": evidence[:240]}


def _dedupe_indicators(indicators: list[dict[str, Any]]) -> list[dict[str, Any]]:
    deduped: dict[tuple[str, str], dict[str, Any]] = {}
    for indicator in indicators:
        key = (indicator["type"], indicator["value"])
        if key not in deduped or indicator["confidence"] > deduped[key]["confidence"]:
            deduped[key] = indicator
    return list(deduped.values())
