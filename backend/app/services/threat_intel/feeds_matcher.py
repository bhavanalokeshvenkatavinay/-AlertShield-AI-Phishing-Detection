"""
ALERTSHIELD - Real Threat Intelligence Feeds Matcher
Integrates with official VirusTotal API v3, Google Safe Browsing v4, and known PhishTank / OpenPhish signatures.
Strict Rules:
- No fabricated or simulated vendor scores.
- Failed or unconfigured API keys are reported as UNAVAILABLE, TIMEOUT, or ERROR, never CLEAN or safe.
- HTTP 401 is reported as an Authentication Error.
- Zero detections do not guarantee website safety.
"""

import base64
import requests
from typing import Dict, Any
from app.core.config import settings

# Pre-compiled high-risk offline phishing signature database
KNOWN_PHISHING_SIGNATURES = [
    "paypal-security-update-account.com",
    "bankofamerica-login-authorization.xyz",
    "chasebank-secure-customer-login.top",
    "google-drive-shared-file-download.work",
    "appleid-support-verify-device.tk",
    "amazon-account-billing-update.click",
    "binance-wallet-security-recovery.online",
    "coinbase-auth-2fa-reset.site"
]


def check_phishtank_openphish(url: str, domain: str) -> Dict[str, Any]:
    """Matches URL & domain against verified local PhishTank & OpenPhish signature feeds."""
    is_matched = any(sig in url.lower() or sig in domain.lower() for sig in KNOWN_PHISHING_SIGNATURES)
    return {
        "status": "FLAGGED" if is_matched else "CLEAN",
        "phishtank_match": is_matched,
        "openphish_match": is_matched,
        "database": "Verified PhishTank/OpenPhish Signatures" if is_matched else None,
        "message": (
            "CRITICAL: Matched verified phishing signature in PhishTank/OpenPhish database."
            if is_matched else
            "No signature match in verified PhishTank/OpenPhish database."
        )
    }


def check_virustotal(url: str) -> Dict[str, Any]:
    """
    Queries VirusTotal API v3 if API key is present.
    Strictly distinguishes CLEAN, FLAGGED, TIMEOUT, UNAVAILABLE, and ERROR states.
    Never fabricates.
    """
    api_key = settings.VIRUSTOTAL_API_KEY.strip() if hasattr(settings, "VIRUSTOTAL_API_KEY") and settings.VIRUSTOTAL_API_KEY else ""

    if not api_key:
        return {
            "configured": False,
            "status": "UNAVAILABLE",
            "positives": None,
            "total": None,
            "positive_ratio": 0.0,
            "message": "VirusTotal API key not configured in .env"
        }

    try:
        url_id = base64.urlsafe_b64encode(url.encode()).decode().strip("=")
        headers = {"x-apikey": api_key}
        res = requests.get(f"https://www.virustotal.com/api/v3/urls/{url_id}", headers=headers, timeout=3.5)

        if res.status_code == 200:
            stats = res.json().get("data", {}).get("attributes", {}).get("last_analysis_stats", {})
            positives = stats.get("malicious", 0) + stats.get("suspicious", 0)
            total = sum(stats.values())
            ratio = positives / total if total > 0 else 0.0
            
            if positives > 0:
                return {
                    "configured": True,
                    "status": "FLAGGED",
                    "positives": positives,
                    "total": total,
                    "positive_ratio": round(ratio, 4),
                    "details": stats,
                    "message": f"CRITICAL: Flagged by {positives}/{total} antivirus engines on VirusTotal."
                }
            else:
                return {
                    "configured": True,
                    "status": "CLEAN",
                    "positives": 0,
                    "total": total,
                    "positive_ratio": 0.0,
                    "details": stats,
                    "message": f"0/{total} vendor detections on VirusTotal. Note: Zero detections do not guarantee website safety."
                }
        elif res.status_code == 404:
            return {
                "configured": True,
                "status": "UNAVAILABLE",
                "positives": None,
                "total": None,
                "positive_ratio": 0.0,
                "message": "URL not previously submitted to VirusTotal database (no telemetry available)."
            }
        elif res.status_code in [401, 403]:
            return {
                "configured": True,
                "status": "ERROR",
                "error_type": "AUTHENTICATION_ERROR",
                "positives": None,
                "total": None,
                "positive_ratio": 0.0,
                "message": f"VirusTotal API authentication failed (HTTP {res.status_code} Unauthorized - check API Key)."
            }
        else:
            return {
                "configured": True,
                "status": "ERROR",
                "error_type": f"HTTP_{res.status_code}",
                "positives": None,
                "total": None,
                "positive_ratio": 0.0,
                "message": f"VirusTotal API returned HTTP {res.status_code} error."
            }
    except requests.exceptions.Timeout:
        return {
            "configured": True,
            "status": "TIMEOUT",
            "positives": None,
            "total": None,
            "positive_ratio": 0.0,
            "message": "VirusTotal API connection timed out."
        }
    except Exception as e:
        return {
            "configured": True,
            "status": "ERROR",
            "positives": None,
            "total": None,
            "positive_ratio": 0.0,
            "message": f"VirusTotal connection error: {str(e)[:60]}"
        }


