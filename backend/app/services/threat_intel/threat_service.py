"""
ALERTSHIELD - Unified Threat Intelligence Service
Coordinates all 10 security intelligence layers:
1. HTTPS & SSL/TLS Validation
2. Domain Reputation Analysis
3. Domain Registration Age (WHOIS/RDAP)
4. URL Structure & Keyword Analysis
5. Homograph & Punycode Detection
6. IP Address & Unusual Port Detection
7. Safe URL Redirect Chain Analysis
8. PhishTank / OpenPhish Signatures
9. VirusTotal v3 API
10. Google Safe Browsing v4 API
"""

import hashlib
import urllib.parse
from datetime import datetime, timedelta
from typing import Dict, Any
from sqlalchemy.orm import Session

from app.models.others import APICache
from app.services.threat_intel.whois_checker import check_whois
from app.services.threat_intel.ssl_validator import validate_ssl
from app.services.threat_intel.redirect_analyzer import analyze_redirect_chain
from app.services.threat_intel.domain_reputation import analyze_domain_reputation
from app.services.threat_intel.feeds_matcher import (
    check_phishtank_openphish, check_virustotal, check_google_safebrowsing
)


def get_threat_intelligence(url: str, db: Session = None) -> Dict[str, Any]:
    """
    Executes multi-layer threat intelligence aggregation with transparent reporting.
    """
    raw_url = url.strip()
    full_url = raw_url if raw_url.startswith(("http://", "https://")) else "http://" + raw_url
    parsed = urllib.parse.urlparse(full_url)
    domain = parsed.netloc.split(":")[0].lower()

    url_hash = hashlib.sha256(full_url.encode()).hexdigest()

    # Database Cache (12 hours TTL for live intelligence)
    if db is not None:
        try:
            cached = db.query(APICache).filter(
                APICache.url_hash == url_hash,
                APICache.expires_at > datetime.utcnow()
            ).first()
            if cached and isinstance(cached.data, dict) and "layers" in cached.data:
                return cached.data
        except Exception:
            pass

    # Layer 1: SSL/TLS Handshake
    ssl_data = validate_ssl(domain)

    # Layer 2, 4, 5, 6: Domain Reputation, Structure, Homographs, IP/Ports
    rep_data = analyze_domain_reputation(full_url)

    # Layer 3: WHOIS/RDAP Registration Age
    whois_data = check_whois(domain)

    # Layer 7: Safe Redirect Chain Analysis
    redirect_data = analyze_redirect_chain(full_url)

    # Layer 8: PhishTank & OpenPhish Signatures
    phishtank_data = check_phishtank_openphish(full_url, domain)

    # Layer 9: VirusTotal API v3
    vt_data = check_virustotal(full_url)

    # Layer 10: Google Safe Browsing API v4
    gsb_data = check_google_safebrowsing(full_url)

    # Calculate Multi-Layer Threat Component Signals (0.0 to 1.0)
    threat_signals = []

    # Threat Intelligence Feeds Signal
    if gsb_data.get("flagged") is True:
        threat_signals.append(1.0)
    if phishtank_data.get("phishtank_match") is True:
        threat_signals.append(1.0)
    if vt_data.get("status") == "AVAILABLE" and vt_data.get("positive_ratio", 0) > 0.05:
        threat_signals.append(min(1.0, vt_data["positive_ratio"] * 2.0))

    # Brand Impersonation Signal
    if rep_data.get("brand_impersonated") and rep_data.get("brand_similarity_score", 0) > 0.75:
        threat_signals.append(0.85)

    # Homograph Attack Signal
    if rep_data.get("is_homograph"):
        threat_signals.append(0.80)

    # Raw IP Host Signal
    if rep_data.get("is_raw_ip"):
        threat_signals.append(0.70)

    # Suspicious Redirect Signal
    if redirect_data.get("destination_domain_changed"):
        threat_signals.append(0.50)

    # Newly Registered Domain Signal (< 14 days)
    # Strict rule: Only apply if WHOIS data was actually available and verified
    if whois_data.get("is_available") and whois_data.get("domain_age_days") is not None:
        age = whois_data["domain_age_days"]
        if age < 14:
            threat_signals.append(0.70)
        elif age < 30:
            threat_signals.append(0.40)

    # High-Risk TLD with Credential Keywords
    if rep_data.get("is_high_risk_tld") and rep_data.get("keyword_count", 0) > 0:
        threat_signals.append(0.65)

    threat_intel_score = max(threat_signals) if threat_signals else 0.0

    result = {
        "domain": domain,
        "threat_intel_score": round(threat_intel_score, 4),
        "layers": {
            "ssl_tls": ssl_data,
            "domain_reputation": rep_data,
            "whois_rdap": whois_data,
            "redirect_chain": redirect_data,
            "phishtank": phishtank_data,
            "virustotal": vt_data,
            "google_safebrowsing": gsb_data
        },
        # Backward compatibility aliases
        "ssl": ssl_data,
        "whois": whois_data,
        "virustotal": vt_data,
        "google_safebrowsing": gsb_data,
        "phishtank_match": phishtank_data.get("phishtank_match", False),
        "openphish_match": phishtank_data.get("openphish_match", False)
    }

    # Save to Cache
    if db is not None:
        try:
            cache_entry = APICache(
                url_hash=url_hash,
                source="multi_layer_threat_intel_v2",
                data=result,
                expires_at=datetime.utcnow() + timedelta(hours=12)
            )
            db.add(cache_entry)
            db.commit()
        except Exception:
            db.rollback()

    return result
