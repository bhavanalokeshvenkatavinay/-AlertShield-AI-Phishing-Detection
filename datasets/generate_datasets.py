"""
ALERTSHIELD - Dataset Generator & Preprocessing Pipeline
Generates synthetic & real-world representative dataset of Legitimate & Phishing URLs,
extracts 46 features, balances classes, and saves to CSV for training.
"""

import os
import random
import pandas as pd
import sys

# Ensure ai_engine is in import path
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from ai_engine.feature_extractor import FeatureExtractor

# Base domain seeds for synthetic generation
LEGITIMATE_DOMAINS = [
    "google.com", "youtube.com", "facebook.com", "amazon.com", "wikipedia.org",
    "yahoo.com", "reddit.com", "netflix.com", "microsoft.com", "linkedin.com",
    "twitter.com", "instagram.com", "github.com", "stackoverlow.com", "apple.com",
    "chase.com", "bankofamerica.com", "wellsfargo.com", "paypal.com", "binance.com",
    "coinbase.com", "nytimes.com", "bbc.com", "cnn.com", "adobe.com",
    "dropbox.com", "spotify.com", "salesforce.com", "shopify.com", "zoom.us",
    "slack.com", "twitch.tv", "medium.com", "quora.com", "ebay.com",
    "walmart.com", "target.com", "etsy.com", "pinterest.com", "tumblr.com"
]

PHISHING_PATTERNS = [
    "http://paypal-security-update-account.com/login.php?user=verify",
    "http://192.168.1.105/paypal/signin.html",
    "http://bankofamerica-login-authorization.xyz/portal/auth",
    "http://chasebank-secure-customer-login.top/account/verify",
    "http://google-drive-shared-file-download.work/signin",
    "http://appleid-support-verify-device.tk/security/unlock",
    "http://amazon-account-billing-update.click/payment/fix",
    "http://binance-wallet-security-recovery.online/seed/phrase",
    "http://coinbase-auth-2fa-reset.site/login",
    "http://wellsfargo-banking-alert-notice.icu/verify.php",
    "http://microsoft-outlook-webmail-update.live/auth",
    "http://netflix-subscription-renew-payment.info/billing",
    "http://facebook-security-checkpoint-appeal.buzz/appeal",
    "http://instagram-verified-badge-apply.top/claim",
    "http://dhl-package-tracking-fee.xyz/delivery/pay",
    "http://fedex-express-delivery-confirm.site/track",
    "http://stripe-merchant-verify-account.click/auth",
    "http://metamask-wallet-connect-sync.online/import",
    "http://steam-community-free-key.tk/gift",
    "http://twitter-blue-verification-claim.work/login"
]


