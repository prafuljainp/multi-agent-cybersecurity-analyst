# REST API Specification

The backend exposes OpenAPI documentation at `/swagger-ui/index.html`. The AI service exposes OpenAPI documentation at `/docs`.

## Backend APIs

| Method | Path | Description |
| --- | --- | --- |
| `POST` | `/api/auth/register` | Register analyst or administrator |
| `POST` | `/api/auth/login` | Exchange credentials for a JWT |
| `GET` | `/api/incidents` | List incidents |
| `GET` | `/api/incidents/{id}` | Get incident details |
| `GET` | `/api/incidents/stats` | Dashboard metrics |
| `POST` | `/api/logs/ingest` | Ingest logs through REST |
| `POST` | `/api/logs/upload` | Upload JSON, CSV, syslog, or Windows Event Log export |
| `POST` | `/api/logs/stream/simulate` | Generate a real-time log stream simulation |
| `GET` | `/api/logs/search` | Search indexed logs |
| `POST` | `/api/ai/chat` | Ask incident or threat intelligence questions |

## AI Service APIs

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/v1/health` | Service and dependency health |
| `POST` | `/api/v1/analyze` | Execute the LangGraph incident workflow |
| `POST` | `/api/v1/chat` | RAG-backed AI analyst chat |
| `POST` | `/api/v1/rag/index` | Index MITRE/internal/threat/historical documents |
