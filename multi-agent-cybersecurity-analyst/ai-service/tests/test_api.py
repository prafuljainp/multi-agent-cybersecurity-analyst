from __future__ import annotations

from fastapi.testclient import TestClient

from app.main import app


client = TestClient(app)


def test_analyze_endpoint_returns_citations() -> None:
    response = client.post(
        "/api/v1/analyze",
        json={
            "source": "pytest",
            "logs": [
                {
                    "timestamp": "2026-06-15T08:10:21Z",
                    "source": "vpn-gateway-01",
                    "event_type": "failed_login",
                    "username": "jdoe",
                    "src_ip": "203.0.113.44",
                    "message": "Failed VPN login for jdoe from 203.0.113.44",
                },
                {
                    "timestamp": "2026-06-15T08:15:44Z",
                    "source": "domain-controller-02",
                    "event_type": "privilege_escalation",
                    "username": "jdoe",
                    "src_ip": "203.0.113.44",
                    "message": "User jdoe added to Domain Admins",
                },
            ],
        },
    )
    assert response.status_code == 200
    payload = response.json()
    assert payload["risk_score"] >= 35
    assert payload["citations"]
    assert payload["traces"]
