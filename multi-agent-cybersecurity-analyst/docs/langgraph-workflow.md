# LangGraph Workflow

```mermaid
stateDiagram-v2
    [*] --> LogAnalysis
    LogAnalysis --> ThreatIntelligence
    ThreatIntelligence --> Correlation
    Correlation --> RiskAssessment
    RiskAssessment --> IncidentReport
    IncidentReport --> [*]
```

## State Contract

The LangGraph state contains:

- `logs`: input log records
- `indicators`: extracted IP addresses, domains, hashes, and usernames
- `summary`: log analysis summary
- `threat_intel`: indicator reputation and MITRE mappings
- `timeline`: correlated event timeline
- `attack_chain`: ordered attack chain stages
- `risk_score`: 0-100 score
- `severity`: Low, Medium, High, or Critical
- `report`: explainable incident report
- `citations`: retrieved Qdrant citations
- `traces`: agent execution traces for the dashboard

## Agents

1. Log Analysis Agent: parses logs, detects anomalies, extracts indicators, and summarizes activity.
2. Threat Intelligence Agent: enriches indicators using optional AbuseIPDB and OTX keys plus MITRE ATT&CK RAG.
3. Correlation Agent: links events into timelines and attack chains.
4. Risk Assessment Agent: scores incidents using confidence, asset criticality, event frequency, and attack severity.
5. Incident Report Agent: generates a cited report with remediation actions.
