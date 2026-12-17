# ALERTSHIELD False Positive Deep-Dive Investigation Report
**Target URL:** `https://lokesh-portfolio-7h9a.vercel.app/`  
**Date:** November 17, 2026  
**Status:** Root Cause Identified & Verified via SHAP Feature Attribution

---

## 1. Executive Summary

A severe false positive was reported for the personal portfolio URL `https://lokesh-portfolio-7h9a.vercel.app/`. The system assigned a **Final Risk Score of 95/100** and classified the site as **`Phishing`** (`AI_PHISHING`, XGBoost probability: **`99.77%`**), despite:
- Valid HTTPS / TLS Certificate
- Clean domain reputation (No brand impersonation, similarity score: `0.29`)
- Standard lexical URL structure (Zero credential-harvesting keywords)
- Clean homograph analysis (No Punycode / IDN spoofing)
- Standard host on standard port 443

Our deep-dive investigation isolated the exact root cause: **Extreme synthetic training pattern bias where 100% of legitimate domains in the training dataset had zero hyphens, causing XGBoost's `TreeExplainer` to assign an overwhelming `+7.1147` log-odds penalty to `num_hyphens_domain`.** This single feature hijacked the model's output margin (driving it from base $+0.21$ to $+6.07$, or $99.77\%$), which subsequently triggered an uncorroborated "Confirmed Phishing Threat" override in the decision engine.

---

## 2. Step 1: All 46 Extracted Features for the Target URL

| # | Feature Name | Extracted Value | Interpretation & Context |
| :---: | :--- | :---: | :--- |
| 1 | `url_length` | **41.0** | Typical modern web URL length |
| 2 | `domain_length` | **32.0** | Length of `lokesh-portfolio-7h9a.vercel.app` |
| 3 | `path_length` | **1.0** | Root path (`/`) |
| 4 | `query_length` | **0.0** | No query parameters |
| 5 | `num_dots` | **2.0** | Standard 2 dots for a subdomain on `vercel.app` |
| 6 | `num_hyphens` | **2.0** | Two hyphens in subdomain (`lokesh-portfolio-7h9a`) |
| 7 | `num_underscores` | **0.0** | Clean |
| 8 | `num_slashes` | **3.0** | Standard `https://domain/` |
| 9 | `num_question_marks` | **0.0** | Clean |
| 10 | `num_equal_signs` | **0.0** | Clean |
| 11 | `num_at_symbols` | **0.0** | Clean |
| 12 | `num_ampersands` | **0.0** | Clean |
| 13 | `num_exclamations` | **0.0** | Clean |
| 14 | `num_tildes` | **0.0** | Clean |
| 15 | `num_percent_signs` | **0.0** | Clean |
| 16 | `num_digits` | **2.0** | Digits `7` and `9` in project hash |
| 17 | `num_letters` | **31.0** | Alphabetic characters |
| 18 | `num_subdomains` | **1.0** | Single subdomain (`lokesh-portfolio-7h9a`) |
| 19 | `is_https` | **1.0** | Encrypted transport active |
| 20 | `has_ip` | **0.0** | Authenticated domain name, not raw IP |
| 21 | `url_entropy` | **4.1435** | Standard lexical entropy |
| 22 | `domain_entropy` | **3.9917** | Standard domain character entropy |
| 23 | `num_digits_domain` | **2.0** | Digits `7` and `9` in subdomain hash |
| 24 | `num_hyphens_domain` | **2.0** | 🚨 **Root Driver of False Positive** |
| 25 | `num_digits_path` | **0.0** | Clean |
| 26 | `tld_risk_score` | **0.0** | `.app` is not on suspicious TLD blacklist |
| 27 | `has_port` | **0.0** | Standard HTTPS port (443) |
| 28 | `has_shortener` | **0.0** | Not a shortened URL |
| 29 | `has_at_symbol` | **0.0** | Clean |
| 30 | `has_double_slash_redirect` | **0.0** | Clean |
| 31 | `has_prefix_suffix_domain` | **1.0** | 🚨 Fired due to hyphens in subdomain |
| 32 | `brand_similarity_score` | **0.2941** | Clean (Threshold for brand spoof is $\ge 0.75$) |
| 33 | `homograph_detected` | **0.0** | No Punycode (`xn--`) characters |
| 34 | `suspicious_keyword_count` | **0.0** | Clean (Zero credential/login keywords) |
| 35 | `consecutive_special_chars` | **1.0** | Protocol separator `://` baseline |
| 36 | `path_depth` | **0.0** | Root path |
| 37 | `query_param_count` | **0.0** | Clean |
| 38 | `whois_domain_age_days` | **365.0** | Neutral fallback (RDAP query timed out) |
| 39 | `whois_expiration_days` | **365.0** | Default |
| 40 | `ssl_valid` | **1.0** | Valid TLS handshake confirmed |
| 41 | `ssl_age_days` | **90.0** | Standard cloud certificate validity window |
| 42 | `domain_reputation_score` | **0.8** | Authentic domain reputation baseline |
| 43 | `virustotal_positive_ratio` | **0.0** | 0 detections (Unindexed new website) |
| 44 | `google_safebrowsing_flagged` | **0.0** | Not flagged on GSB |
| 45 | `phishtank_openphish_match` | **0.0** | Not on PhishTank or OpenPhish |
| 46 | `suspicious_tld_flag` | **0.0** | Clean standard TLD |

