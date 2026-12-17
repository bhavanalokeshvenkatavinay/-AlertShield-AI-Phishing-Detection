# ALERTSHIELD - System Architecture & Diagrams

## 1. High-Level Architecture Diagram

```mermaid
graph TD
    Client1[React 19 Dashboard] -->|REST API| API[FastAPI Backend Engine]
    Client2[Chrome Extension V3] -->|REST API| API

    subgraph Backend Microservices
        API --> Auth[JWT Auth Service]
        API --> Extractor[46-Feature Extraction Engine]
        API --> Intel[Threat Intelligence Aggregator]
        
        Extractor --> AI[XGBoost AI Model]
        Extractor --> SHAP[SHAP TreeExplainer]

        Intel --> VT[VirusTotal API]
        Intel --> GSB[Google Safe Browsing]
        Intel --> WHOIS[WHOIS Domain Age]
        Intel --> SSL[SSL Certificate Checker]

        AI --> Decision[Hybrid Decision Engine]
        SHAP --> Decision
        Intel --> Decision

        Decision --> DB[(MySQL 8 Database)]
    end
```

## 2. Sequence Diagram: Real-Time URL Scan Flow

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant Extension as Chrome Extension / Dashboard
    participant API as FastAPI Backend
    participant Extractor as Feature Extractor
    participant AI as XGBoost & SHAP
    participant Intel as Threat Intel Feeds
    participant Engine as Decision Engine
    participant DB as MySQL 8

    User->>Extension: Input URL (e.g. paypal-login.xyz)
    Extension->>API: POST /api/v1/scan/ { url }
    API->>Intel: Query WHOIS, SSL, VirusTotal, Safe Browsing
    Intel-->>API: Threat Intel Metadata
    API->>Extractor: Extract 46 Features (Lexical, Homograph, Brand)
    Extractor-->>AI: Feature Vector
    AI-->>Engine: Phishing Probability + SHAP Reasons
    Intel-->>Engine: Threat Intel Scores
    Engine->>Engine: Calculate Weighted Risk Score (0-100) & Level
    Engine->>DB: Save Scan Record & Cache Results
    Engine-->>API: Return Full JSON Diagnostics
    API-->>Extension: Render Risk Gauge, SHAP Explanations & Badge
```
