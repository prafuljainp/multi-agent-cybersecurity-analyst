# Database Schema

The backend manages relational data in PostgreSQL. Flyway migration `V1__init.sql` creates the schema.

```mermaid
erDiagram
    user_accounts ||--o{ incidents : owns
    incidents ||--o{ agent_runs : has
    incidents ||--o{ security_logs : relates

    user_accounts {
        uuid id PK
        varchar email UK
        varchar password_hash
        varchar role
        timestamptz created_at
    }

    incidents {
        uuid id PK
        varchar title
        text summary
        varchar severity
        integer risk_score
        varchar status
        varchar source
        text mitre_techniques
        uuid assigned_to FK
        timestamptz created_at
        timestamptz updated_at
    }

    security_logs {
        uuid id PK
        varchar source
        varchar format
        text raw_payload
        text normalized_payload
        varchar indexed_document_id
        uuid incident_id FK
        timestamptz event_time
        timestamptz created_at
    }

    agent_runs {
        uuid id PK
        uuid incident_id FK
        varchar status
        text trace_json
        text error_message
        timestamptz started_at
        timestamptz completed_at
    }
```

## RBAC

- `ADMINISTRATOR`: user management, settings, all analyst functions.
- `ANALYST`: log ingestion, incident triage, chat, and threat intelligence views.
