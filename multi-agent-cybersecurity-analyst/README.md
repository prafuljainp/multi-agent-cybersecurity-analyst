# Multi-Agent Cybersecurity Analyst

An agentic, local-first cybersecurity analysis platform for ingesting security logs, enriching indicators, correlating events, scoring incident risk, and generating explainable incident reports with citations.

## Stack

- Frontend: React, Vite, Material UI, Apache ECharts
- Backend: Java Spring Boot, Spring Security, JWT, OpenAPI
- AI service: Python FastAPI, LangGraph, Ollama, Qdrant RAG
- Storage: PostgreSQL, Qdrant, Elasticsearch OSS
- Deployment: Docker Compose

## Quick Start

1. Copy environment defaults:

   ```bash
   cp .env.example .env
   ```

2. Start Ollama and pull local models:

   ```bash
   docker compose up -d ollama
   docker exec -it cyber-ollama ollama pull qwen3:8b
   docker exec -it cyber-ollama ollama pull bge-m3
   ```

3. Start the full stack:

   ```bash
   docker compose up --build
   ```

4. Open:

   - Frontend: http://localhost:5173
   - Backend OpenAPI: http://localhost:8080/swagger-ui/index.html
   - AI service OpenAPI: http://localhost:8000/docs
   - Qdrant dashboard: http://localhost:6333/dashboard

Default administrator credentials are loaded from `.env`:

- `admin@example.com`
- `Admin123!`

For anything beyond local demos, change `JWT_SECRET`, `ADMIN_PASSWORD`, and `AI_SERVICE_API_KEY` before starting the stack. Self-registration is disabled by default; set `REGISTRATION_ENABLED=true` only for trusted development environments.

## Development Order

This repository is organized to support incremental delivery:

1. Docker environment setup
2. Spring Boot backend
3. FastAPI AI service
4. PostgreSQL and Qdrant integration
5. LangGraph agents
6. Elasticsearch integration
7. React dashboard
8. AI chat interface
9. Testing and optimization

## Local Development

Backend:

```bash
cd backend
mvn spring-boot:run
```

Backend without PostgreSQL for quick UI testing:

```bash
cd backend
mvn spring-boot:run -Dspring-boot.run.profiles=local -Dspring-boot.run.arguments=--server.port=8081
```

AI service:

```bash
cd ai-service
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

Frontend:

```bash
cd frontend
npm install
npm run dev
```

Point Vite at the local-profile backend:

```bash
VITE_API_BASE_URL=http://localhost:8081/api npm run dev
```

PowerShell:

```powershell
$env:VITE_API_BASE_URL = "http://localhost:8081/api"
npm run dev
```

## Quality Gates

Run these before opening a pull request:

```bash
cd backend && mvn test
cd ../ai-service && pytest
cd ../frontend && npm run lint && npm run build
```

## Sample Data

Use files in `datasets/` to test upload, ingestion, and AI analysis. They include JSON, CSV, syslog, and Windows Event Log exports.

## Architecture Docs

- [System architecture](docs/architecture.md)
- [Database schema](docs/database-schema.md)
- [Qdrant collection design](docs/qdrant-collections.md)
- [LangGraph workflow](docs/langgraph-workflow.md)
- [REST API specification](docs/api-spec.md)
- [Development roadmap](docs/roadmap.md)
