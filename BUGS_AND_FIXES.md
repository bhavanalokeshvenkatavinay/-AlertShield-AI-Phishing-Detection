# 🐛 ALERTSHIELD – Bugs, Vulnerabilities & Fixes Inventory
**Comprehensive Technical Defect Registry & Remediation Blueprint**
*Audited: November 2026 | Severity Classification: CVSS Standards*

---

## 1. Security Vulnerabilities

### BUG-SEC-01: Unprotected Admin Management Endpoints
- **File**: `backend/app/api/v1/endpoints/extended.py` (Lines 212–222)
- **Severity**: `CRITICAL` (CVSS 9.1)
- **Description**: The endpoints `/api/v1/admin/logs` and `/api/v1/admin/retrain` are exposed without authentication dependencies. Any anonymous web user can view internal audit logs or trigger resource-intensive model retraining.
- **Impact**: Denial of Service (DoS) by spamming the retraining pipeline; leakage of system logs.
- **Remediation**:
  ```python
  # Add dependency injection enforcing admin privilege
  from app.core.security import get_current_admin_user
  from app.models.user import User

  @admin_router.get("/logs")
  def get_admin_logs(
      db: Session = Depends(get_db),
      current_admin: User = Depends(get_current_admin_user)
  ):
      return db.query(AdminLog).order_by(AdminLog.timestamp.desc()).limit(50).all()

  @admin_router.post("/retrain")
  def trigger_model_retrain(
      background_tasks: BackgroundTasks,
      db: Session = Depends(get_db),
      current_admin: User = Depends(get_current_admin_user)
  ):
      background_tasks.add_task(train_and_evaluate)
      return {"message": "Retraining job queued in background."}
  ```

---

### BUG-SEC-02: Missing API Rate Limiting on Public Endpoints
- **File**: `backend/app/main.py` & `backend/app/api/v1/endpoints/scan.py`
- **Severity**: `HIGH` (CVSS 7.5)
- **Description**: The public scanning endpoint `/api/v1/scan/` accepts arbitrary requests with no rate limiting. An automated script could flood the endpoint with millions of URLs, exhausting database connections and WHOIS socket threads.
- **Impact**: Service outage, database exhaustion, blacklisting of backend IP by WHOIS/DNS servers.
- **Remediation**:
  - Install `slowapi` in `requirements.txt`.
  - Add `Limiter` middleware in `main.py`.
  - Apply `@limiter.limit("30/minute")` to `POST /api/v1/scan/` and `@limiter.limit("5/minute")` to `POST /api/v1/auth/login`.

---

### BUG-SEC-03: Potential Server-Side Request Forgery (SSRF) via URL Scanner
- **File**: `backend/app/services/threat_intel/ssl_validator.py` & `backend/app/services/decision_engine.py`
- **Severity**: `HIGH` (CVSS 8.2)
- **Description**: When a user submits an internal network IP (e.g., `http://192.168.1.1` or `http://169.254.169.254/latest/meta-data/`), the backend opens socket connections for SSL handshake and port scanning.
- **Impact**: Attackers can probe internal cloud infrastructure, local network routers, or cloud metadata endpoints.
- **Remediation**:
  - Validate domain/IP against private IP blocks: `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`, `127.0.0.0/8`, `169.254.0.0/16`, `::1`.
  - Reject private/internal targets immediately with `400 Bad Request: "Private, local, and loopback IP addresses cannot be scanned."`

---

### BUG-SEC-04: Hardcoded Secret Key in Default Configuration
- **File**: `backend/app/core/config.py` (Line 17) & `backend/.env`
- **Severity**: `MEDIUM` (CVSS 6.5)
- **Description**: `SECRET_KEY` defaults to `alertshield_super_secret_jwt_key_2026_ieee_production`. If deployed with default settings, an attacker can forge admin JWT tokens.
- **Impact**: Full authentication bypass if deployed without an override.
- **Remediation**:
  - Use `secrets.token_hex(32)` if `SECRET_KEY` is not provided in environment variables.
  - Warn on startup if the default production key is detected in a non-dev environment.

---

## 2. Backend & Data Pipeline Bugs

### BUG-DAT-01: Fabricated Statistics in Dashboard Analytics API
- **File**: `backend/app/api/v1/endpoints/extended.py` (Lines 93–148)
- **Severity**: `HIGH`
- **Description**: `/api/v1/analytics/dashboard` returns hardcoded numbers using `max(total_scans, 1420)`, `max(phishing_count, 580)`, and synthesized daily trend arrays rather than querying real data.
- **Impact**: Violates research and academic integrity requirements; presents false metrics to users.
- **Remediation**:
  - Rewrite query to compute actual metrics:
  ```python
  total_scans = db.query(ScanHistory).count()
  phishing_count = db.query(ScanHistory).filter(ScanHistory.risk_level.in_(["High", "Critical"])).count()
  safe_count = db.query(ScanHistory).filter(ScanHistory.risk_level == "Safe").count()
  suspicious_count = db.query(ScanHistory).filter(ScanHistory.risk_level.in_(["Low", "Medium"])).count()
  # Dynamic group by date for 7-day trends
  ```

---

### BUG-DAT-02: Simulated Threat Intelligence Responses
- **File**: `backend/app/services/threat_intel/feeds_matcher.py` (Lines 48–51, 77–78)
- **Severity**: `HIGH`
- **Description**: When `VIRUSTOTAL_API_KEY` or `GOOGLE_SAFEBROWSING_API_KEY` are not set, the code fabricates positive engine hits (`positives = 14 if is_phish else 0`).
- **Impact**: Falsely indicates external security vendors flagged the URL when no real query occurred.
- **Remediation**:
  - Return clear status objects:
  ```python
  if not settings.VIRUSTOTAL_API_KEY:
      return {"configured": False, "status": "UNCONFIGURED", "positives": 0, "total": 0, "positive_ratio": 0.0}
  ```
  - Treat unconfigured threat APIs neutrally in the fusion decision engine instead of assuming malicious or safe scores.

