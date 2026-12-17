# 🛡️ ALERTSHIELD – Comprehensive Project Audit
**AI-Powered Phishing Detection & Threat Intelligence Platform**
*Date: November 2026 | System Audit & Security Assessment*

---

## 1. Executive Summary

This comprehensive audit was conducted on the existing **ALERTSHIELD** repository (`d:\Alert Shield`). The audit verified all source code, machine learning pipelines, backend services, database schemas, frontend architecture, browser extension, and deployment configurations against production standards and the final-year B.Tech Cyber Security project requirements.

### Key Audit Findings:
- **Core ML & Decision Pipeline is Solid**: 46-feature extraction, trained XGBoost model (`phishing_model.joblib`), and SHAP explainer (`shap_explainer.joblib`) are functioning locally.
- **MySQL 8 Database is Operational**: Tables are created and active with 400+ scan records.
- **Critical Flaws Identified**:
  1. **Fabricated Statistics**: Dashboard API returns hardcoded numbers (`max(total_scans, 1420)`), violating the requirement for real telemetry.
  2. **Simulated Threat Intelligence**: VirusTotal and Google Safe Browsing return hardcoded positive scores when keys are missing rather than reporting service status accurately.
  3. **Unprotected Admin Endpoints**: `/api/v1/admin/logs` and `/api/v1/admin/retrain` lack authentication dependencies, allowing unauthenticated access.
  4. **No Rate Limiting & SSRF Vulnerability**: Scanner endpoints lack rate limiting and do not block internal/private IP scanning (e.g., `169.254.169.254`).
  5. **Missing Public SaaS Architecture**: The frontend lacks a public landing page, dedicated result page, About Us, Privacy Policy, and separate Admin Dashboard.
  6. **Chrome Extension Hardcoding**: Bound to `localhost:8000` with restricted host permissions; fails in cloud deployments.
  7. **Docker Inefficiencies**: Missing `.dockerignore` causing local Windows `venv` and `node_modules` to pollute Linux container builds; missing Nginx SPA fallback for React Router.

---

## 2. Complete Folder & File Structure

