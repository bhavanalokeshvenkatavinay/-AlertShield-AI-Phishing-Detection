# ALERTSHIELD – Machine Learning Dataset Audit Report
**Phase 1 Deliverable: Comprehensive Dataset Audit, Label Leakage Analysis & Data Provenance Review**  
**Date:** November 17, 2026  
**Audited Artifacts:**
- `datasets/phishing_dataset.csv` (Current Active Dataset)
- `datasets/generate_datasets.py` (Dataset Generation Pipeline)
- `ai_engine/feature_extractor.py` (46-Feature Extraction Logic)
- `ai_engine/train.py` (Model Training & Evaluation Protocol)
- `ai_engine/models/metrics.json` (Existing Model Evaluation Results)

---

## 1. Executive Summary

A comprehensive audit was performed on the current machine learning dataset and training pipeline of ALERTSHIELD. The audit revealed that the **100% accuracy, 1.0 precision, 1.0 recall, and 1.0 F1-score** reported across Random Forest, Logistic Regression, and XGBoost in `ai_engine/models/metrics.json` is an artifact of **synthetic shortcuts, label leakage in metadata simulation, severe URL duplication, and domain memorization across train/test splits**, rather than genuine real-world generalization.

| Metric / Property | Current Dataset State | Risk / Status |
| :--- | :--- | :--- |
| **Total Samples** | 3,000 (1,500 Legitimate, 1,500 Phishing) | Balanced (50/50) |
| **Real-World Samples** | **0 (0.0%)** | ⚠️ 100% Synthetically Generated |
| **Unique URLs** | 2,577 (423 duplicate URLs, 612 total duplicate rows) | 🚨 14.1% Duplicate URL Rows |
| **Unique Domains** | 1,489 (Specific phishing domains repeated up to 20x) | 🚨 High Domain Repetition |
| **Test Set Contamination (URL)** | **125 of 600 test URLs (20.8%)** exist verbatim in training set | 🚨 Severe Test Contamination |
| **Test Set Contamination (Domain)** | **375 of 600 test domains (62.5%)** exist in training set | 🚨 Domain Memorization Leakage |
| **Zero-Variance Features** | **11 of 46 features (23.9%)** have $\sigma = 0.0$ | ⚠️ Dead / Inactive Features |
| **Synthetic Label Leakage** | WHOIS age, VirusTotal ratio, GSB flag, Reputation score conditioned on label | 🚨 Label Leakage via Metadata |
| **Reported Model Accuracy** | 100.0% (Random Forest, Logistic Regression, XGBoost) | ❌ Statistically unrealistic in real-world |

---

## 2. Feature-by-Feature Deep Inspection (46 Features)

Each of the 46 features extracted by `ai_engine/feature_extractor.py` was inspected across all 3,000 samples in `datasets/phishing_dataset.csv`.

### Complete Feature Metric Table

