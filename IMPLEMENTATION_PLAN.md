# 📋 ALERTSHIELD – Master Implementation Plan
**Step-by-Step Execution Roadmap from Prototype to Production SaaS**
*Framework: Phased Execution & Automated Verification*

---

## Roadmap Overview

```mermaid
flowchart TD
    P1["Phase 1: Project Audit & Assessment [DONE]"] --> P2["Phase 2: Backend Hardening & MySQL Fixes"]
    P2 --> P3["Phase 3: ML Pipeline & Feature Validation"]
    P3 --> P4["Phase 4: Real Threat Intelligence Overhaul"]
    P4 --> P5["Phase 5: Decision Engine & API Normalization"]
    P5 --> P6["Phase 6: Public SaaS Website Development"]
    P6 --> P7["Phase 7: Secure Admin Portal & Telemetry"]
    P7 --> P8["Phase 8: Chrome Extension Cloud Readiness"]
    P8 --> P9["Phase 9: Security Review & Automated Tests"]
    P9 --> P10["Phase 10: Docker & Production Deployment"]
    P10 --> P11["Phase 11: Final End-to-End Verification"]
```

---

## Phase 1: Complete Repository Audit `[COMPLETED]`
- [x] Scan workspace file tree and dependencies.
- [x] Audit database schemas, relationships, and seed data.
- [x] Test model inference, feature extraction, and SHAP explainability.
- [x] Test backend API endpoints and CORS configuration.
- [x] Review Chrome Extension Manifest V3 implementation.
- [x] Create comprehensive audit documentation:
  - `PROJECT_AUDIT.md`
  - `IMPLEMENTATION_PLAN.md`
  - `BUGS_AND_FIXES.md`
  - `DEPLOYMENT_GUIDE.md`

---

## Phase 2: Fix Backend, Security & MySQL Architecture
**Goal**: Secure all endpoints, eliminate fabricated statistics, prevent SSRF, and implement rate limiting.
- [ ] **Task 2.1: Secure Admin Endpoints**:
  - Add `current_user: User = Depends(get_current_admin_user)` to `/api/v1/admin/logs` and `/api/v1/admin/retrain`.
  - Prevent unauthorized model retraining and log inspection.
- [ ] **Task 2.2: Implement API Rate Limiting**:
  - Integrate `slowapi` rate limiting into FastAPI.
  - Apply limits: 30 requests/minute for public `/scan/`, 10 requests/minute for `/auth/login` and `/auth/register`.
- [ ] **Task 2.3: Implement Input Validation & SSRF Prevention**:
  - Validate submitted URLs using strict schema patterns.
  - Block internal/private network IP ranges (`127.0.0.1`, `localhost`, `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`, `169.254.169.254`).
  - Normalize URLs (handle missing schemes, trailing slashes, Punycode encoding).
- [ ] **Task 2.4: Real Database Telemetry (Eliminate Fabricated Stats)**:
  - Rewrite `/api/v1/analytics/dashboard` in `extended.py` to calculate true counts directly from MySQL (`scan_history`, `reports`, `feedback`).
  - Generate dynamic daily trends from actual scan timestamps.
  - Return real targeted brand statistics extracted from logged scans.
- [ ] **Task 2.5: Asynchronous Retraining**:
  - Update `/api/v1/admin/retrain` to run `train_and_evaluate` via FastAPI `BackgroundTasks`, returning an immediate 202 Accepted status with job tracking.

---

## Phase 3: Machine Learning Engine & Feature Extractor
**Goal**: Ensure reproducible, zero-leakage ML training with verifiable evaluation metrics.
- [ ] **Task 3.1: Verify Dataset Quality**:
  - Inspect `datasets/phishing_dataset.csv` and `generate_datasets.py`.
  - Ensure balanced 50/50 split between verified phishing patterns and legitimate top-ranked domains.
  - Prevent target leakage (ensure labels are not derived from features).