```
d:\Alert Shield\
├── README.md                              # Main project documentation
├── docker-compose.yml                     # Multi-container orchestration (MySQL, Backend, Frontend)
├── PROJECT_AUDIT.md                      # [THIS DOCUMENT] Complete repository audit report
├── IMPLEMENTATION_PLAN.md                 # Step-by-step phased execution plan
├── BUGS_AND_FIXES.md                      # Detailed vulnerability and bug inventory
├── DEPLOYMENT_GUIDE.md                    # Cloud and container deployment guide
│
├── ai_engine/                             # Machine Learning & Explainable AI
│   ├── explain.py                         # SHAP TreeExplainer & reason generator
│   ├── feature_extractor.py               # 46 structural, lexical & domain feature extractor
│   ├── train.py                           # Model training pipeline (RF vs LR vs XGBoost)
│   └── models/                            # Trained artifacts & metadata
│       ├── feature_names.joblib           # Ordered list of 46 feature names
│       ├── metrics.json                   # Cross-model evaluation metrics
│       ├── phishing_model.joblib          # Production XGBoost model
│       ├── scaler.joblib                  # StandardScaler for linear model
│       └── shap_explainer.joblib          # Pre-computed SHAP TreeExplainer
│
├── backend/                               # FastAPI Application Core
│   ├── .env                               # Environment variables (DB, JWT, API Keys)
│   ├── .env.example                       # Example environment template
│   ├── alertshield.db                     # SQLite database fallback artifact
│   ├── init_mysql.py                      # MySQL database initialization script
│   ├── requirements.txt                   # Python backend dependencies
│   ├── test_api_endpoints.py              # TestClient endpoint validation script
│   ├── test_backend.py                    # Decision engine test runner
│   ├── verify_mysql_integration.py        # MySQL database integration verification
│   └── app/
│       ├── main.py                        # FastAPI entrypoint, middleware, router mount
│       ├── api/v1/endpoints/
│       │   ├── auth.py                    # User registration, login, profile (/me)
│       │   ├── extended.py                # History, reports, feedback, analytics, admin
│       │   └── scan.py                    # URL scan submission and result retrieval
│       ├── core/
│       │   ├── config.py                  # Pydantic Settings & environment loader
│       │   ├── database.py                # SQLAlchemy engine, session maker & init_db
│       │   └── security.py                # Password hashing, JWT auth, dependencies
│       ├── models/                        # SQLAlchemy ORM Models
│       │   ├── __init__.py                # Model registry
│       │   ├── others.py                  # Feedback, APICache, ModelVersion, AdminLog
│       │   ├── report.py                  # Report table model
│       │   ├── scan_history.py            # ScanHistory table model
│       │   └── user.py                    # User table model
│       ├── schemas/                       # Pydantic Request/Response Models
│       │   ├── auth.py                    # Auth validation schemas
│       │   └── scan.py                    # Scan request & response schemas
│       └── services/
│           ├── decision_engine.py         # 0-100 risk fusion & classification engine
│           └── threat_intel/              # Multi-source threat intelligence
│               ├── feeds_matcher.py       # PhishTank/OpenPhish/VT/GSB integrations
│               ├── ssl_validator.py       # SSL certificate socket handshake checker
│               ├── threat_service.py      # Unified threat intelligence aggregator & cache
│               └── whois_checker.py       # Domain age, expiration & registrar queries
│
├── chrome_extension/                      # Chrome Extension (Manifest V3)
│   ├── background.js                      # Service worker for onUpdated tab monitoring
│   ├── manifest.json                      # Extension manifest metadata & permissions
│   ├── popup.css                          # Popup interface stylesheet
│   ├── popup.html                         # Popup HTML structure
│   └── popup.js                           # Popup controller and API caller
│
├── datasets/                              # Training Data & Dataset Synthesis
│   ├── generate_datasets.py               # 3000-sample balanced dataset synthesizer
│   └── phishing_dataset.csv               # 46-feature pre-extracted CSV (3000 rows)
│
├── docker/                                # Docker Container Specifications
│   ├── Dockerfile.backend                 # Python 3.12 slim backend container
│   └── Dockerfile.frontend                # Multi-stage Node 20 build + Nginx Alpine
│
├── docs/                                  # Architectural Documentation
│   ├── ARCHITECTURE.md                    # Data flow and system architecture
│   └── ER_DIAGRAM.md                      # Database entity-relationship documentation
│
├── frontend/                              # React 19 + TypeScript + Vite Frontend
│   ├── .env                               # Frontend environment variables (VITE_API_URL)
│   ├── .env.example                       # Frontend environment template
│   ├── index.html                         # Application HTML shell
│   ├── package.json                       # Dependencies & build scripts
│   ├── tailwind.config.js                 # Tailwind CSS styling configuration
│   ├── tsconfig.json                      # TypeScript compiler options
│   ├── vite.config.ts                     # Vite server configuration
│   └── src/
│       ├── App.tsx                        # Router layout and route definitions
│       ├── index.css                      # Global Tailwind and custom theme styles
│       ├── main.tsx                       # React DOM root entrypoint
│       ├── components/
│       │   ├── RiskGauge.tsx              # SVG visual risk score meter (0-100)
│       │   ├── SHAPChart.tsx              # Recharts horizontal bar chart for SHAP
│       │   └── Sidebar.tsx                # SaaS navigation sidebar
│       ├── context/
│       │   └── AuthContext.tsx            # Global user authentication state
│       ├── pages/
│       │   ├── Analytics.tsx              # AI model comparison & metrics hub
│       │   ├── AuthPage.tsx               # Login & Register modal/page
│       │   ├── Dashboard.tsx              # Telemetry dashboard
│       │   ├── ScanHistory.tsx            # Table view of past URL scans
│       │   ├── ScanSandbox.tsx            # URL scan input & inline diagnostics
│       │   └── ThreatReports.tsx          # Threat reporting & feedback submission
│       └── services/
│           └── api.ts                     # Axios client & typed API service calls
│
└── paper/                                 # Research Publication Drafts
    ├── ALERTSHIELD_IEEE_Paper.md          # Complete double-column IEEE format paper
    └── ALERTSHIELD_IEEE_Paper.tex         # LaTeX IEEE format source
```

---

## 3. Feature-by-Feature Status Breakdown

