# ALERTSHIELD - Database ER Diagram & Use Case Diagrams

## Database ER Diagram (MySQL 8)

```mermaid
erDiagram
    USERS ||--o{ SCAN_HISTORY : performs
    USERS ||--o{ REPORTS : submits
    USERS ||--o{ FEEDBACK : provides
    SCAN_HISTORY ||--o| FEEDBACK : has

    USERS {
        int id PK
        string email UK
        string password_hash
        string full_name
        string role
        boolean is_active
        datetime created_at
    }

    SCAN_HISTORY {
        int id PK
        int user_id FK
        text url
        string domain
        float risk_score
        string risk_level
        float confidence
        float ai_score
        float threat_intel_score
        json shap_explanations
        json threat_details
        datetime scanned_at
    }

    REPORTS {
        int id PK
        int user_id FK
        text url
        string category
        text description
        string status
        datetime reported_at
    }

    FEEDBACK {
        int id PK
        int scan_id FK
        int user_id FK
        string correct_label
        text comments
        datetime submitted_at
    }

    API_CACHE {
        int id PK
        string url_hash UK
        string source
        json data
        datetime expires_at
    }

    MODEL_VERSIONS {
        int id PK
        string model_name
        string version
        float accuracy
        float f1_score
        string filepath
        boolean is_active
        datetime trained_at
    }
```
