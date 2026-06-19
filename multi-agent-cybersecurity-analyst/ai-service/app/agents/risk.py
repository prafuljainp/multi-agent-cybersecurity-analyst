from __future__ import annotations

from typing import Any


def assess_risk(
    logs: list[dict[str, Any]],
    anomalies: list[dict[str, Any]],
    threat_intel: dict[str, Any],
    correlation: dict[str, Any],
) -> dict[str, Any]:
    """Calculate risk score from confidence, criticality, frequency, and severity."""

    confidence_component = int(float(threat_intel.get("confidence", 0.2)) * 30)
    frequency_component = min(20, len(logs) * 4)
    criticality_component = _asset_criticality(logs)
    severity_component = _attack_severity(anomalies, correlation.get("attack_chain", []))
    score = max(0, min(100, confidence_component + frequency_component + criticality_component + severity_component))
    return {
        "risk_score": score,
        "severity": _severity(score),
        "components": {
            "threat_intelligence_confidence": confidence_component,
            "asset_criticality": criticality_component,
            "event_frequency": frequency_component,
            "attack_severity": severity_component,
        },
    }


def _asset_criticality(logs: list[dict[str, Any]]) -> int:
    text = " ".join(str(log.get("source") or log.get("ingest_source") or log.get("Computer") or "") for log in logs).lower()
    if any(term in text for term in ("dc", "domain-controller", "win-dc")):
        return 20
    if any(term in text for term in ("file", "vpn", "firewall", "edr")):
        return 15
    return 8


def _attack_severity(anomalies: list[dict[str, Any]], attack_chain: list[str]) -> int:
    chain = set(attack_chain)
    score = 0
    if "Credential Access" in chain:
        score += 10
    if "Account Compromise" in chain:
        score += 15
    if "Privilege Escalation" in chain:
        score += 20
    if "Command and Control" in chain:
        score += 15
    if "Exfiltration" in chain:
        score += 25
    if any(anomaly.get("type") == "brute_force" for anomaly in anomalies):
        score += 5
    return min(30, score)


def _severity(score: int) -> str:
    if score >= 85:
        return "CRITICAL"
    if score >= 65:
        return "HIGH"
    if score >= 35:
        return "MEDIUM"
    return "LOW"
