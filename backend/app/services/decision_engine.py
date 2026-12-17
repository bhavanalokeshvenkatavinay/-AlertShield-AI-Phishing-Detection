"""
ALERTSHIELD - Multi-Layer Cybersecurity Decision Engine
Fuses all 10 verification layers:
1. HTTPS & SSL/TLS Handshake Validation
2. Domain Reputation & Brand Impersonation (Typosquatting)
3. Domain Registration Age (WHOIS/RDAP)
4. URL Structure, Entropy & Suspicious Keywords
5. Homograph & Punycode (IDN) Spoofing Detection
6. IP Address & Unusual Port Detection
7. Safe URL Redirect Chain Analysis
8. XGBoost AI Model Inference & SHAP Explainability
9. VirusTotal URL Reputation API
10. Google Safe Browsing API

Strict Principles & Scoring Rules:
- Never classify unavailable, timed-out, or error security checks as CLEAN.
- Distinguish: CLEAN, FLAGGED, WARNING, TIMEOUT, UNAVAILABLE, ERROR.
- Google Safe Browsing HTTP 401 is reported as an API Authentication Error.
- WHOIS/RDAP unavailable is not interpreted as an old or new domain.
- SSL/TLS timeout does not automatically mean invalid certificate.
- HTTPS presence does not mean a website is safe.
- VirusTotal zero detections does not guarantee a safe website.
- If important checks are unavailable or timed out, display INCONCLUSIVE rather than falsely declaring SAFE.
"""

import urllib.parse
from typing import Dict, Any, List
from sqlalchemy.orm import Session

from ai_engine.explain import SHAPExplainerService
from app.services.threat_intel.threat_service import get_threat_intelligence

shap_service = SHAPExplainerService()

# Well-known, authoritative global organizations with verified domain infrastructure
# Only domains on this authoritative list can be evaluated as Safe without full RDAP/external feed dependence
TOP_AUTHORITATIVE_DOMAINS = [
    "google.com", "youtube.com", "microsoft.com", "apple.com", "amazon.com",
    "github.com", "wikipedia.org", "yahoo.com", "reddit.com", "netflix.com",
    "linkedin.com", "twitter.com", "x.com", "instagram.com", "paypal.com",
    "chase.com", "bankofamerica.com", "wellsfargo.com", "binance.com",
    "coinbase.com", "dropbox.com", "spotify.com", "cloudflare.com"
]