| # | Feature Name | Min | Max | Mean | Std ($\sigma$) | Legit Mean | Phish Mean | Corr ($r$) with Label | Audit Category |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| 1 | `url_length` | 15.0 | 81.0 | 44.35 | 11.58 | 40.84 | 47.87 | +0.304 | Valid Lexical |
| 2 | `domain_length` | 7.0 | 40.0 | 20.23 | 8.09 | 14.73 | 25.72 | +0.679 | Valid Lexical (Strong) |
| 3 | `path_length` | 0.0 | 38.0 | 13.13 | 8.57 | 14.41 | 11.85 | -0.149 | Valid Lexical |
| 4 | `query_length` | 0.0 | 25.0 | 2.98 | 6.91 | 3.54 | 2.43 | -0.081 | Valid Lexical |
| 5 | `num_dots` | 1.0 | 4.0 | 2.19 | 0.80 | 1.88 | 2.50 | +0.387 | Valid Structural |
| 6 | `num_hyphens` | 0.0 | 4.0 | 0.99 | 1.12 | 0.27 | 1.70 | +0.642 | Valid Structural (Strong) |
| 7 | `num_underscores` | 0.0 | 1.0 | 0.03 | 0.18 | 0.07 | 0.00 | -0.183 | Low Variance |
| 8 | `num_slashes` | 2.0 | 6.0 | 3.53 | 0.83 | 3.79 | 3.27 | -0.315 | Valid Structural |
| 9 | `num_question_marks` | 0.0 | 1.0 | 0.18 | 0.39 | 0.26 | 0.10 | -0.208 | Valid Structural |
| 10 | `num_equal_signs` | 0.0 | 2.0 | 0.26 | 0.59 | 0.32 | 0.20 | -0.106 | Valid Structural |
| 11 | `num_at_symbols` | 0.0 | 0.0 | 0.00 | **0.00** | 0.00 | 0.00 | 0.000 | ⚠️ **Zero Variance (Dead)** |
| 12 | `num_ampersands` | 0.0 | 1.0 | 0.08 | 0.27 | 0.06 | 0.09 | +0.068 | Low Variance |
| 13 | `num_exclamations` | 0.0 | 0.0 | 0.00 | **0.00** | 0.00 | 0.00 | 0.000 | ⚠️ **Zero Variance (Dead)** |
| 14 | `num_tildes` | 0.0 | 0.0 | 0.00 | **0.00** | 0.00 | 0.00 | 0.000 | ⚠️ **Zero Variance (Dead)** |
| 15 | `num_percent_signs` | 0.0 | 0.0 | 0.00 | **0.00** | 0.00 | 0.00 | 0.000 | ⚠️ **Zero Variance (Dead)** |
| 16 | `num_digits` | 0.0 | 16.0 | 2.14 | 3.75 | 0.96 | 3.32 | +0.314 | Valid Lexical |
| 17 | `num_letters` | 11.0 | 65.0 | 33.92 | 10.85 | 32.23 | 35.61 | +0.156 | Valid Lexical |
| 18 | `num_subdomains` | 0.0 | 2.0 | 0.66 | 0.67 | 0.88 | 0.44 | -0.330 | Valid Structural |
| 19 | `is_https` | 0.0 | 1.0 | 0.63 | 0.48 | 0.90 | 0.36 | -0.550 | Valid Protocol |
| 20 | `has_ip` | 0.0 | 1.0 | 0.11 | 0.31 | 0.00 | 0.21 | +0.346 | Valid Structural |
| 21 | `url_entropy` | 3.17 | 4.77 | 4.18 | 0.25 | 4.08 | 4.27 | +0.389 | Information Theoretic |
| 22 | `domain_entropy` | 1.83 | 4.35 | 3.45 | 0.50 | 3.24 | 3.66 | +0.425 | Information Theoretic |
| 23 | `num_digits_domain` | 0.0 | 12.0 | 1.31 | 3.17 | 0.00 | 2.63 | +0.415 | Valid Structural |
| 24 | `num_hyphens_domain` | 0.0 | 4.0 | 0.85 | 1.11 | 0.00 | 1.70 | +0.770 | 🚨 Synthetic Artifact (High) |
| 25 | `num_digits_path` | 0.0 | 7.0 | 0.22 | 1.13 | 0.44 | 0.00 | -0.195 | Low Variance |
| 26 | `tld_risk_score` | 0.0 | 1.0 | 0.32 | 0.47 | 0.00 | 0.64 | +0.686 | 🚨 Synthetic Artifact (High) |
| 27 | `has_port` | 0.0 | 1.0 | 0.04 | 0.20 | 0.00 | 0.08 | +0.205 | Valid Structural |
| 28 | `has_shortener` | 0.0 | 0.0 | 0.00 | **0.00** | 0.00 | 0.00 | 0.000 | ⚠️ **Zero Variance (Dead)** |
| 29 | `has_at_symbol` | 0.0 | 0.0 | 0.00 | **0.00** | 0.00 | 0.00 | 0.000 | ⚠️ **Zero Variance (Dead)** |
| 30 | `has_double_slash_redirect` | 0.0 | 0.0 | 0.00 | **0.00** | 0.00 | 0.00 | 0.000 | ⚠️ **Zero Variance (Dead)** |
| 31 | `has_prefix_suffix_domain` | 0.0 | 1.0 | 0.39 | 0.49 | 0.00 | 0.79 | +0.805 | 🚨 Synthetic Artifact (High) |
| 32 | `brand_similarity_score` | 0.0 | 0.96 | 0.69 | 0.33 | 0.63 | 0.75 | +0.182 | Valid Lexical |
| 33 | `homograph_detected` | 0.0 | 0.0 | 0.00 | **0.00** | 0.00 | 0.00 | 0.000 | ⚠️ **Zero Variance (Dead)** |
| 34 | `suspicious_keyword_count` | 0.0 | 5.0 | 1.23 | 1.24 | 0.31 | 2.16 | +0.742 | Valid Lexical (Strong) |
| 35 | `consecutive_special_chars` | 1.0 | 1.0 | 1.00 | **0.00** | 1.00 | 1.00 | 0.000 | ⚠️ **Zero Variance (Dead)** |
| 36 | `path_depth` | 0.0 | 4.0 | 1.53 | 0.83 | 1.79 | 1.27 | -0.315 | Valid Structural |
| 37 | `query_param_count` | 0.0 | 2.0 | 0.26 | 0.59 | 0.32 | 0.20 | -0.106 | Valid Structural |
| 38 | `whois_domain_age_days` | 1.0 | 4998.0 | 938.80 | 1328.70 | 1707.89 | 169.71 | -0.579 | 🚨 **Label Leakage (Metadata)** |
| 39 | `whois_expiration_days` | 365.0 | 365.0 | 365.00 | **0.00** | 365.00 | 365.00 | 0.000 | ⚠️ **Zero Variance (Dead)** |
| 40 | `ssl_valid` | 0.0 | 1.0 | 0.60 | 0.49 | 0.60 | 0.60 | -0.010 | Balanced Noise |
| 41 | `ssl_age_days` | 0.0 | 180.0 | 113.22 | 86.97 | 161.04 | 65.40 | -0.550 | Correlated with `is_https` |
| 42 | `domain_reputation_score` | 0.10 | 1.00 | 0.53 | 0.16 | 0.60 | 0.46 | -0.470 | 🚨 **Label Leakage (Metadata)** |
| 43 | `virustotal_positive_ratio` | 0.0 | 0.80 | 0.07 | 0.18 | 0.00 | 0.13 | +0.371 | 🚨 **Label Leakage (Metadata)** |
| 44 | `google_safebrowsing_flagged` | 0.0 | 1.0 | 0.04 | 0.21 | 0.00 | 0.09 | +0.215 | 🚨 **Label Leakage (Metadata)** |
| 45 | `phishtank_openphish_match` | 0.0 | 0.0 | 0.00 | **0.00** | 0.00 | 0.00 | 0.000 | ⚠️ **Zero Variance (Dead)** |
| 46 | `suspicious_tld_flag` | 0.0 | 1.0 | 0.32 | 0.47 | 0.00 | 0.64 | +0.686 | 🚨 Synthetic Artifact (High) |