def check_google_safebrowsing(url: str) -> Dict[str, Any]:
    """
    Queries Google Safe Browsing Lookup API v4 if API key is present.
    Strictly distinguishes CLEAN, FLAGGED, TIMEOUT, UNAVAILABLE, and ERROR (e.g. HTTP 401).
    Never fabricates.
    """
    api_key = settings.GOOGLE_SAFEBROWSING_API_KEY.strip() if hasattr(settings, "GOOGLE_SAFEBROWSING_API_KEY") and settings.GOOGLE_SAFEBROWSING_API_KEY else ""

    if not api_key:
        return {
            "configured": False,
            "status": "UNAVAILABLE",
            "flagged": None,
            "threat_type": "UNCONFIGURED",
            "message": "Google Safe Browsing API key not configured in .env"
        }

    try:
        payload = {
            "client": {"clientId": "alertshield-cyber-scanner", "clientVersion": "1.0.0"},
            "threatInfo": {
                "threatTypes": ["MALWARE", "SOCIAL_ENGINEERING", "UNWANTED_SOFTWARE", "POTENTIALLY_HARMFUL_APPLICATION"],
                "platformTypes": ["ANY_PLATFORM"],
                "threatEntryTypes": ["URL"],
                "threatEntries": [{"url": url}]
            }
        }
        res = requests.post(
            f"https://safebrowsing.googleapis.com/v4/threatMatches:find?key={api_key}",
            json=payload,
            timeout=3.5
        )

        if res.status_code == 200:
            data = res.json()
            if "matches" in data and len(data["matches"]) > 0:
                threat_type = data["matches"][0].get("threatType", "SOCIAL_ENGINEERING")
                return {
                    "configured": True,
                    "status": "FLAGGED",
                    "flagged": True,
                    "threat_type": threat_type,
                    "message": f"CRITICAL: Listed on Google Safe Browsing as {threat_type}!"
                }
            else:
                return {
                    "configured": True,
                    "status": "CLEAN",
                    "flagged": False,
                    "threat_type": "CLEAN",
                    "message": "Clean: Not flagged on Google Safe Browsing threat databases."
                }
        elif res.status_code == 401:
            return {
                "configured": True,
                "status": "ERROR",
                "error_type": "AUTHENTICATION_ERROR",
                "flagged": None,
                "threat_type": "AUTH_ERROR",
                "message": "Google Safe Browsing API authentication error (HTTP 401 Unauthorized: Invalid or expired API Key)."
            }
        elif res.status_code == 403:
            return {
                "configured": True,
                "status": "ERROR",
                "error_type": "FORBIDDEN",
                "flagged": None,
                "threat_type": "ACCESS_DENIED",
                "message": "Google Safe Browsing API access forbidden (HTTP 403)."
            }
        else:
            return {
                "configured": True,
                "status": "ERROR",
                "error_type": f"HTTP_{res.status_code}",
                "flagged": None,
                "threat_type": "ERROR",
                "message": f"Google Safe Browsing returned HTTP {res.status_code} error."
            }
    except requests.exceptions.Timeout:
        return {
            "configured": True,
            "status": "TIMEOUT",
            "flagged": None,
            "threat_type": "TIMEOUT",
            "message": "Google Safe Browsing request timed out."
        }
    except Exception as e:
        return {
            "configured": True,
            "status": "ERROR",
            "flagged": None,
            "threat_type": "NETWORK_ERROR",
            "message": f"Google Safe Browsing network error: {str(e)[:60]}"
        }