---

## 3. Step 2 & 3: Model Verification & Training/Inference Alignment

| Inspection Parameter | Training Pipeline (`train.py`) | Live Inference (`explain.py` & `decision_engine.py`) | Status |
| :--- | :--- | :--- | :--- |
| **Model Artifact** | `ai_engine/models/phishing_model.joblib` | `ai_engine/models/phishing_model.joblib` | **Identical** |
| **Loaded Algorithm** | `xgboost.sklearn.XGBClassifier` | `xgboost.sklearn.XGBClassifier` | **Verified** |
| **Feature Dimensions**| 46 features | 46 features | **Exact Match** |
| **Feature Ordering** | Defined in `feature_names.joblib` | Loaded from `feature_names.joblib` | **100% Match** |
| **Data Types** | `float64` / `float32` | `float` across all vector elements | **Compatible** |
| **Preprocessing** | Raw feature values (No scaler for XGBoost) | Raw feature values passed directly | **Consistent** |

**Conclusion**: The false positive is **not** caused by a feature name mismatch, ordering discrepancy, or missing scaler. The inference pipeline is passing the exact features expected by the model.

---

## 4. Step 4: SHAP Explainability Decomposition

The TreeExplainer additive decomposition was calculated for this exact prediction:
$$\text{Margin} = \text{Base Value} + \sum_{j=1}^{46} \phi_j$$
$$\text{Base Value } E[f(x)] = +0.2140, \quad \text{Sum of SHAP Values} = +5.8558 \implies \text{Margin} = +6.0698$$
$$\text{Phishing Probability} = \frac{1}{1 + e^{-6.0698}} = \mathbf{0.9977 \quad (99.77\%)}$$

### Top 10 Contributing SHAP Features

| Rank | Feature Name | Feature Value | SHAP Impact ($\phi$) | Directional Effect on Model |
| :---: | :--- | :---: | :---: | :--- |
| **1** | `num_hyphens_domain` | **2.0** | **+7.1147** | 🚨 **Overwhelmingly forces Phishing (85%+ of margin)** |
| 2 | `num_dots` | 2.0 | **-0.6839** | 🛡️ Pulls strongly toward Safe |
| 3 | `num_subdomains` | 1.0 | **-0.5106** | 🛡️ Pulls toward Safe |
| 4 | `suspicious_keyword_count` | 0.0 | **-0.2529** | 🛡️ Pulls toward Safe (Absence of login tokens) |
| 5 | `num_digits` | 2.0 | **+0.1112** | ⚠️ Slight push toward Phishing |
| 6 | `is_https` | 1.0 | **-0.1093** | 🛡️ Pulls toward Safe |
| 7 | `domain_length` | 32.0 | **+0.0900** | ⚠️ Slight push toward Phishing |
| 8 | `brand_similarity_score` | 0.2941 | **+0.0517** | Negligible |
| 9 | `domain_entropy` | 3.9917 | **+0.0405** | Negligible |
| 10 | `num_hyphens` | 2.0 | **+0.0273** | Negligible |

### Key SHAP Insight
Notice that **`num_dots` (-0.68), `num_subdomains` (-0.51), `suspicious_keyword_count` (-0.25), and `is_https` (-0.11)** all recognized this URL as structurally benign. Their combined negative weight was **-1.5567**.  
However, `num_hyphens_domain` contributed a staggering **`+7.1147`**, completely drowning out all benign signals.

---

## 5. Step 5: Synthetic Training Dataset Bias & Label Leakage

An empirical audit of `datasets/phishing_dataset.csv` revealed the following distribution:

| Feature | Legitimate Samples ($N=1,500$) | Phishing Samples ($N=1,500$) | Correlation ($r$) |
| :--- | :---: | :---: | :---: |
| `num_hyphens_domain > 0` | **0 (0.0%)** | **1,179 (78.6%)** | **+0.770** |
| `has_prefix_suffix_domain == 1` | **0 (0.0%)** | **1,179 (78.6%)** | **+0.805** |