- [ ] **Task 3.2: Model Evaluation Report**:
  - Validate model cross-validation, precision, recall, F1, ROC-AUC, and confusion matrix.
  - Guarantee `metrics.json` reflects actual test split metrics.
- [ ] **Task 3.3: Strict Model Loading & Error Reporting**:
  - Update `SHAPExplainerService`: if `phishing_model.joblib` or `scaler.joblib` is missing, raise a clean explicit service alert instead of silently substituting arbitrary predictions.

---

## Phase 4: Real Threat Intelligence Overhaul
**Goal**: Remove simulated mock data; provide transparent, verifiable status for external intelligence feeds.
- [ ] **Task 4.1: Eliminate Fabricated Threat Feeds**:
  - Remove fake `14/90` VirusTotal positives and fake Google Safe Browsing flags from `feeds_matcher.py`.
  - Distinguish between:
    - `API_UNCONFIGURED` (no API key in `.env`)
    - `SERVICE_ERROR` (timeout or rate limit exceeded)
    - `CLEAN` (verified clean by live API)
    - `MALICIOUS` (detected threat by live API)
- [ ] **Task 4.2: Real Threat Feed Matching**:
  - Enhance local feed matching with verified open-source threat lists (PhishTank / OpenPhish signatures).
  - Support live VirusTotal v3 and Google Safe Browsing v4 APIs when keys are configured.
- [ ] **Task 4.3: Resilient WHOIS and SSL Checkers**:
  - Add timeout guards (2.5 seconds max) to prevent request hanging.
  - Gracefully flag private/hidden WHOIS registrations without crashing.

---

## Phase 5: Decision Engine & Normalized Scanning API
**Goal**: Deliver transparent, calibrated 0–100 risk scoring with explainable reasons.
- [ ] **Task 5.1: Calibrated Fusion Weights**:
  - Weighted combination: AI Model Probability (40%), Real Threat Feeds (35%), SSL Status (10%), WHOIS Age (10%), Brand Distance (5%).
  - Ensure missing/unconfigured APIs do not penalize legitimate websites.
- [ ] **Task 5.2: Three-Tier Classification**:
  - **SAFE**: Risk Score 0–35 (Legitimate structural features, valid SSL, mature domain).
  - **SUSPICIOUS**: Risk Score 36–69 (Anomalies detected, young domain, or high brand similarity).
  - **PHISHING**: Risk Score 70–100 (High AI phishing probability or threat feed confirmation).
- [ ] **Task 5.3: Standardized API Response Schema**:
  - Consistent response: `url`, `domain`, `risk_score`, `risk_level`, `confidence`, `ai_score`, `threat_intel_score`, `reasons`, `shap_contributions`, `threat_details`, `scanned_at`.

---

## Phase 6: Public SaaS Website Development (No Compulsory Login)
**Goal**: Transform the frontend into an open, professional cybersecurity SaaS web platform.
- [ ] **Task 6.1: Public Home Landing Page (`/`)**:
  - Hero section with prominent URL input scanner & instant action button.
  - Value proposition: "AI-Powered Phishing Detection & Real-Time Threat Intelligence".
  - "How It Works" interactive step-by-step pipeline visualization.
  - "Security Features" grid (46 Lexical Features, SHAP Explainability, SSL Handshake, Multi-Feed Aggregation).
  - Real-time verified stats ticker (scans performed, threats neutralized).
  - Professional footer with security links and disclaimer.
- [ ] **Task 6.2: Dedicated Scan Result Page (`/result/:id` & `/result`)**:
  - Clean URL-driven result display allowing public users to view, share, and review scan reports.
  - Visual Risk Score Gauge (0–100), classification badge (SAFE / SUSPICIOUS / PHISHING).
  - Top detection reasons with severity indicators.
  - SHAP feature contribution bar chart.
  - Domain, WHOIS, SSL, and Threat Intelligence breakdown cards.
  - Actionable security advice for users (e.g., "Do not enter passwords or personal data").
