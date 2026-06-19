# System Architecture

## Architectural Decisions

- The backend owns authentication, authorization, application data, and analyst-facing REST APIs.
- The AI service owns agent orchestration, retrieval-augmented generation, embeddings, and LLM calls.
- PostgreSQL stores users, incidents, normalized log metadata, and agent execution state.
- Elasticsearch indexes raw and normalized log documents for fast search.
- Qdrant stores vectorized MITRE ATT&CK notes, internal knowledge, historical incidents, and threat feed snippets.
- Ollama keeps inference local. The default chat model is `qwen3:8b`; the default embedding model is `bge-m3`.
- LangGraph models the incident analysis process as deterministic agent nodes with explicit trace output.

## Mermaid Diagram

```mermaid
flowchart LR
    Analyst[Security Analyst] --> Frontend[React + MUI Dashboard]
    Frontend -->|JWT REST| Backend[Spring Boot API]
    Backend -->|JPA| Postgres[(PostgreSQL)]
    Backend -->|Index/Search| Elasticsearch[(Elasticsearch OSS)]
    Backend -->|Analyze logs| AI[FastAPI AI Service]
    AI -->|LangGraph workflow| Agents[Analysis Agents]
    Agents --> LogAgent[Log Analysis]
    Agents --> IntelAgent[Threat Intel]
    Agents --> CorrAgent[Correlation]
    Agents --> RiskAgent[Risk Assessment]
    Agents --> ReportAgent[Incident Report]
    AI -->|Embeddings/Search| Qdrant[(Qdrant)]
    AI -->|LLM + embeddings| Ollama[Ollama]
    IntelAgent --> AbuseIPDB[AbuseIPDB Optional]
    IntelAgent --> OTX[AlienVault OTX Optional]
    IntelAgent --> Mitre[MITRE ATT&CK RAG]
```

## Request Flow

1. Analyst uploads or streams logs through the React dashboard.
2. Spring Boot authenticates the request with JWT and persists normalized metadata.
3. Raw logs are indexed into Elasticsearch.
4. Backend submits logs to the FastAPI AI service for asynchronous analysis.
5. LangGraph executes analysis, enrichment, correlation, risk assessment, and report generation.
6. Qdrant retrieval supplies citations for every report and chat answer.
7. Backend stores resulting incidents and exposes them to the dashboard.
