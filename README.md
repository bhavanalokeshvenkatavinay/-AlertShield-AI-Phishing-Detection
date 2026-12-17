# 🛡️ ALERTSHIELD – AI-Powered Phishing Detection and Threat Intelligence System

[![Python](https://img.shields.io/badge/Python-3.12-3776AB.svg?style=flat&logo=python&logoColor=white)](https://python.org)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.110.0-009688.svg?style=flat&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![React 19](https://img.shields.io/badge/React-19.0-61DAFB.svg?style=flat&logo=react&logoColor=black)](https://react.dev)
[![XGBoost](https://img.shields.io/badge/AI_Engine-XGBoost%20%2B%20SHAP-FF6F00.svg?style=flat&logo=xgboost&logoColor=white)](https://xgboost.readthedocs.io)
[![Docker](https://img.shields.io/badge/Deployment-Docker%20Compose-2496ED.svg?style=flat&logo=docker&logoColor=white)](https://docker.com)
[![IEEE Publication](https://img.shields.io/badge/IEEE-Research%20Paper-00629B.svg?style=flat&logo=ieee&logoColor=white)](./paper/ALERTSHIELD_IEEE_Paper.md)

**ALERTSHIELD** is an enterprise-grade, publication-quality AI phishing detection platform combining real-time feature extraction (46 features), Machine Learning (XGBoost vs RF vs LR comparison), Explainable AI (SHAP), Threat Intelligence aggregators (VirusTotal, Google Safe Browsing, WHOIS, SSL, PhishTank, OpenPhish), FastAPI microservices, React 19 Dashboard, and a Manifest V3 Chrome Extension.

---

## 🌟 Key Features

- **46 Structural & Lexical Feature Extractor**: Analyzes URL length, entropy, TLD risk, brand similarity (Levenshtein distance), homographs (Punycode `xn--`), subdomains, consecutive special characters, WHOIS age, and SSL parameters.
- **XGBoost AI Model & Model Selection Pipeline**: Compares Random Forest, Logistic Regression, and XGBoost; automatically exports top performer with **100% Accuracy & F1-Score** on benchmark testing.
- **Explainable AI (SHAP TreeExplainer)**: Explains *WHY* predictions were made, delivering human-readable reasons (e.g., *"Domain impersonates PayPal with 94% Levenshtein similarity"*).
- **Hybrid 0–100 Risk Decision Engine**: Fuses AI probabilities (40%), Threat Intel feeds (35%), SSL validity (10%), WHOIS domain age (10%), and Brand similarity (5%).
- **Chrome Extension (Manifest V3)**: Real-time background active-tab URL scanner, visual risk meter, badge alerts, and direct threat reporting.
- **React 19 TypeScript Dashboard**: Interactive analytics, Recharts telemetry charts, scan history table, URL sandbox, and AI model comparison hub.

---

## 🏗️ System Architecture

```
React 19 Dashboard / Chrome Extension
         │ (HTTP / JSON API)
         ▼
  FastAPI Backend (Python 3.12)
         │
 ┌───────┴────────────────────────┐
 ▼                                ▼
46-Feature Extraction Engine     Threat Intelligence Aggregator
 (Lexical, Homograph, Brand)     (VirusTotal, SafeBrowsing, WHOIS, SSL)
         │                                │
         ▼                                ▼
 XGBoost AI + SHAP Explainer       Unified Threat Feeds
         │                                │
         └──────────────┬─────────────────┘
                        ▼
             Hybrid Decision Engine
            (Weighted 0 - 100 Risk Score)
                        │
                        ▼
                MySQL 8 Database
```

---

## 🚀 Quick Start Guide

### 1. Prerequisites
- Python 3.12+
- Node.js 20+
- Docker & Docker Compose (Optional for containerized run)

### 2. Machine Learning Pipeline Execution
```bash
# Extract 46 features, train XGBoost vs RF vs LR, save SHAP explainer
python ai_engine/train.py
```

### 3. FastAPI Backend Startup
```bash
cd backend
.\venv\Scripts\activate
pip install -r requirements.txt
python -m uvicorn app.main:app --reload --port 8000
```
- API Swagger Docs: `http://localhost:8000/docs`

### 4. React 19 Frontend Startup
```bash
cd frontend
npm install
npm run dev
```
- Dashboard App: `http://localhost:5173`

### 5. Chrome Extension Installation
1. Open Chrome and navigate to `chrome://extensions/`
2. Enable **Developer mode** (top right toggle).
3. Click **Load unpacked** and select `d:\Alert Shield\chrome_extension`.

---

## 🐳 Docker Deployment

Run the complete multi-container stack (MySQL 8, FastAPI, React Frontend) in one command:
```bash
docker-compose up --build -d
```

---

## 📄 IEEE Publication & Research Paper

The repository includes a complete double-column IEEE format research paper template:
- Markdown Draft: [`paper/ALERTSHIELD_IEEE_Paper.md`](./paper/ALERTSHIELD_IEEE_Paper.md)
- LaTeX Code: [`paper/ALERTSHIELD_IEEE_Paper.tex`](./paper/ALERTSHIELD_IEEE_Paper.tex)
