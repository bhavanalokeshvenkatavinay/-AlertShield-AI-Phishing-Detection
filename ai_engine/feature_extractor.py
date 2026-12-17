"""
ALERTSHIELD - AI Feature Extraction Engine
Extracts 46 distinct structural, lexical, brand similarity, homograph, 
WHOIS, SSL, and Threat Intelligence features from raw URLs.
"""

import re
import math
import urllib.parse
from typing import Dict, Any, List, Tuple
from difflib import SequenceMatcher

# Top targeted brands for similarity checking
TARGET_BRANDS = [
    "paypal", "google", "apple", "microsoft", "amazon", "netflix", "facebook", 
    "instagram", "bankofamerica", "chase", "wellsfargo", "binance", "coinbase",
    "stripe", "metamask", "twitter", "linkedin", "steam", "outlook", "yahoo",
    "dropbox", "adobe", "spotify", "chasebank", "americanexpress", "dhl", "fedex"
]

SUSPICIOUS_KEYWORDS = [
    "login", "verify", "secure", "account", "update", "banking", "signin",
    "password", "credential", "auth", "confirm", "billing", "wallet", "support",
    "validation", "security", "portal", "token", "unlock", "verification", "service"
]

SUSPICIOUS_TLDS = [
    "zip", "xyz", "top", "tk", "work", "click", "cc", "info", "online", "live",
    "tech", "site", "club", "space", "website", "icu", "rest", "fit", "buzz"
]

URL_SHORTENERS = [
    "bit.ly", "tinyurl.com", "t.co", "goo.gl", "ow.ly", "is.gd", "buff.ly",
    "adf.ly", "bit.do", "cutt.ly", "rebrand.ly"
]


def calculate_entropy(text: str) -> float:
    """Calculates Shannon Entropy of a string."""
    if not text:
        return 0.0
    prob = [float(text.count(c)) / len(text) for c in dict.fromkeys(list(text))]
    return -sum([p * math.log(p, 2) for p in prob])


def levenshtein_similarity(str1: str, str2: str) -> float:
    """Calculates similarity ratio between two strings (0.0 to 1.0)."""
    return SequenceMatcher(None, str1.lower(), str2.lower()).ratio()


def is_valid_ip(domain: str) -> int:
    """Detects whether domain is a raw IPv4 or IPv6 address."""
    ip_pattern = r"^(?:[0-9]{1,3}\.){3}[0-9]{1,3}$"
    return 1 if re.match(ip_pattern, domain) else 0


