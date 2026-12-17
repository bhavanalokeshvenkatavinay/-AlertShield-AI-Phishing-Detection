# 🚀 ALERTSHIELD – Production Deployment Guide
**Cloud Infrastructure & Public Deployment Manual**
*Targets: Vercel (Frontend), Render/Railway (FastAPI), Managed MySQL, Docker Compose*

---

## 1. Architecture Overview

```
                      ┌────────────────────────────────────────┐
                      │        End Users & Web Browsers        │
                      └──────────────────┬─────────────────────┘
                                         │
                    ┌────────────────────┴────────────────────┐
                    ▼                                         ▼
       ┌─────────────────────────┐               ┌─────────────────────────┐
       │     React 19 Frontend   │               │ Chrome Browser Extension│
       │    (Hosted on Vercel)   │               │   (Manifest V3 Client)  │
       │  https://alertshield.app│               └────────────┬────────────┘
       └────────────┬────────────┘                            │
                    │         (Secure HTTPS REST API)         │
                    └────────────────────┬────────────────────┘
                                         ▼
                         ┌───────────────────────────────┐
                         │      FastAPI Backend API      │
                         │   (Hosted on Render/Railway)  │
                         │https://api.alertshield.app/v1 │
                         └───────────────┬───────────────┘
                                         │
                  ┌──────────────────────┴──────────────────────┐
                  ▼                                             ▼
       ┌──────────────────────┐                     ┌──────────────────────┐
       │   AI Engine & SHAP   │                     │  Managed MySQL 8 DB  │
       │ (Packaged in Docker) │                     │ (Aiven / Railway DB) │
       └──────────────────────┘                     └──────────────────────┘
```

---

## 2. Pre-Deployment Configuration Checklist

Before initiating public cloud deployment, ensure all environment configurations are staged:

### Backend Environment (`.env.production`)
```env
PROJECT_NAME=ALERTSHIELD
VERSION=1.0.0
API_V1_STR=/api/v1
ENVIRONMENT=production

# 32-character random secret key
SECRET_KEY=generate_with_python_secrets_token_hex_32

# Managed Cloud MySQL Connection String
DATABASE_URL=mysql+pymysql://<user>:<password>@<cloud_host>:<port>/<database_name>?ssl_ca=/etc/ssl/certs/ca-certificates.crt

# Production Frontend Allowed CORS Origins
CORS_ORIGINS=["https://alertshield.vercel.app","chrome-extension://*"]

# Optional Real Threat Intelligence Keys
VIRUSTOTAL_API_KEY=your_actual_virustotal_key_here
GOOGLE_SAFEBROWSING_API_KEY=your_actual_google_safebrowsing_key_here
```

### Frontend Environment (`.env.production`)
```env
VITE_API_URL=https://api.alertshield.app/api/v1
```

---

## 3. Local Multi-Container Deployment (Docker Compose)

To test the complete production container topology on your local machine:

1. **Verify Docker Desktop is running**:
   ```powershell
   docker --version
   docker compose version
   ```

2. **Build and launch the stack**:
   ```powershell
   cd "d:\Alert Shield"
   docker-compose up --build -d
   ```

3. **Verify running containers**:
   ```powershell
   docker ps
   ```
   You should see:
   - `alertshield_mysql` (Port `3306`)
   - `alertshield_backend` (Port `8000`)
   - `alertshield_frontend` (Port `80`)

4. **Access components**:
   - Web Application: `http://localhost:80`
   - FastAPI Docs: `http://localhost:8000/docs`
   - Healthcheck: `http://localhost:8000/`

5. **Stop containers**:
   ```powershell
   docker-compose down
   ```

---

## 4. Cloud Database Deployment (Managed MySQL)

For 24/7 public availability without keeping your personal laptop running, use a managed cloud MySQL instance.