### A. Working Features (Tested & Verified)
| Feature | Location | Status / Evidence |
| :--- | :--- | :--- |
| **46-Feature Extraction Engine** | `ai_engine/feature_extractor.py` | Verified. Accurately extracts lexical, entropy, IP, brand distance, homograph, and TLD flags. |
| **Trained ML Models** | `ai_engine/models/` | Verified. `phishing_model.joblib` (XGBoost) and `shap_explainer.joblib` are present and load properly. |
| **ML Inference & SHAP Explainability** | `ai_engine/explain.py` | Verified. Generates probabilities, feature contributions, and human-readable reason strings. |
| **MySQL 8 Database Connectivity** | `backend/app/core/database.py` | Verified. Connects to `localhost:3306`, creates `alertshielddb`, manages connections. |
| **Core URL Scan API** | `POST /api/v1/scan/` | Verified with `test_api_endpoints.py`. Saves scan to MySQL and returns risk analysis. |
| **Anonymous/Public Scan Support** | `backend/app/models/scan_history.py` | Verified. `user_id` is nullable in DB and optional in endpoint. |
| **JWT Authentication** | `POST /api/v1/auth/login` | Verified. Issues signed HS256 tokens; role-based payload supported. |
| **Scan History Retrieval** | `GET /api/v1/history/` | Verified. Reads records from MySQL with pagination. |
| **SSL Handshake Validation** | `backend/app/services/threat_intel/ssl_validator.py` | Verified. Live socket handshake retrieves certificate expiry and issuer. |
| **React 19 Frontend Build** | `frontend/` | Verified. `npm run build` succeeds cleanly with zero TypeScript errors. |

### B. Partially Working Features
| Feature | Location | Issues / Deficiencies |
| :--- | :--- | :--- |
| **Threat Intelligence Feeds** | `feeds_matcher.py` | PhishTank/OpenPhish matches only against 8 hardcoded signatures. VirusTotal and SafeBrowsing return simulated positive numbers when API keys are absent instead of clearly indicating "unconfigured" or "unavailable". |
| **WHOIS Domain Inspection** | `whois_checker.py` | Works when socket is responsive, but lacks caching for failed lookups; socket timeouts can cause scan latency spikes. |
| **Chrome Extension** | `chrome_extension/` | Service worker functions, but hardcoded to `http://localhost:8000/api/v1/scan/`. Cannot point to production cloud URLs. Host permissions in manifest are locked to localhost. |
| **Model Retraining Endpoint** | `POST /api/v1/admin/retrain` | Runs synchronously in the request thread, blocking Uvicorn worker for 30+ seconds. |
| **Scan UI Workflow** | `ScanSandbox.tsx` | Combines input and results in a single screen without a persistent sharable scan result URL or clean user flow. |

### C. Broken Features
| Feature | Location | Reason for Failure |
| :--- | :--- | :--- |
| **Telemetry Dashboard Data** | `backend/app/api/v1/endpoints/extended.py` | Hardcodes minimum numbers (`max(total_scans, 1420)`), fake daily trends, and fake brand lists. Fabricates statistics rather than aggregating real data from `scan_history`. |
| **Admin Route Authorization** | `backend/app/api/v1/endpoints/extended.py` | `/api/v1/admin/logs` and `/api/v1/admin/retrain` have NO `Depends(get_current_admin_user)`! Any public visitor can trigger model retraining or view audit logs. |
| **Docker Build Context** | Root directory | No `.dockerignore` file. When building `Dockerfile.backend`, the entire Windows virtual environment (`backend/venv`) is copied into Linux container, causing build failures and multi-gigabyte image sizes. |
| **Docker Frontend Routing** | `docker/Dockerfile.frontend` | Uses default Nginx configuration without `try_files $uri $uri/ /index.html;`. Direct navigation or refresh on any subpage (`/scan`, `/history`) results in 404 Not Found. |

