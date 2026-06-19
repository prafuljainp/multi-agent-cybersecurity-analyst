from __future__ import annotations

from app.agents.log_analysis import analyze_logs
from app.agents.risk import assess_risk


def test_log_analysis_extracts_indicators() -> None:
    result = analyze_logs(
        [
            {
                "timestamp": "2026-06-15T08:10:21Z",
                "event_type": "failed_login",
                "username": "jdoe",
                "src_ip": "203.0.113.44",
                "message": "Failed VPN login for jdoe from 203.0.113.44",
            },
            {
                "timestamp": "2026-06-15T08:12:21Z",
                "event_type": "malware_detected",
                "message": "Detected suspicious hash 44d88612fea8a8f36de82e1278abb02f",
            },
        ]
    )
    values = {indicator["value"] for indicator in result["indicators"]}
    assert "203.0.113.44" in values
    assert "44d88612fea8a8f36de82e1278abb02f" in values


def test_risk_assessment_classifies_high_chain() -> None:
    result = assess_risk(
        logs=[{"source": "domain-controller-01"} for _ in range(6)],
        anomalies=[{"type": "brute_force", "confidence": 0.8}],
        threat_intel={"confidence": 0.9},
        correlation={"attack_chain": ["Credential Access", "Privilege Escalation", "Exfiltration"]},
    )
    assert result["risk_score"] >= 65
    assert result["severity"] in {"HIGH", "CRITICAL"}