### Recommended Provider: **Aiven for MySQL** (Free Tier Available)
1. Sign up at [https://aiven.io](https://aiven.io).
2. Create a new service: **MySQL 8.0**.
3. Choose the free trial tier.
4. Note your Service URI:
   `mysql://avnadmin:password@mysql-project.aivencloud.com:15432/defaultdb?ssl-mode=REQUIRED`
5. Convert this into SQLAlchemy connection format for `DATABASE_URL`:
   `mysql+pymysql://avnadmin:password@mysql-project.aivencloud.com:15432/defaultdb`

*(Alternative free providers: Railway MySQL, PlanetScale, or Supabase PostgreSQL with minor model adjustment).*

---

## 5. Cloud Backend Deployment (FastAPI on Render)

### Recommended Provider: **Render** (Free Tier Available)
1. Push your repository to your GitHub account (`git push origin main`).
2. Log in to [https://render.com](https://render.com) and click **New +** -> **Web Service**.
3. Connect your GitHub repository.
4. Configure service settings:
   - **Name**: `alertshield-backend`
   - **Runtime**: `Python 3` (or `Docker` using `docker/Dockerfile.backend`)
   - **Root Directory**: `backend`
   - **Build Command**: `pip install -r requirements.txt`
   - **Start Command**: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
5. Under **Environment Variables**, add:
   - `DATABASE_URL`: Your managed cloud MySQL URL.
   - `SECRET_KEY`: A secure random 32-character string.
   - `CORS_ORIGINS`: `["https://your-frontend.vercel.app"]`
6. Click **Create Web Service**.
7. Once deployed, Render will provide a public URL:
   `https://alertshield-backend.onrender.com`
   Verify it by navigating to `https://alertshield-backend.onrender.com/docs`.

---

## 6. Cloud Frontend Deployment (React on Vercel)

### Recommended Provider: **Vercel**
1. Sign up or log in to [https://vercel.com](https://vercel.com).
2. Click **Add New** -> **Project** and select your GitHub repository.
3. Configure project settings:
   - **Framework Preset**: `Vite`
   - **Root Directory**: `frontend`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
4. Under **Environment Variables**, add:
   - `VITE_API_URL`: `https://alertshield-backend.onrender.com/api/v1`
5. Click **Deploy**.
6. Vercel will build and publish your web app with automatic SSL (`https://alertshield.vercel.app`).
7. Create a `vercel.json` file in `frontend/` to handle client-side routing on page refresh:
   ```json
   {
     "rewrites": [
       { "source": "/(.*)", "destination": "/index.html" }
     ]
   }
   ```

---

## 7. Chrome Extension Deployment

### Testing Unpacked (Local Development)
1. Open Google Chrome and go to `chrome://extensions/`.
2. Turn ON **Developer mode** (top-right toggle).
3. Click **Load unpacked** and select `d:\Alert Shield\chrome_extension`.
4. Open the extension popup, go to settings, and confirm it connects to your backend.

### Cloud Configuration
1. In `chrome_extension/popup.js` and `background.js`, set `DEFAULT_API_URL` to your live Render backend URL:
   `https://alertshield-backend.onrender.com/api/v1/scan/`
2. Update `manifest.json` host permissions:
   ```json
   "host_permissions": [
     "https://alertshield-backend.onrender.com/*"
   ]
   ```

### Publishing to the Chrome Web Store (Optional)
1. Compress the contents of `chrome_extension/` into a `.zip` archive (do not include parent folder).
2. Register as a developer on the [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole) ($5 one-time registration fee).
3. Click **Add new item** and upload your `.zip` archive.
4. Fill in descriptions, privacy disclosures, and upload 1280x800 screenshots.
5. Submit for automated review.

---

## 8. Post-Deployment Verification Checklist

Execute these checks after cloud deployment:

- [ ] **Health Check**: `curl -I https://alertshield-backend.onrender.com/` returns `HTTP 200 OK`.
- [ ] **Public Scan Test**: Visit `https://alertshield.vercel.app/` without logging in, submit `https://google.com`, and verify Safe status displays.
- [ ] **Phishing Detection Test**: Submit a known phishing URL pattern and verify High/Critical risk score with SHAP attribution.
- [ ] **Admin Login Test**: Access `https://alertshield.vercel.app/admin/login`, log in with admin credentials, and verify real MySQL statistics appear.
- [ ] **Extension Verification**: Browse to a test page, confirm badge updates, and verify popup shows live risk assessment.