### D. Missing Features (Required by Master Prompt)
| Missing Feature | Required Location | Description |
| :--- | :--- | :--- |
| **Public SaaS Landing Page** | `frontend/src/pages/Home.tsx` | Professional cybersecurity landing page with brand hero, quick URL scanner, How It Works, Security Features, live threat ticker, and footer. |
| **Dedicated Scan Result Page** | `frontend/src/pages/ScanResult.tsx` | Dedicated route (`/result/:id` or `/result`) displaying risk score (0-100), Safe/Suspicious/Phishing badge, ML probability, SHAP factors, SSL/WHOIS findings, and actionable security advice. |
| **Threat Intelligence Explainer Page** | `frontend/src/pages/ThreatIntel.tsx` | Public educational and lookup page explaining threat intel feeds (VT, GSB, PhishTank, WHOIS, SSL) and current feed status. |
| **About Us & Privacy Policy Pages** | `frontend/src/pages/About.tsx`, `Privacy.tsx` | Mandatory pages for cybersecurity platforms explaining detection methodology, data retention policy, and privacy guarantees. |
| **Dedicated Admin Dashboard & Login** | `frontend/src/pages/AdminDashboard.tsx`, `AdminLogin.tsx` | Separate authenticated portal for administrators with real database statistics, threat log auditing, user feedback triage, and model retraining controls. |
| **API Rate Limiting** | `backend/app/main.py` | Rate limiting middleware (SlowAPI) to prevent denial of service and automated API abuse on `/scan/` and `/auth/`. |
| **SSRF URL Sanitization** | `backend/app/services/decision_engine.py` | Blocking private IP ranges (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`, `127.0.0.1`, `169.254.169.254`) from being scanned to prevent Server-Side Request Forgery. |
| **Extension Backend Configuration** | `chrome_extension/` | Options modal or storage-backed backend endpoint URL configuration so users can target deployed cloud APIs. |

---

## 4. Integration Verification

### Frontend-to-Backend Integration
- **Localhost Communication**: Verified functional on `http://localhost:5173` talking to `http://localhost:8000/api/v1`.
- **CORS Handling**: Updated in `backend/app/main.py` to allow `localhost` and local network IP ranges (`192.168.*`, `10.*`). Production origins need environment variable binding.
- **Token Passing**: Interceptor in `frontend/src/services/api.ts` correctly attaches `Authorization: Bearer <token>` when available.
- **Anonymous Scanning**: Supported by API, but frontend navigation was previously routing users toward internal authenticated-looking dashboard routes instead of a public scanning flow.

### Database Integration
- **Engine**: MySQL 8 via SQLAlchemy with `PyMySQL` driver.
- **Pooling**: `pool_size=10`, `max_overflow=20`, `pool_pre_ping=True`, `pool_recycle=3600`.
- **Schema**: Tables auto-created via `init_db()`.
- **Integrity**: Foreign keys configured with cascading options; unique indices placed on `users.email` and `api_cache.url_hash`.

### Machine Learning Integration
- **Model Loading**: `phishing_model.joblib` loaded at application startup by `SHAPExplainerService`.
- **Feature Consistency**: Exact match of 46 features between `FeatureExtractor.feature_names` and `train.py`.
- **Inference Latency**: ~12-18ms for pure feature extraction + XGBoost inference. Live network lookups (WHOIS/SSL) add 200-800ms, mitigated by `APICache` (24h TTL).

---

## 5. Security & Vulnerability Analysis

1. **Broken Object-Level Authorization on Admin Endpoints** (`HIGH SEVERITY`):
   `/api/v1/admin/logs` and `/api/v1/admin/retrain` are publicly accessible without authentication.
2. **Hardcoded Sensitive Information in Repository** (`MEDIUM SEVERITY`):
   `.env` file contains plaintext database passwords. Must ensure `.env` is git-ignored and replaced with `.env.example` in repositories.
3. **Lack of Rate Limiting** (`HIGH SEVERITY`):
   Public URL scanning without authentication allows script-based DDoS against external WHOIS servers and internal ML engines.
4. **Potential Server-Side Request Forgery (SSRF)** (`HIGH SEVERITY`):
   Attacker could submit `http://169.254.169.254/latest/meta-data/` or internal IPs (`http://192.168.1.1/admin`), causing the backend to perform SSL/socket connections against internal infrastructure.
5. **Simulated Threat Feed Disinformation** (`MEDIUM SEVERITY`):
   Falling back to fake 14/90 VirusTotal scores gives users a false sense of security or fabricated detection confidence.

---

## 6. Audit Verdict

The project has a solid, well-engineered foundation: the 46-feature XGBoost ML engine, database schemas, and React components are high quality. However, it requires structural refinement to transform it from a local developer prototype into a secure, publication-grade, publicly deployable cybersecurity SaaS platform.

Proceeding to **Phase 2** as outlined in [IMPLEMENTATION_PLAN.md](file:///d:/Alert%20Shield/IMPLEMENTATION_PLAN.md).