def generate_urls(count_per_class: int = 1500):
    urls = []
    labels = []  # 0 for Legitimate, 1 for Phishing

    # Generate Legitimate URLs
    legit_paths = [
        "", "/about", "/login", "/home", "/contact", "/docs/api/v1", "/user/profile",
        "/search?q=cybersecurity&page=2", "/products/item?id=84920", "/watch?v=dQw4w9WgXcQ",
        "/wiki/Computer_security", "/blog/2024/05/release-notes-v2", "/help/center/faq",
        "/category/technology/hardware?sort=popular", "/articles/threat-intelligence-platform"
    ]
    
    for i in range(count_per_class):
        domain = random.choice(LEGITIMATE_DOMAINS)
        sub = random.choice(["", "www.", "app.", "api.", "m.", "blog.", "support.", "docs."])
        path = random.choice(legit_paths)
        scheme = "https://" if random.random() > 0.1 else "http://"
        url = f"{scheme}{sub}{domain}{path}"
        urls.append(url)
        labels.append(0)

    # Generate Phishing URLs
    suspicious_tlds = ["xyz", "top", "tk", "work", "click", "cc", "info", "online", "live", "buzz", "com", "net", "org"]
    brands = ["paypal", "chase", "apple", "bankofamerica", "binance", "coinbase", "netflix", "amazon", "microsoft", "google"]
    keywords = ["login", "verify", "secure", "account", "update", "banking", "signin", "auth", "billing", "wallet", "checkpoint"]

    for i in range(count_per_class):
        phish_type = random.choice(["typo_brand", "raw_ip", "subdomain_spoof", "pattern", "keyword_path"])
        scheme = "https://" if random.random() < 0.6 else "http://"  # 60% of phishing uses free SSL!

        if phish_type == "pattern":
            base = random.choice(PHISHING_PATTERNS)
            urls.append(base)
        elif phish_type == "raw_ip":
            ip = f"{random.randint(1, 220)}.{random.randint(0, 255)}.{random.randint(0, 255)}.{random.randint(1, 254)}"
            port = f":{random.choice([8080, 8888, 8443, 8000, 3000])}" if random.random() < 0.4 else ""
            brand = random.choice(brands)
            kw = random.choice(keywords)
            urls.append(f"http://{ip}{port}/{brand}/{kw}.php")
        elif phish_type == "subdomain_spoof":
            brand = random.choice(brands)
            tld = random.choice(suspicious_tlds)
            sub = f"{brand}.com"
            fake_domain = f"auth-verify-{random.randint(10, 99)}.{tld}"
            kw = random.choice(keywords)
            urls.append(f"{scheme}{sub}.{fake_domain}/{kw}")
        elif phish_type == "keyword_path":
            brand = random.choice(brands)
            tld = random.choice(suspicious_tlds)
            kw1 = random.choice(keywords)
            kw2 = random.choice(keywords)
            urls.append(f"{scheme}secure-{brand}-{kw1}.{tld}/{kw2}.php")
        else: # typo_brand
            brand = random.choice(brands)
            kw1 = random.choice(keywords)
            kw2 = random.choice(keywords)
            tld = random.choice(suspicious_tlds)
            domain_name = random.choice([
                f"{brand}-security-update.{tld}",
                f"{brand}-account-verify.{tld}",
                f"{brand}-login-portal.{tld}",
                f"verify-{brand}-alert.{tld}",
                f"{brand}bank-{kw1}.{tld}"
            ])
            has_param = random.random() < 0.5
            param = f"?user=verification&id={random.randint(100, 9999)}" if has_param else ""
            urls.append(f"{scheme}{domain_name}/{kw1}.php{param}")

        labels.append(1)

    return urls, labels


def build_dataset_csv(output_path: str = None):
    if output_path is None:
        output_path = os.path.join(os.path.dirname(__file__), "phishing_dataset.csv")

    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    print("Generating representative Phishing & Legitimate URL dataset...")

    urls, labels = generate_urls(count_per_class=1500)
    extractor = FeatureExtractor()

    data = []
    print(f"Extracting 46 features for {len(urls)} URLs...")
    for idx, (url, label) in enumerate(zip(urls, labels)):
        if (idx + 1) % 500 == 0:
            print(f"  Processed {idx + 1}/{len(urls)} URLs...")
        
        # Threat intel metadata simulation for dataset generation (Realistic noise, no 100% cheat leakage)
        meta = {}
        if random.random() < 0.3:  # Only 30% of URLs have external VT/GSB records
            if label == 1:
                meta["virustotal_positive_ratio"] = random.uniform(0.1, 0.8)
                meta["google_safebrowsing_flagged"] = 1.0 if random.random() < 0.3 else 0.0
                meta["domain_reputation_score"] = random.uniform(0.1, 0.6)
            else:
                meta["virustotal_positive_ratio"] = 0.0
                meta["google_safebrowsing_flagged"] = 0.0
                meta["domain_reputation_score"] = random.uniform(0.7, 1.0)
        else:
            meta["virustotal_positive_ratio"] = 0.0
            meta["google_safebrowsing_flagged"] = 0.0
            meta["domain_reputation_score"] = 0.5  # Neutral default

        if random.random() < 0.6:  # 60% have available WHOIS
            if label == 1:
                meta["whois_domain_age_days"] = random.randint(1, 90)
            else:
                meta["whois_domain_age_days"] = random.randint(300, 5000)
        else:
            meta["whois_domain_age_days"] = 365.0  # Neutral fallback

        meta["ssl_valid"] = 1.0 if random.random() < 0.6 else 0.0

        feats = extractor.extract_features(url, threat_intel_meta=meta)
        feats["url"] = url
        feats["label"] = label
        data.append(feats)

    df = pd.DataFrame(data)
    # Shuffle dataset
    df = df.sample(frac=1, random_state=42).reset_index(drop=True)
    df.to_csv(output_path, index=False)
    print(f"[SUCCESS] Dataset successfully created at: {output_path}")
    print(f"Total samples: {len(df)} (Phishing: {sum(df['label'] == 1)}, Legitimate: {sum(df['label'] == 0)})")
    return output_path


if __name__ == "__main__":
    build_dataset_csv()