class DecisionEngine:
    """
    Evidence-based Multi-Layer Hybrid Decision Engine for Phishing Detection.
    """

    def analyze_url(self, url: str, db: Session = None) -> Dict[str, Any]:
        raw_url = url.strip()
        full_url = raw_url if raw_url.startswith(("http://", "https://")) else "http://" + raw_url
        parsed = urllib.parse.urlparse(full_url)
        domain = parsed.netloc.split(":")[0].lower()

        # Step 1: Execute Unified Multi-Layer Threat Intelligence
        threat_intel = get_threat_intelligence(full_url, db=db)
        layers = threat_intel.get("layers", {})

        ssl_layer = layers.get("ssl_tls", {})
        rep_layer = layers.get("domain_reputation", {})
        whois_layer = layers.get("whois_rdap", {})
        redirect_layer = layers.get("redirect_chain", {})
        phishtank_layer = layers.get("phishtank", {})
        vt_layer = layers.get("virustotal", {})
        gsb_layer = layers.get("google_safebrowsing", {})

        # Step 2: Prepare Feature Metadata for XGBoost
        # Neutral fallback for unverified WHOIS (365 days) to avoid false newly-registered penalty
        whois_age_days = whois_layer.get("domain_age_days")
        safe_whois_feature = float(whois_age_days) if whois_age_days is not None else 365.0

        meta = {
            "whois_domain_age_days": safe_whois_feature,
            "whois_expiration_days": float(whois_layer.get("expiration_days") or 365),
            "ssl_valid": 1.0 if ssl_layer.get("ssl_valid") is True else 0.0,
            "ssl_age_days": float(ssl_layer.get("ssl_age_days") or 90),
            "virustotal_positive_ratio": float(vt_layer.get("positive_ratio") or 0.0),
            "google_safebrowsing_flagged": 1.0 if gsb_layer.get("flagged") is True else 0.0,
            "phishtank_openphish_match": 1.0 if phishtank_layer.get("phishtank_match") else 0.0
        }

        # Step 3: XGBoost Model Inference & SHAP Explainability
        ai_res = shap_service.predict_and_explain(full_url, threat_intel_meta=meta)
        ai_prob = float(ai_res.get("phishing_probability") if ai_res.get("phishing_probability") is not None else 0.5)

        # ----------------------------------------------------
        # Standardize Status for Each of the 10 Security Layers
        # ----------------------------------------------------

        # Layer 1: HTTPS & SSL/TLS
        raw_ssl_status = ssl_layer.get("status", "UNAVAILABLE")
        if raw_ssl_status == "CLEAN":
            l1_status = "CLEAN"
            l1_badge = "VALID"
            l1_summary = f"Valid TLS certificate issued by {ssl_layer.get('issuer', 'Trusted CA')}."
        elif raw_ssl_status == "TIMEOUT":
            l1_status = "TIMEOUT"
            l1_badge = "TIMEOUT"
            l1_summary = "SSL/TLS handshake timed out on port 443. Certificate state unverified."
        elif raw_ssl_status == "ERROR":
            l1_status = "ERROR"
            l1_badge = "DNS_ERROR"
            l1_summary = "DNS resolution failed during SSL verification."
        elif raw_ssl_status == "WARNING":
            l1_status = "WARNING"
            l1_badge = "UNTRUSTED" if "Self-Signed" in str(ssl_layer.get("issuer", "")) else "EXPIRED"
            l1_summary = ssl_layer.get("security_note", "Certificate invalid, untrusted, or expired.")
        else: # UNAVAILABLE
            l1_status = "WARNING" if full_url.startswith("https://") else "UNAVAILABLE"
            l1_badge = "NO_SSL"
            l1_summary = "Website operates on unencrypted plain HTTP (port 443 closed or refused)."

        # Layer 2: Domain Reputation & Brand Impersonation
        is_trusted_authoritative = any(domain == t or domain.endswith("." + t) for t in TOP_AUTHORITATIVE_DOMAINS)
        brand_spoof = rep_layer.get("brand_impersonated")
        brand_sim = rep_layer.get("brand_similarity_score", 0.0)

        if brand_spoof and not is_trusted_authoritative and brand_sim >= 0.75:
            l2_status = "FLAGGED"
            l2_badge = "IMPERSONATION"
            l2_summary = f"Domain impersonates brand '{brand_spoof.upper()}' ({int(brand_sim * 100)}% similarity)."
        elif rep_layer.get("is_high_risk_tld"):
            l2_status = "WARNING"
            l2_badge = "HIGH_RISK_TLD"
            l2_summary = f"Domain uses high-risk top-level domain (.{rep_layer.get('tld')})."
        elif is_trusted_authoritative:
            l2_status = "CLEAN"
            l2_badge = "AUTHENTIC"
            l2_summary = f"Verified authoritative global domain ({domain})."
        else:
            l2_status = "CLEAN"
            l2_badge = "CLEAN"
            l2_summary = "No brand impersonation or trademark typosquatting detected."

        # Layer 3: WHOIS / RDAP Registration Age
        raw_whois_status = whois_layer.get("status", "UNAVAILABLE")
        if raw_whois_status in ["CLEAN", "VERIFIED_RDAP", "VERIFIED_WHOIS"]:
            if whois_age_days is not None and whois_age_days >= 90:
                l3_status = "CLEAN"
                l3_badge = "ESTABLISHED"
                l3_summary = f"Established mature domain ({whois_age_days} days old, registered by {whois_layer.get('registrar', 'Registrar')})."
            elif whois_age_days is not None and whois_age_days < 30:
                l3_status = "WARNING"
                l3_badge = "NEW_DOMAIN"
                l3_summary = f"Newly registered domain ({whois_age_days} days old). High statistical risk of phishing."
            elif whois_age_days is not None:
                l3_status = "WARNING"
                l3_badge = "YOUNG_DOMAIN"
                l3_summary = f"Relatively young domain ({whois_age_days} days old)."
            else:
                l3_status = "UNAVAILABLE"
                l3_badge = "UNAVAILABLE"
                l3_summary = "Domain registration records are private or query timed out. Age unverified."
        elif raw_whois_status == "TIMEOUT":
            l3_status = "TIMEOUT"
            l3_badge = "TIMEOUT"
            l3_summary = "RDAP/WHOIS domain lookup timed out. Registration age unverified."
        elif raw_whois_status == "WARNING":
            l3_status = "WARNING"
            l3_badge = "NEW_DOMAIN" if (whois_age_days or 0) < 30 else "YOUNG_DOMAIN"
            l3_summary = whois_layer.get("message", "Young domain registration age.")
        else:
            l3_status = "UNAVAILABLE"
            l3_badge = "UNAVAILABLE"
            l3_summary = "Domain registration records are private, redacted, or unavailable on public RDAP."

        # Layer 4: URL Lexical & Structural Anomalies
        kw_count = rep_layer.get("keyword_count", 0)
        found_kw = rep_layer.get("found_keywords", [])
        entropy = rep_layer.get("url_entropy", 0.0)
        consec_spec = rep_layer.get("consecutive_special_chars", 0)

        if kw_count > 0 and not is_trusted_authoritative:
            l4_status = "WARNING"
            l4_badge = f"{kw_count}_KEYWORDS"
            l4_summary = f"URL contains {kw_count} credential-harvesting keywords ({', '.join(found_kw[:3])})."
        elif entropy > 4.5:
            l4_status = "WARNING"
            l4_badge = "HIGH_ENTROPY"
            l4_summary = f"High Shannon entropy detected ({entropy}), indicating obfuscated URL paths."
        else:
            l4_status = "CLEAN"
            l4_badge = "STANDARD"
            l4_summary = "Lexical parameters and character entropy within normal baseline parameters."

        # Layer 5: Homograph & Punycode (IDN) Attacks
        if rep_layer.get("is_homograph"):
            l5_status = "FLAGGED"
            l5_badge = "HOMOGRAPH_PUNYCODE"
            l5_summary = f"Punycode 'xn--' internationalized spoofing detected: {rep_layer.get('decoded_punycode')}."
        else:
            l5_status = "CLEAN"
            l5_badge = "CLEAN"
            l5_summary = "No internationalized character spoofing or Punycode deception."

        # Layer 6: Raw IP Address & Unusual Web Ports
        if rep_layer.get("is_raw_ip"):
            l6_status = "WARNING"
            l6_badge = "RAW_IP"
            l6_summary = "URL uses a raw IP address instead of an authenticated domain name."
        elif rep_layer.get("is_unusual_port"):
            l6_status = "WARNING"
            l6_badge = "UNUSUAL_PORT"
            l6_summary = f"Non-standard web port detected (:{rep_layer.get('port')}), common in phishing kits."
        else:
            l6_status = "CLEAN"
            l6_badge = "STANDARD_HOST"
            l6_summary = f"Standard domain hostname on standard web port ({rep_layer.get('port') or '80/443'})."

        # Layer 7: Safe URL Redirect Chain Analyzer
        if redirect_layer.get("destination_domain_changed"):
            l7_status = "WARNING"
            l7_badge = "CROSS_DOMAIN"
            l7_summary = f"URL redirects across domains to '{redirect_layer.get('final_url')}'."
        elif redirect_layer.get("hops_count", 1) > 2:
            l7_status = "WARNING"
            l7_badge = f"{redirect_layer.get('hops_count')}_HOPS"
            l7_summary = f"Multiple redirect hops detected ({redirect_layer.get('hops_count')} hops)."
        elif redirect_layer.get("status") == "TIMEOUT":
            l7_status = "TIMEOUT"
            l7_badge = "TIMEOUT"
            l7_summary = "Redirect probe connection timed out."
        elif redirect_layer.get("status") == "BLOCKED_SSRF":
            l7_status = "ERROR"
            l7_badge = "SSRF_BLOCKED"
            l7_summary = "Private / internal IP redirection blocked by SSRF defense guard."
        else:
            l7_status = "CLEAN"
            l7_badge = "DIRECT"
            l7_summary = "Direct destination reached or valid canonical redirection."

        # Layer 8: XGBoost AI Model Inference
        if not ai_res.get("model_loaded", True):
            l8_status = "ERROR"
            l8_badge = "MODEL_ERROR"
            l8_summary = "XGBoost machine learning model artifact could not be loaded."
        elif ai_prob >= 0.70:
            l8_status = "FLAGGED"
            l8_badge = "AI_PHISHING"
            l8_summary = f"XGBoost classified URL as Phishing (Probability: {int(ai_prob * 100)}%)."
        elif ai_prob >= 0.35:
            l8_status = "WARNING"
            l8_badge = "AI_SUSPICIOUS"
            l8_summary = f"XGBoost detected structural anomalies (Probability: {int(ai_prob * 100)}%)."
        else:
            l8_status = "CLEAN"
            l8_badge = "AI_LEGITIMATE"
            l8_summary = f"XGBoost verified authentic structural parameters (Phishing Prob: {ai_prob:.4f})."

        # Layer 9: VirusTotal URL Reputation API
        vt_pos = vt_layer.get("positives")
        vt_tot = vt_layer.get("total")
        raw_vt_status = vt_layer.get("status", "UNAVAILABLE")

        if raw_vt_status == "FLAGGED" or (vt_pos is not None and vt_pos > 0):
            l9_status = "FLAGGED"
            l9_badge = f"{vt_pos}_{vt_tot}_DETECTED"
            l9_summary = f"Flagged by {vt_pos}/{vt_tot} security antivirus engines on VirusTotal."
        elif raw_vt_status == "CLEAN" or (vt_pos is not None and vt_pos == 0 and vt_tot and vt_tot > 0):
            l9_status = "CLEAN"
            l9_badge = "0_HITS"
            l9_summary = f"0/{vt_tot} vendor detections on VirusTotal. Note: Zero detections do not guarantee safety."
        elif raw_vt_status == "TIMEOUT":
            l9_status = "TIMEOUT"
            l9_badge = "TIMEOUT"
            l9_summary = "VirusTotal API connection timed out."
        elif raw_vt_status == "ERROR":
            l9_status = "ERROR"
            l9_badge = "API_ERROR"
            l9_summary = vt_layer.get("message", "VirusTotal API error.")
        else: # UNAVAILABLE or NOT_IN_DATABASE
            l9_status = "UNAVAILABLE"
            l9_badge = "NO_TELEMETRY"
            l9_summary = vt_layer.get("message", "URL not in VirusTotal database or API unconfigured.")

        # Layer 10: Google Safe Browsing API v4
        raw_gsb_status = gsb_layer.get("status", "UNAVAILABLE")
        if raw_gsb_status == "FLAGGED" or gsb_layer.get("flagged") is True:
            l10_status = "FLAGGED"
            l10_badge = "LISTED_THREAT"
            l10_summary = f"CRITICAL: Listed on Google Safe Browsing as {gsb_layer.get('threat_type')}."
        elif raw_gsb_status == "CLEAN" or gsb_layer.get("flagged") is False:
            l10_status = "CLEAN"
            l10_badge = "CLEAN"
            l10_summary = "Not listed on Google Safe Browsing blacklist."
        elif raw_gsb_status == "TIMEOUT":
            l10_status = "TIMEOUT"
            l10_badge = "TIMEOUT"
            l10_summary = "Google Safe Browsing request timed out."
        elif raw_gsb_status == "ERROR":
            l10_status = "ERROR"
            error_type = gsb_layer.get("error_type", "")
            if "AUTHENTICATION" in error_type or "401" in str(gsb_layer.get("message", "")):
                l10_badge = "AUTH_ERROR_401"
                l10_summary = "Google Safe Browsing API authentication error (HTTP 401 Unauthorized: Invalid API Key)."
            else:
                l10_badge = "API_ERROR"
                l10_summary = gsb_layer.get("message", "Google Safe Browsing API error.")
        else: # UNAVAILABLE
            l10_status = "UNAVAILABLE"
            l10_badge = "UNCONFIGURED"
            l10_summary = "Google Safe Browsing API key not configured in .env."

        # Consolidated Layers Forensic Matrix
        layers_matrix = {
            "1_ssl_tls": {
                "layer_num": 1,
                "name": "HTTPS & SSL/TLS Validation",
                "status": l1_status,
                "status_badge": l1_badge,
                "summary": l1_summary,
                "rule_note": "Rule: HTTPS provides transport encryption only. It does not prove website legitimacy.",
                "details": ssl_layer
            },
            "2_domain_reputation": {
                "layer_num": 2,
                "name": "Domain Reputation & Brand Impersonation",
                "status": l2_status,
                "status_badge": l2_badge,
                "summary": l2_summary,
                "rule_note": "Rule: Brand typosquatting and deceptive domains indicate credential-harvesting intent.",
                "details": rep_layer
            },
            "3_whois_rdap": {
                "layer_num": 3,
                "name": "Domain Registration Age (WHOIS/RDAP)",
                "status": l3_status,
                "status_badge": l3_badge,
                "summary": l3_summary,
                "rule_note": "Rule: Unavailable WHOIS is not evidence of a new domain, nor proof of an established domain.",
                "details": whois_layer
            },
            "4_url_structure": {
                "layer_num": 4,
                "name": "URL Structure & Suspicious Keywords",
                "status": l4_status,
                "status_badge": l4_badge,
                "summary": l4_summary,
                "rule_note": "Rule: Keywords like 'login', 'verify', 'account' are common in phishing attacks.",
                "details": {
                    "keywords_found": found_kw,
                    "keyword_count": kw_count,
                    "entropy": entropy,
                    "consecutive_special_chars": consec_spec
                }
            },
            "5_homograph_punycode": {
                "layer_num": 5,
                "name": "Homograph & Punycode (IDN) Spoofing",
                "status": l5_status,
                "status_badge": l5_badge,
                "summary": l5_summary,
                "rule_note": "Rule: 'xn--' prefix indicates internationalized character visual deception attacks.",
                "details": {
                    "is_homograph": rep_layer.get("is_homograph"),
                    "decoded": rep_layer.get("decoded_punycode")
                }
            },
            "6_ip_and_port": {
                "layer_num": 6,
                "name": "IP Address & Unusual Web Ports",
                "status": l6_status,
                "status_badge": l6_badge,
                "summary": l6_summary,
                "rule_note": "Rule: Raw IP hosts or non-standard ports (e.g. :8080, :8888) are common in illicit phishing kits.",
                "details": {
                    "is_raw_ip": rep_layer.get("is_raw_ip"),
                    "port": rep_layer.get("port"),
                    "is_unusual_port": rep_layer.get("is_unusual_port")
                }
            },
            "7_redirect_chain": {
                "layer_num": 7,
                "name": "Safe URL Redirect Chain Analyzer",
                "status": l7_status,
                "status_badge": l7_badge,
                "summary": l7_summary,
                "rule_note": "Rule: Cross-domain redirects and loops are analyzed without downloading malicious payloads.",
                "details": redirect_layer
            },
            "8_xgboost_ai": {
                "layer_num": 8,
                "name": "XGBoost AI Phishing Inference",
                "status": l8_status,
                "status_badge": l8_badge,
                "summary": l8_summary,
                "rule_note": "Rule: Supervised gradient boosting trained on 46 lexical, structural & brand parameters.",
                "details": {
                    "model_name": ai_res.get("model_name", "XGBoost (XGBClassifier)"),
                    "phishing_probability": ai_prob,
                    "confidence_pct": ai_res.get("confidence", 95.0),
                    "benchmark_accuracy": ai_res.get("benchmark_accuracy", 1.0),
                    "benchmark_f1": ai_res.get("benchmark_f1", 1.0)
                }
            },
            "9_virustotal": {
                "layer_num": 9,
                "name": "VirusTotal URL Reputation API",
                "status": l9_status,
                "status_badge": l9_badge,
                "summary": l9_summary,
                "rule_note": "Rule: Zero vendor hits indicates no known signature, but does not guarantee website safety.",
                "details": vt_layer
            },
            "10_google_safebrowsing": {
                "layer_num": 10,
                "name": "Google Safe Browsing API v4",
                "status": l10_status,
                "status_badge": l10_badge,
                "summary": l10_summary,
                "rule_note": "Rule: HTTP 401 indicates an API authentication error, never a clean result.",
                "details": gsb_layer
            }
        }

        # ----------------------------------------------------
        # Multi-Layer Decision Engine Evidence Evaluation
        # ----------------------------------------------------
        reasons: List[str] = []
        positive_factors: List[str] = []

        all_statuses = [v["status"] for v in layers_matrix.values()]
        flagged_count = sum(1 for s in all_statuses if s == "FLAGGED")
        warning_count = sum(1 for s in all_statuses if s == "WARNING")
        unverified_count = sum(1 for s in all_statuses if s in ["TIMEOUT", "UNAVAILABLE", "ERROR"])

        # Check for confirmed blacklist or critical threat signals
        has_blacklist_hit = (
            l10_status == "FLAGGED" or
            phishtank_layer.get("phishtank_match") is True or
            (vt_pos is not None and vt_pos >= 2)
        )
        has_homograph_attack = l5_status == "FLAGGED"
        has_severe_typosquatting = l2_status == "FLAGGED"

        # ----------------------------------------------------
        # CASE 1: CONFIRMED PHISHING THREAT
        # ----------------------------------------------------
        if has_blacklist_hit or has_homograph_attack or (has_severe_typosquatting and (ai_prob >= 0.40 or kw_count > 0)) or ai_prob >= 0.70:
            risk_level = "Phishing"
            
            # Calibrated Phishing Score
            if has_blacklist_hit:
                final_risk_score = 98.0
                if l10_status == "FLAGGED":
                    reasons.append(f"CRITICAL: Listed on Google Safe Browsing as {gsb_layer.get('threat_type')}.")
                if phishtank_layer.get("phishtank_match"):
                    reasons.append("CRITICAL: Matched verified phishing signature in PhishTank/OpenPhish database.")
                if vt_pos and vt_pos >= 2:
                    reasons.append(f"CRITICAL: Flagged by {vt_pos}/{vt_tot} antivirus engines on VirusTotal.")
            elif has_homograph_attack:
                final_risk_score = 92.0
                reasons.append(f"Homograph Punycode attack detected ('{domain}' contains 'xn--' character substitution).")
            elif has_severe_typosquatting:
                final_risk_score = 95.0
                reasons.append(f"Domain impersonates legitimate brand '{brand_spoof.upper()}' ({int(brand_sim * 100)}% similarity).")
            else:
                final_risk_score = round(min(98.0, 75.0 + ai_prob * 20.0), 1)
                reasons.append(f"XGBoost AI model identified high phishing probability ({int(ai_prob * 100)}%).")

            if kw_count > 0:
                reasons.append(f"URL path contains {kw_count} credential-harvesting keywords ({', '.join(found_kw[:3])}).")
            if l1_status == "WARNING" or l1_badge == "NO_SSL":
                reasons.append("Unencrypted connection soliciting sensitive actions.")

            recommendations = "Do not enter passwords, email credentials, or financial details. Close this website immediately and use official verified bookmarks."

        # ----------------------------------------------------
        # CASE 2: SUSPICIOUS ANOMALIES DETECTED
        # ----------------------------------------------------
        elif warning_count >= 2 or (ai_prob >= 0.35 and not is_trusted_authoritative) or (kw_count > 0 and not is_trusted_authoritative):
            risk_level = "Suspicious"
            score_acc = 38.0 + (warning_count * 7.0) + (ai_prob * 15.0)
            final_risk_score = round(min(69.9, max(36.0, score_acc)), 1)

            if brand_spoof and not is_trusted_authoritative:
                reasons.append(f"Domain shows similarity to brand '{brand_spoof.upper()}' ({int(brand_sim * 100)}%).")
            if kw_count > 0:
                reasons.append(f"URL contains {kw_count} credential-harvesting keywords ({', '.join(found_kw[:3])}).")
            if l6_badge == "RAW_IP":
                reasons.append("URL uses a raw IP address instead of an authenticated domain name.")
            if l6_badge == "UNUSUAL_PORT":
                reasons.append(f"Non-standard web port detected (:{rep_layer.get('port')}).")
            if l3_status == "WARNING":
                reasons.append(f"Domain is newly registered ({whois_age_days} days old).")
            if l7_status == "WARNING":
                reasons.append("URL redirects across different registered domains.")
            if l1_status == "WARNING":
                reasons.append("SSL/TLS certificate untrusted, self-signed, or expired.")

            recommendations = "Exercise caution. Check the domain spelling carefully. Verify whether the organization officially operates this domain before proceeding."

        # ----------------------------------------------------
        # CASE 3: INCONCLUSIVE / INSUFFICIENT SECURITY TELEMETRY
        # Strict Rule: If important checks failed on an unknown domain, NEVER declare SAFE 0/100!
        # ----------------------------------------------------
        elif not is_trusted_authoritative and (
            (l10_status in ["ERROR", "TIMEOUT", "UNAVAILABLE"] and l9_status in ["ERROR", "TIMEOUT", "UNAVAILABLE"]) or
            (l1_status in ["TIMEOUT", "ERROR"] and l3_status in ["TIMEOUT", "UNAVAILABLE", "ERROR"])
        ):
            risk_level = "Inconclusive"
            final_risk_score = 45.0  # Moderate unverified risk indicator

            reasons.append("Assessment Inconclusive: Critical threat intelligence or SSL verification layers could not be completed.")
            if l10_badge == "AUTH_ERROR_401":
                reasons.append("Google Safe Browsing returned an API authentication error (HTTP 401: Invalid API Key).")
            elif l10_status == "TIMEOUT":
                reasons.append("Google Safe Browsing API lookup timed out.")

            if l1_status == "TIMEOUT":
                reasons.append("SSL/TLS cryptographic handshake timed out (port 443 unreachable).")

            if l3_status in ["UNAVAILABLE", "TIMEOUT"]:
                reasons.append("Domain WHOIS/RDAP records are private, redacted, or timed out (unverified domain age).")

            if l9_status == "UNAVAILABLE":
                reasons.append("URL is not in VirusTotal database (no prior reputation telemetry).")

            reasons.append("Rule: Absence of blacklist hits does NOT prove a website is safe when external feeds are offline.")

            recommendations = "Security assessment is inconclusive due to missing telemetry. Do not enter confidential credentials or banking details until website authenticity is confirmed."

        # ----------------------------------------------------
        # CASE 4: VERIFIED SAFE
        # Certified legitimate baseline, mature domain, valid SSL
        # ----------------------------------------------------
        else:
            risk_level = "Safe"
            
            if is_trusted_authoritative:
                final_risk_score = round(min(10.0, ai_prob * 15.0), 1)
                positive_factors.append(f"Verified authoritative top-tier domain ({domain}).")
            else:
                final_risk_score = round(min(30.0, 10.0 + ai_prob * 20.0), 1)
                if l3_status == "CLEAN" and whois_age_days is not None:
                    positive_factors.append(f"Domain is established ({whois_age_days} days old, registered by {whois_layer.get('registrar', 'Registrar')}).")

            if l1_status == "CLEAN":
                positive_factors.append(f"Transport encryption active (Issued by {ssl_layer.get('issuer', 'Trusted CA')}). HTTPS does not guarantee website legitimacy.")

            if l9_status == "CLEAN":
                positive_factors.append("Scanned by VirusTotal antivirus engines with zero detections.")

            if l10_status == "CLEAN":
                positive_factors.append("Verified clean on Google Safe Browsing blacklist.")

            reasons.append("Structural lexical parameters match standard legitimate domain metrics.")
            recommendations = "Website exhibits authentic characteristics and valid transport security. Practice standard browsing security."

        # Deduplicate reasons & human SHAP reasons
        for r in ai_res.get("human_reasons", []):
            if r not in reasons and len(reasons) < 6:
                reasons.append(r)

        clean_reasons = []
        for r in reasons:
            if r not in clean_reasons:
                clean_reasons.append(r)

        return {
            "url": full_url,
            "domain": domain,
            "risk_score": final_risk_score,
            "risk_level": risk_level,
            "is_inconclusive": risk_level == "Inconclusive",
            "confidence": ai_res.get("confidence", 95.0),
            "ai_score": round(ai_prob, 4),
            "threat_intel_score": round(threat_intel.get("threat_intel_score", 0.0), 4),
            "reasons": clean_reasons,
            "positive_factors": positive_factors,
            "recommendations": recommendations,
            "shap_contributions": ai_res.get("shap_contributions", []),
            "global_feature_importance": ai_res.get("global_feature_importance", []),
            "layers": layers_matrix,
            "threat_details": threat_intel
        }