---

## 3. Identification of Root Causes for the 100% Accuracy Illusion

### Root Cause 1: Synthetic Label Leakage in Metadata
In `datasets/generate_datasets.py` (lines 144–165), threat intelligence metadata was generated directly conditioning on the target variable (`label`):
```python
if random.random() < 0.3:
    if label == 1:
        meta["virustotal_positive_ratio"] = random.uniform(0.1, 0.8)
        meta["google_safebrowsing_flagged"] = 1.0 if random.random() < 0.3 else 0.0
        meta["domain_reputation_score"] = random.uniform(0.1, 0.6)
    else:
        meta["virustotal_positive_ratio"] = 0.0
        meta["google_safebrowsing_flagged"] = 0.0
        meta["domain_reputation_score"] = random.uniform(0.7, 1.0)

if random.random() < 0.6:
    if label == 1:
        meta["whois_domain_age_days"] = random.randint(1, 90)
    else:
        meta["whois_domain_age_days"] = random.randint(300, 5000)
```
**Impact:**
- In the generated dataset, zero legitimate websites ever had a non-zero VirusTotal ratio or Google Safe Browsing flag.
- Legitimate domain age was strictly $\ge 300$ days, while phishing domain age was strictly $\le 90$ days. Any decision tree can achieve perfect separation on `whois_domain_age_days <= 90` with zero overlap.
- In production, zero-day phishing sites frequently have unavailable WHOIS/RDAP and 0 VirusTotal hits, rendering a model trained on these synthetic shortcuts ineffective in the real world.

### Root Cause 2: Test Set Contamination (Duplicate URLs)
- Of the 3,000 dataset rows, there are only 2,577 unique URLs (423 duplicate URLs, totaling 612 duplicated rows).
- Under standard random stratified train/test splitting (`test_size=0.20, random_state=42`), **125 out of the 600 test URLs (20.8%) were exact duplicates of URLs present in the training set**.
- Example duplicate URL occurrences:
  - `http://192.168.1.105/paypal/signin.html` appears **14 times**!
  - `http://metamask-wallet-connect-sync.online/import` appears **13 times**!
  - `http://twitter-blue-verification-claim.work/login` appears **13 times**!

### Root Cause 3: Domain Memorization via Repeated Synthetic Seeds
- The synthetic generator used only **40 fixed legitimate domains** (e.g. `google.com`, `paypal.com`, `apple.com`) and **20 fixed phishing pattern templates**.
- Across the 600 test samples, **375 test samples (62.5%) resided on domains that were already in the training set**.
- Because legitimate domains were drawn without hyphens and with standard TLDs, and phishing domains were drawn with hyphens and high-risk TLDs, the model learned trivial domain rules:
  - `has_prefix_suffix_domain`: $r = 0.805$ (100% of legit had 0 hyphens in domain, 78.6% of phishing had hyphens).
  - `tld_risk_score`: $r = 0.686$ (0% of legit had suspicious TLDs, 64% of phishing had them).