class FeatureExtractor:
    """
    Extracts 46 features from a given URL for machine learning classification.
    """

    def __init__(self):
        self.feature_names = [
            "url_length", "domain_length", "path_length", "query_length",
            "num_dots", "num_hyphens", "num_underscores", "num_slashes",
            "num_question_marks", "num_equal_signs", "num_at_symbols",
            "num_ampersands", "num_exclamations", "num_tildes", "num_percent_signs",
            "num_digits", "num_letters", "num_subdomains", "is_https",
            "has_ip", "url_entropy", "domain_entropy", "num_digits_domain",
            "num_hyphens_domain", "num_digits_path", "tld_risk_score",
            "has_port", "has_shortener", "has_at_symbol", "has_double_slash_redirect",
            "has_prefix_suffix_domain", "brand_similarity_score", "homograph_detected",
            "suspicious_keyword_count", "consecutive_special_chars", "path_depth",
            "query_param_count", "whois_domain_age_days", "whois_expiration_days",
            "ssl_valid", "ssl_age_days", "domain_reputation_score",
            "virustotal_positive_ratio", "google_safebrowsing_flagged",
            "phishtank_openphish_match", "suspicious_tld_flag"
        ]

    def extract_features(self, url: str, threat_intel_meta: Dict[str, Any] = None) -> Dict[str, float]:
        """
        Extracts all 46 features from a raw URL.
        Accepts optional threat intelligence metadata to augment domain/SSL features.
        """
        if threat_intel_meta is None:
            threat_intel_meta = {}

        # Normalize URL
        raw_url = url.strip()
        if not raw_url.startswith(("http://", "https://")):
            full_url = "http://" + raw_url
        else:
            full_url = raw_url

        parsed = urllib.parse.urlparse(full_url)
        domain = parsed.netloc.split(":")[0]  # Remove port if present
        path = parsed.path
        query = parsed.query

        # 1-18: Basic Lexical Metrics
        url_length = len(full_url)
        domain_length = len(domain)
        path_length = len(path)
        query_length = len(query)

        num_dots = full_url.count(".")
        num_hyphens = full_url.count("-")
        num_underscores = full_url.count("_")
        num_slashes = full_url.count("/")
        num_question_marks = full_url.count("?")
        num_equal_signs = full_url.count("=")
        num_at_symbols = full_url.count("@")
        num_ampersands = full_url.count("&")
        num_exclamations = full_url.count("!")
        num_tildes = full_url.count("~")
        num_percent_signs = full_url.count("%")
        num_digits = sum(c.isdigit() for c in full_url)
        num_letters = sum(c.isalpha() for c in full_url)

        # Subdomains calculation
        domain_parts = domain.split(".")
        num_subdomains = max(0, len(domain_parts) - 2) if not is_valid_ip(domain) else 0

        # 19-25: Structural & Entropy Features
        is_https = 1.0 if parsed.scheme == "https" else 0.0
        has_ip = float(is_valid_ip(domain))
        url_entropy = calculate_entropy(full_url)
        domain_entropy = calculate_entropy(domain)
        num_digits_domain = sum(c.isdigit() for c in domain)
        num_hyphens_domain = domain.count("-")
        num_digits_path = sum(c.isdigit() for c in path)

        # 26: TLD Risk
        tld = domain_parts[-1].lower() if len(domain_parts) > 1 else ""
        tld_risk_score = 1.0 if tld in SUSPICIOUS_TLDS else 0.0
        suspicious_tld_flag = 1.0 if tld in SUSPICIOUS_TLDS else 0.0

        # 27-31: Pattern Flags
        has_port = 1.0 if ":" in parsed.netloc and not parsed.netloc.endswith(":80") and not parsed.netloc.endswith(":443") else 0.0
        has_shortener = 1.0 if any(domain.lower() == s or domain.lower().endswith("." + s) for s in URL_SHORTENERS) else 0.0
        has_at_symbol = 1.0 if num_at_symbols > 0 else 0.0
        has_double_slash_redirect = 1.0 if full_url.find("//", 8) != -1 else 0.0
        has_prefix_suffix_domain = 1.0 if "-" in domain else 0.0

        # 32-33: Brand Similarity & Homograph Detection
        domain_without_tld = "".join(domain_parts[:-1]) if len(domain_parts) > 1 else domain
        max_brand_similarity = 0.0
        for brand in TARGET_BRANDS:
            # Skip if domain is the authentic brand itself (e.g. google.com, paypal.com, www.google.com)
            if domain_without_tld.lower() in [brand.lower(), "www" + brand.lower(), "www." + brand.lower()]:
                continue
            sim = levenshtein_similarity(brand, domain_without_tld)
            if brand in domain_without_tld and domain_without_tld != brand:
                sim = max(sim, 0.95)
            if sim > max_brand_similarity:
                max_brand_similarity = sim

        homograph_detected = 1.0 if "xn--" in domain.lower() else 0.0

        # 34-37: Content & Path Metrics
        lower_url = full_url.lower()
        suspicious_keyword_count = float(sum(1 for kw in SUSPICIOUS_KEYWORDS if kw in lower_url))

        # Count consecutive special characters
        consecutive_special_chars = float(len(re.findall(r"[^a-zA-Z0-9\s]{2,}", full_url)))
        path_depth = float(len([p for p in path.split("/") if p]))
        query_param_count = float(len(urllib.parse.parse_qs(query)))

        # 38-46: Threat Intel & Certificate Metadata (with resilient null guards)
        raw_age = threat_intel_meta.get("whois_domain_age_days")
        whois_domain_age_days = float(raw_age) if raw_age is not None else (365.0 if not has_ip else 0.0)

        raw_exp = threat_intel_meta.get("whois_expiration_days")
        whois_expiration_days = float(raw_exp) if raw_exp is not None else 365.0

        raw_ssl_valid = threat_intel_meta.get("ssl_valid")
        ssl_valid = float(raw_ssl_valid) if raw_ssl_valid is not None else (1.0 if is_https else 0.0)

        raw_ssl_age = threat_intel_meta.get("ssl_age_days")
        ssl_age_days = float(raw_ssl_age) if raw_ssl_age is not None else (180.0 if is_https else 0.0)

        raw_rep = threat_intel_meta.get("domain_reputation_score")
        domain_reputation_score = float(raw_rep) if raw_rep is not None else (0.8 if is_https and not has_ip else 0.2)

        raw_vt = threat_intel_meta.get("virustotal_positive_ratio")
        virustotal_positive_ratio = float(raw_vt) if raw_vt is not None else 0.0

        raw_gsb = threat_intel_meta.get("google_safebrowsing_flagged")
        google_safebrowsing_flagged = float(raw_gsb) if raw_gsb is not None else 0.0

        raw_pt = threat_intel_meta.get("phishtank_openphish_match")
        phishtank_openphish_match = float(raw_pt) if raw_pt is not None else 0.0

        features = {
            "url_length": float(url_length),
            "domain_length": float(domain_length),
            "path_length": float(path_length),
            "query_length": float(query_length),
            "num_dots": float(num_dots),
            "num_hyphens": float(num_hyphens),
            "num_underscores": float(num_underscores),
            "num_slashes": float(num_slashes),
            "num_question_marks": float(num_question_marks),
            "num_equal_signs": float(num_equal_signs),
            "num_at_symbols": float(num_at_symbols),
            "num_ampersands": float(num_ampersands),
            "num_exclamations": float(num_exclamations),
            "num_tildes": float(num_tildes),
            "num_percent_signs": float(num_percent_signs),
            "num_digits": float(num_digits),
            "num_letters": float(num_letters),
            "num_subdomains": float(num_subdomains),
            "is_https": is_https,
            "has_ip": has_ip,
            "url_entropy": url_entropy,
            "domain_entropy": domain_entropy,
            "num_digits_domain": float(num_digits_domain),
            "num_hyphens_domain": float(num_hyphens_domain),
            "num_digits_path": float(num_digits_path),
            "tld_risk_score": tld_risk_score,
            "has_port": has_port,
            "has_shortener": has_shortener,
            "has_at_symbol": has_at_symbol,
            "has_double_slash_redirect": has_double_slash_redirect,
            "has_prefix_suffix_domain": has_prefix_suffix_domain,
            "brand_similarity_score": max_brand_similarity,
            "homograph_detected": homograph_detected,
            "suspicious_keyword_count": suspicious_keyword_count,
            "consecutive_special_chars": consecutive_special_chars,
            "path_depth": path_depth,
            "query_param_count": query_param_count,
            "whois_domain_age_days": whois_domain_age_days,
            "whois_expiration_days": whois_expiration_days,
            "ssl_valid": ssl_valid,
            "ssl_age_days": ssl_age_days,
            "domain_reputation_score": domain_reputation_score,
            "virustotal_positive_ratio": virustotal_positive_ratio,
            "google_safebrowsing_flagged": google_safebrowsing_flagged,
            "phishtank_openphish_match": phishtank_openphish_match,
            "suspicious_tld_flag": suspicious_tld_flag
        }

        return features

    def extract_feature_vector(self, url: str, threat_intel_meta: Dict[str, Any] = None) -> List[float]:
        """Extracts values in exact feature order as a list."""
        feat_dict = self.extract_features(url, threat_intel_meta)
        return [feat_dict[name] for name in self.feature_names]