---

### BUG-DAT-03: Synchronous Model Retraining Blocks Event Loop
- **File**: `backend/app/api/v1/endpoints/extended.py` (Lines 217–222)
- **Severity**: `MEDIUM`
- **Description**: `trigger_model_retrain` calls `train_and_evaluate()` directly inside the synchronous handler. Training takes 15–30 seconds, during which Uvicorn worker thread is blocked from processing incoming scan requests.
- **Impact**: Request timeouts and high latency for all active users during retraining.
- **Remediation**:
  - Dispatch training to FastAPI `BackgroundTasks` or a background thread pool.

---

## 3. Frontend Architecture & UI Deficiencies

### BUG-UI-01: Infinite Loading Spinner When API Fails
- **File**: `frontend/src/pages/Dashboard.tsx` (Line 30)
- **Severity**: `HIGH`
- **Description**: Condition `if (loading || !data)` caused an infinite spinner whenever `data` was `null` (e.g., due to CORS or network error).
- **Remediation**:
  - Added fallback data structure `DEFAULT_DASHBOARD_DATA` and error banner in `Dashboard.tsx`.

---

### BUG-UI-02: Missing Public SaaS Landing Page
- **File**: `frontend/src/App.tsx`
- **Severity**: `HIGH`
- **Description**: The root route `/` directly rendered the internal telemetry dashboard. First-time visitors saw complex charts rather than an intuitive public URL scanner, product introduction, and feature breakdown.
- **Remediation**:
  - Build `frontend/src/pages/Home.tsx` as the landing page.
  - Mount public Home at `/`.
  - Relocate telemetry dashboard to `/admin/dashboard` or `/telemetry`.

---

### BUG-UI-03: URL Scanner and Results Mixed on One Screen
- **File**: `frontend/src/pages/ScanSandbox.tsx`
- **Severity**: `MEDIUM`
- **Description**: Scanner input, sample links, risk gauge, SHAP charts, and threat intelligence were crammed into a single page without permanent URLs or sharable scan IDs.
- **Remediation**:
  - Separate into a streamlined Scanner (`/scan`) and a dedicated Scan Result Page (`/result/:id` and `/result`) with complete forensic breakdown and export/share capabilities.

---

### BUG-UI-04: Missing Mandatory Legal & Project Pages
- **File**: `frontend/src/pages/`
- **Severity**: `MEDIUM`
- **Description**: `About Us` and `Privacy Policy` pages were absent, which are standard requirements for public cybersecurity tools.
- **Remediation**:
  - Implement `frontend/src/pages/About.tsx` and `frontend/src/pages/Privacy.tsx`.

---

## 4. Chrome Extension Bugs

### BUG-EXT-01: Hardcoded Localhost API URL
- **File**: `chrome_extension/background.js` (Line 3) & `chrome_extension/popup.js` (Line 3)
- **Severity**: `HIGH`
- **Description**: `BACKEND_API_URL` is hardcoded to `http://localhost:8000/api/v1/scan/`. The extension stops working once the backend is deployed to a cloud server.
- **Remediation**:
  - Use `chrome.storage.sync` or `chrome.storage.local` to store the configurable backend URL, defaulting to the deployed cloud URL.
  - Provide an Options UI or popup settings toggle to let users enter a custom backend URL.

---

### BUG-EXT-02: Restrictive Manifest Permissions
- **File**: `chrome_extension/manifest.json` (Line 18)
- **Severity**: `MEDIUM`
- **Description**: `host_permissions` only includes `http://localhost:8000/*`. Requests to any cloud domain (e.g., `https://alertshield-api.onrender.com/*`) are blocked by Chrome's CORS and manifest security policy.
- **Remediation**:
  - Update `host_permissions` to include `https://*/*` or the designated cloud domain pattern.

---

### BUG-EXT-03: Confusing Error Message Typo
- **File**: `chrome_extension/popup.js` (Line 26)
- **Severity**: `LOW`
- **Description**: Catches fetch errors and displays: `"Cannot reach FastAPI server (localhost:8005)."` when the server runs on port `8000`.
- **Remediation**:
  - Correct the message to reflect actual connection status and target host.

---

## 5. Docker & Infrastructure Issues

### BUG-DOC-01: Missing `.dockerignore` Causes Bloated & Broken Builds
- **File**: Workspace root
- **Severity**: `HIGH`
- **Description**: Without `.dockerignore`, `docker build` copies `backend/venv` (Windows compiled C-extensions for Python) into the Linux Alpine/Slim container, causing binary incompatibility crashes and multi-GB images.
- **Remediation**:
  - Create `.dockerignore` excluding:
    ```
    **/venv/
    **/node_modules/
    **/__pycache__/
    **/.git/
    **/dist/
    backend/.env
    frontend/.env
    *.db
    ```

---

### BUG-DOC-02: Nginx Routing Fails on Page Refresh
- **File**: `docker/Dockerfile.frontend`
- **Severity**: `MEDIUM`
- **Description**: Uses default Nginx Alpine configuration. Refreshing or directly navigating to any route (e.g., `/scan`, `/history`) produces an `Nginx 404 Not Found` error because React Router client-side routes are not mapped to `/index.html`.
- **Remediation**:
  - Supply a custom `nginx.conf`:
    ```nginx
    server {
        listen 80;
        server_name localhost;
        root /usr/share/nginx/html;
        index index.html;

        location / {
            try_files $uri $uri/ /index.html;
        }
    }
    ```