### Root Cause 4: 11 Inactive / Zero-Variance Features
11 out of 46 features (23.9%) have identical values across all 3,000 rows ($\sigma = 0.0$):
`num_at_symbols`, `num_exclamations`, `num_tildes`, `num_percent_signs`, `has_shortener`, `has_at_symbol`, `has_double_slash_redirect`, `homograph_detected`, `consecutive_special_chars`, `whois_expiration_days`, `phishtank_openphish_match`.
These features provided zero discriminative value to the classifiers in the current dataset.

---

## 4. Dataset Composition: Synthetic vs. Real-World

| Attribute | Synthetic Baseline (Current) | Target Real-World Balanced Dataset |
| :--- | :--- | :--- |
| **Source** | Algorithmic generation (`generate_datasets.py`) | Verified Feeds: PhishTank, OpenPhish, URLhaus, Tranco/Umbrella Top 1M |
| **Legitimate URLs** | 1,500 (40 domains + random paths) | Real live web URLs across diverse benign industries, blogs, and portals |
| **Phishing URLs** | 1,500 (20 templates + random seeds) | Real confirmed active phishing URLs with verified zero-day lexical structures |
| **Provenance Tracking** | None | Explicit metadata columns: `dataset_source`, `collection_date`, `is_synthetic` |
| **Domain Overlap Policy**| None (62.5% overlap in test set) | **Domain-Grouped Holdout (`GroupShuffleSplit`)** ensuring strict domain separation |
| **Telemetry Leakage** | Hardcoded label shortcuts | Neutral representation / realistic telemetry handling |

---

## 5. Proposed Remediation Plan (Phases 2 – 5)

### Phase 2: Dataset Improvement & Real-World Ingestion
1. **Preserve Baseline**: Copy current dataset to `datasets/phishing_dataset_synthetic_baseline.csv` to serve as a reproducible baseline.
2. **Ingest Verified Real-World Datasets**:
   - Ingest real-world phishing URLs from verified sources:
     - PhishTank verified active feed (`verified_online.csv`).
     - OpenPhish community feed samples.
     - URLhaus online malicious URLs.
   - Ingest real-world legitimate URLs:
     - Tranco / Cisco Umbrella Top 1M popular and trusted domains with benign multi-level paths.
3. **Add Provenance Schema**:
   Add explicit provenance columns to the dataset: `dataset_source` (e.g. `phishtank`, `tranco`, `synthetic_baseline`), `collection_date`, and `is_synthetic` (`True`/`False`).
4. **Eliminate Metadata Leakage**:
   - Ensure external threat intelligence and WHOIS features are NOT generated conditionally based on labels.
   - For offline URLs without active telemetry, assign neutral default values or train primarily on structural/lexical features, matching real-world first-contact inference.

### Phase 3: Model Training & Rigorous Evaluation
1. **Deduplication**: Strictly remove duplicate URLs before train/test splitting.
2. **Domain-Grouped Evaluation Split**:
   - Use `GroupShuffleSplit` on the registered domain (eTLD+1) so that **no domain in the test set ever appeared in the training set**.
   - This ensures the model learns true generalization of phishing patterns rather than memorizing domain names.
3. **Compare Candidates**:
   - Train Random Forest, Logistic Regression, and XGBoost on the deduplicated, domain-separated dataset.
   - Calculate genuine evaluation metrics: Accuracy, Precision, Recall, F1-Score, ROC-AUC, and Confusion Matrix.
   - Expect realistic real-world performance (typically ~95%–98% on unseen domains) rather than the artificial 100%.
4. **Explainable AI (SHAP)**:
   - Fit `shap.TreeExplainer` on the genuine XGBoost model to provide explainable feature contributions for live URL scans.

### Phase 4: Backend Model Integration
1. Verify FastAPI `SHAPExplainerService` and `DecisionEngine` correctly load the new model artifacts.
2. Verify feature names, types, and sequence exactly match `feature_names.joblib`.
3. Validate against test suite `backend/tests/test_forensics_matrix.py`.

### Phase 5: Dashboard Telemetry
1. Expose real dataset provenance breakdown on the UI:
   - Synthetic records count vs. Real-world records count.
   - Training samples vs. Testing samples (domain-grouped).
   - Real evaluation metrics from `ai_engine/models/metrics.json`.
   - Live user scan counts queried directly from MySQL `scan_history`.
2. Display zero fabricated metrics or mock counters.

---

## 6. Audit Conclusion & Next Actions

The dataset audit conclusively identifies why the current model achieved an artificial 100% accuracy score and provides the empirical basis for transitioning to a robust, real-world trained system.

We are ready to proceed with **Phase 2 (Dataset Improvement)** and **Phase 3 (Model Retraining with Grouped Holdout Split)** upon your confirmation.
