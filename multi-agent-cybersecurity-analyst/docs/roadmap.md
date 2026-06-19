# Development Roadmap

## Phase 1: Local Platform Foundation

- Docker Compose with PostgreSQL, Qdrant, Elasticsearch OSS, Ollama, backend, AI service, and frontend.
- Seed administrator account.
- Health checks and OpenAPI documentation.

## Phase 2: Ingestion and Search

- Robust parsers for JSON, CSV, syslog, and Windows Event Log exports.
- Elasticsearch index templates and retention settings.
- Streaming simulation for demos and test environments.

## Phase 3: Agent Quality

- Extend LangGraph state with analyst feedback.
- Add task queues for long-running investigations.
- Add red-team scenario datasets and golden test reports.

## Phase 4: Threat Intelligence

- Harden AbuseIPDB and OTX rate limiting.
- Add local STIX/TAXII import.
- Add confidence decay and source weighting.

## Phase 5: Production Hardening

- External secrets provider integration.
- Audit logging and immutable incident history.
- Multi-tenant RBAC and SSO.
- CI pipeline with container scans, unit tests, integration tests, and contract tests.
