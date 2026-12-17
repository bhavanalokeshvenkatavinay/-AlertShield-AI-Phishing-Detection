"""
ALERTSHIELD - Domain Reputation, Lexical & Structural Security Analyzer
Analyzes:
- Domain reputation & brand impersonation (Levenshtein similarity)
- Homograph & Punycode detection (xn-- / IDN attacks)
- IP address & unusual port detection
- Structural URL anomalies, entropy & credential keywords
"""

import re
import math
import urllib.parse
from difflib import SequenceMatcher
from typing import Dict, Any, List

TOP_TRUSTED_DOMAINS = [
    "google.com", "youtube.com", "facebook.com", "amazon.com", "wikipedia.org",
    "yahoo.com", "reddit.com", "netflix.com", "microsoft.com", "linkedin.com",
    "twitter.com", "x.com", "instagram.com", "github.com", "apple.com",
    "paypal.com", "chase.com", "bankofamerica.com", "wellsfargo.com",
    "binance.com", "coinbase.com", "dropbox.com", "spotify.com", "cloudflare.com"
]

TARGET_BRANDS = [
    "paypal", "google", "apple", "microsoft", "amazon", "netflix", "facebook",
    "instagram", "bankofamerica", "chase", "wellsfargo", "binance", "coinbase",
    "stripe", "metamask", "twitter", "linkedin", "steam", "outlook", "yahoo",
    "dropbox", "adobe", "spotify", "chasebank", "americanexpress", "dhl", "fedex"
]

SUSPICIOUS_KEYWORDS = [
    "login", "verify", "secure", "account", "update", "banking", "signin",
    "password", "credential", "auth", "confirm", "billing", "wallet", "support",
    "validation", "security", "portal", "token", "unlock", "verification"
]

HIGH_RISK_TLDS = [
    "zip", "xyz", "top", "tk", "work", "click", "cc", "info", "online",
    "live", "tech", "site", "club", "space", "website", "icu", "rest", "buzz"
]

STANDARD_WEB_PORTS = [80, 443, 8080]


def calculate_entropy(text: str) -> float:
    """Calculates Shannon entropy of string."""
    if not text:
        return 0.0
    prob = [float(text.count(c)) / len(text) for c in dict.fromkeys(list(text))]
    return -sum([p * math.log(p, 2) for p in prob])


def analyze_domain_reputation(url: str) -> Dict[str, Any]:
    """
    Evaluates domain reputation, brand spoofing, homographs, ports, and structure.
    """
    raw_url = url.strip()
    full_url = raw_url if raw_url.startswith(("http://", "https://")) else "http://" + raw_url
    parsed = urllib.parse.urlparse(full_url)
    
    netloc_parts = parsed.netloc.split(":")
    domain = netloc_parts[0].lower()
    
    # Port detection
    port = None
    is_unusual_port = False
    if len(netloc_parts) > 1:
        try:
            port = int(netloc_parts[1])
            is_unusual_port = port not in STANDARD_WEB_PORTS
        except ValueError:
            pass

    # IP address detection
    ip_pattern = r"^(?:[0-9]{1,3}\.){3}[0-9]{1,3}$"
    is_raw_ip = bool(re.match(ip_pattern, domain))

    # Homograph and Punycode (IDN) detection
    is_homograph = "xn--" in domain
    try:
        decoded_punycode = domain.encode("ascii").decode("idna")
    except Exception:
        decoded_punycode = domain

    # TLD Risk
    domain_parts = domain.split(".")
    tld = domain_parts[-1] if len(domain_parts) > 1 else ""
    is_high_risk_tld = tld in HIGH_RISK_TLDS

    # Known Trusted Domain Check
    is_trusted_domain = any(domain == trusted or domain.endswith("." + trusted) for trusted in TOP_TRUSTED_DOMAINS)

    # Brand Impersonation & Typosquatting (Levenshtein Distance)
    domain_body = "".join(domain_parts[:-1]) if len(domain_parts) > 1 else domain
    brand_impersonated = None
    highest_brand_sim = 0.0

    if not is_trusted_domain and not is_raw_ip:
        for brand in TARGET_BRANDS:
            # Substring impersonation: e.g. paypal-security-update.com
            if brand in domain_body and domain_body != brand:
                highest_brand_sim = max(highest_brand_sim, 0.95)
                brand_impersonated = brand
                break
            else:
                sim = SequenceMatcher(None, brand, domain_body).ratio()
                if sim > highest_brand_sim:
                    highest_brand_sim = sim
                    if sim > 0.75:
                        brand_impersonated = brand

    # Suspicious Keywords in URL
    url_lower = full_url.lower()
    found_keywords = [kw for kw in SUSPICIOUS_KEYWORDS if kw in url_lower]

    # Special characters and entropy
    num_subdomains = max(0, len(domain_parts) - 2) if not is_raw_ip else 0
    has_at_symbol = "@" in full_url
    consecutive_special_chars = len(re.findall(r"[^a-zA-Z0-9\s]{2,}", full_url))
    url_entropy = round(calculate_entropy(full_url), 2)
    domain_entropy = round(calculate_entropy(domain), 2)

    return {
        "domain": domain,
        "is_trusted_domain": is_trusted_domain,
        "is_raw_ip": is_raw_ip,
        "port": port,
        "is_unusual_port": is_unusual_port,
        "is_homograph": is_homograph,
        "decoded_punycode": decoded_punycode,
        "tld": tld,
        "is_high_risk_tld": is_high_risk_tld,
        "brand_impersonated": brand_impersonated,
        "brand_similarity_score": round(highest_brand_sim, 2),
        "found_keywords": found_keywords,
        "keyword_count": len(found_keywords),
        "has_at_symbol": has_at_symbol,
        "num_subdomains": num_subdomains,
        "url_entropy": url_entropy,
        "domain_entropy": domain_entropy,
        "consecutive_special_chars": consecutive_special_chars
    }