### The Synthetic Shortcut
1. In `datasets/generate_datasets.py`, all legitimate URLs were drawn from 40 popular corporate domains (`google.com`, `apple.com`, `facebook.com`, etc.), **none of which contained hyphens**.
2. Phishing URLs were generated with patterns like `paypal-security-update-account.com`, `bankofamerica-login-authorization.xyz`, etc., all of which contain hyphens.
3. As a result, the XGBoost tree ensemble learned that any domain containing a hyphen is virtually guaranteed to be phishing, generating splits with massive leaf weights.

---

## 6. Step 6 & 7: Decision Engine Fusing & Threshold Breakdown

In `backend/app/services/decision_engine.py` (line 441):
```python
# CASE 1: CONFIRMED PHISHING THREAT
if has_blacklist_hit or has_homograph_attack or (has_severe_typosquatting and (ai_prob >= 0.40 or kw_count > 0)) or ai_prob >= 0.70:
    risk_level = "Phishing"
    final_risk_score = round(min(98.0, 75.0 + ai_prob * 20.0), 1)
```

### Architectural Flaw in the Decision Rule
The rule `or ai_prob >= 0.70` allowed the biased AI prediction to **unilaterally override all other layers**:
- Even though `has_blacklist_hit` was `False`,
- `has_homograph_attack` was `False`,
- `has_severe_typosquatting` was `False` (similarity `0.29 < 0.75`),
- `suspicious_keyword_count` was `0`,
- `ssl_layer` was `CLEAN` (Valid TLS),
- And external feeds were unverified (GSB HTTP 401, WHOIS timeout, VT not in db).

Because `ai_prob` was `0.9977`, Case 1 fired unconditionally and assigned `final_risk_score = 95.0`, bypassing Case 3 (`INCONCLUSIVE`).

---

## 7. Subdomain vs. Registered Domain Parsing Issue

In `ai_engine/feature_extractor.py` (lines 95–97 and 130):
```python
parsed = urllib.parse.urlparse(full_url)
domain = parsed.netloc.split(":")[0]
num_hyphens_domain = domain.count("-")
```
`feature_extractor.py` treats the entire `netloc` (`lokesh-portfolio-7h9a.vercel.app`) as `domain`.
- The registered domain (eTLD+1) is `vercel.app`, which contains **0 hyphens**.
- The hyphens reside entirely within the **subdomain** (`lokesh-portfolio-7h9a`), which is standard for developer projects on Vercel, Netlify, Cloudflare Pages, and GitHub Pages.
- Counting subdomain hyphens as root domain hyphens severely compounds the false positive rate on modern developer platforms.

---

## 8. Root Cause Summary

1. **Synthetic Pattern Leakage**: 100% of legitimate training samples had 0 hyphens in their domain, causing XGBoost to treat hyphens as a near-deterministic indicator of phishing ($\phi = +7.1147$).
2. **Subdomain Granularity Conflation**: Subdomain hyphens were counted as root domain hyphens because `netloc` was treated as `domain`.
3. **Unilateral AI Override**: The decision engine allowed `ai_prob >= 0.70` to declare a 95/100 Confirmed Phishing threat without requiring corroborating evidence (no keywords, no brand impersonation, no blacklist hits).

---

## 9. Recommended Corrections (Implementation Roadmap)

1. **Subdomain vs. Registered Domain Disambiguation**:
   Use `tldextract` to separate `subdomain_hyphens` from `registered_domain_hyphens`. Cloud platform subdomains (`*.vercel.app`, `*.pages.dev`, `*.github.io`) should not count against root domain lexical integrity.
2. **Decision Engine Multi-Evidence Corroboration Rule**:
   Require corroborating evidence for `ai_prob >= 0.70` to trigger Case 1 (Phishing 95/100).
   If a URL has high AI probability driven solely by structural metrics, but has **0 suspicious keywords, 0 brand impersonation, 0 blacklist hits, and valid SSL**, the decision engine must classify it as **`Inconclusive`** (if telemetry is unverified) or **`Suspicious`** (risk score ~45–55), **never a confirmed 95/100 phishing threat**.
3. **Retraining with Real-World Benign Datasets (Phases 2 & 3)**:
   Ingest Tranco Top 1M domains and legitimate cloud subdomains with hyphens into the training set to neutralize the synthetic hyphen shortcut.
4. **Regression Test Suite**:
   Create a dedicated regression test validating `https://lokesh-portfolio-7h9a.vercel.app/` and other hyphenated portfolio/developer URLs.
