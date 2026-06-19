# Qdrant Collection Design

The AI service creates one primary collection by default.

## `cyber_knowledge`

- Vector size: `1024`
- Distance: cosine
- Embedding model: `bge-m3` through Ollama

Payload fields:

| Field | Type | Description |
| --- | --- | --- |
| `doc_id` | keyword | Stable source document id |
| `source_type` | keyword | `mitre`, `historical_incident`, `threat_feed`, `internal_kb` |
| `title` | keyword | Display title for citation |
| `url` | keyword | Source URL or internal URI |
| `text` | text | Chunk text |
| `techniques` | keyword[] | MITRE ATT&CK technique ids when available |
| `tags` | keyword[] | Security tags |
| `created_at` | datetime | Index timestamp |

Every AI answer includes citations from retrieved Qdrant payloads. If Qdrant or Ollama is unavailable in local development, the service falls back to deterministic embeddings so tests remain runnable, but Docker deployment should use real Ollama embeddings.