- [ ] **Task 6.3: Threat Intelligence Lookup & Feed Status Page (`/threat-intel`)**:
  - Informational and interactive page explaining threat intelligence feeds.
  - Status indicators for active threat feeds.
- [ ] **Task 6.4: About Us & Privacy Policy Pages (`/about`, `/privacy`)**:
  - Project architecture, B.Tech research goals, and detection methodology.
  - Privacy policy: zero logging of personal user credentials, secure URL handling.
- [ ] **Task 6.5: Responsive Navigation Bar & Header**:
  - Clean public navigation: Home, Scanner, Threat Intel, History, Reports, About.
  - "Admin Portal" link leading to isolated administrative login.

---

## Phase 7: Secure Admin Portal & Management Dashboard
**Goal**: Separate administrative functions behind secure authentication.
- [ ] **Task 7.1: Isolated Admin Login (`/admin/login`)**:
  - Dedicated admin sign-in form with brute-force prevention and clear error feedback.
- [ ] **Task 7.2: Admin Management Dashboard (`/admin/dashboard`)**:
  - Protected route requiring `role === "admin"`.
  - Real database metrics from MySQL: total scans, risk distribution, user reports.
  - System activity audit log viewer (`admin_logs`).
  - User feedback & false-positive triage manager.
  - One-click Model Retraining trigger with real-time status notifications.

---

## Phase 8: Chrome Extension Cloud Readiness
**Goal**: Enable seamless operation against both local and deployed cloud backends.
- [ ] **Task 8.1: Configurable Backend URL**:
  - Add Chrome storage-backed configuration for backend API endpoint.
  - Allow switching between local development (`http://localhost:8000`) and production cloud URL.
- [ ] **Task 8.2: Manifest V3 Permissions Optimization**:
  - Update `host_permissions` in `manifest.json` to allow connecting to cloud backend domains (`https://*/*`).
  - Fix port references in `popup.js` (correct 8005 typo to 8000).
- [ ] **Task 8.3: Passive Scanning & Phishing Alert Banner**:
  - Safe tab scanning on navigation complete.
  - Clear color-coded risk badge (Green/Blue/Orange/Red).
  - Direct threat reporting button inside extension popup.

---

## Phase 9: Security Review & Automated Testing
**Goal**: Verify reliability, vulnerability protection, and test coverage.
- [ ] **Task 9.1: Automated Backend Test Suite**:
  - Unit and integration tests for public scan, auth, rate limiting, and admin protection.
- [ ] **Task 9.2: ML Inference & Feature Consistency Tests**:
  - Automated test verifying all 46 features extract without error for diverse URL structures.
- [ ] **Task 9.3: Security Vulnerability Scan**:
  - Verify SQL injection prevention (SQLAlchemy parameterized queries).
  - Verify XSS escaping and CORS production origin whitelist.

---

## Phase 10: Docker & Production Deployment
**Goal**: Package production-ready Docker containers and document cloud deployment.
- [ ] **Task 10.1: Add `.dockerignore`**:
  - Prevent `node_modules`, `venv`, `__pycache__`, `.git`, and `.env` from bloating containers.
- [ ] **Task 10.2: Nginx SPA Configuration**:
  - Add custom `nginx.conf` for the frontend container with `try_files $uri $uri/ /index.html;`.
- [ ] **Task 10.3: Cloud Deployment Guide**:
  - Step-by-step instructions for Vercel/Netlify (Frontend), Render/Railway (FastAPI Backend), and Managed Cloud MySQL (Aiven/PlanetScale).

---

## Phase 11: Final End-to-End Verification & Delivery
**Goal**: Full system sign-off and publication preparation.
- [ ] End-to-end user journey test: Public scan -> result view -> threat report -> admin triage.
- [ ] Extension verification on live test domains.
- [ ] Update project README with architecture diagrams, quickstart, and deployment links.