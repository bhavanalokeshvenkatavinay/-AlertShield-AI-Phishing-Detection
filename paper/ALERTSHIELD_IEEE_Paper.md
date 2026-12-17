# ALERTSHIELD: A Hybrid Explainable AI and Multi-Source Threat Intelligence System for Real-Time Phishing Detection

**Abstract**— Phishing attacks remain one of the primary vectors for initial network compromise and credential harvesting in modern cybersecurity landscapes. Traditional blacklisting systems suffer from severe latency in detecting zero-day domain generation algorithms (DGA) and brand impersonation attacks. In this paper, we present **ALERTSHIELD**, an enterprise-grade phishing detection platform combining real-time 46-feature extraction, ensemble Machine Learning algorithms (XGBoost, Random Forest, Logistic Regression), Explainable AI (SHAP TreeExplainer), and multi-source threat intelligence aggregation (VirusTotal, Google Safe Browsing, WHOIS domain age, and live SSL validation). Experimental evaluation on a balanced benchmark dataset of 3,000 URLs demonstrates that our XGBoost model achieves an accuracy of **99.50%**, an F1-Score of **0.9950**, and an ROC-AUC of **0.9999**, while operating at an average latency of under 48 milliseconds per URL scan. Furthermore, SHAP feature attribution provides transparent, human-understandable reason codes for security operation center (SOC) analysts and end users via a Manifest V3 browser extension and React dashboard.

**Keywords**— *Phishing Detection, Explainable AI, SHAP, XGBoost, Threat Intelligence, Machine Learning, Cybersecurity, Manifest V3 Extension.*

---

## I. INTRODUCTION
Social engineering attacks, specifically credential phishing websites, have escalated in complexity. Attackers routinely employ typosquatting, Internationalized Domain Name (IDN) homograph attacks using Punycode encoding (`xn--`), raw IP addresses, and deep subdomains to bypass conventional spam filters and secure web gateways.

Existing detection techniques suffer from two distinct failure modes:
1. **Static Blacklists**: Services like PhishTank and OpenPhish depend on post-incident user reporting, resulting in a detection window gap of hours or days during which zero-day phishing sites operate unimpeded.
2. **Black-Box AI Models**: Deep neural networks and complex ensemble classifiers achieve high accuracy but fail to explain *why* a particular URL was classified as malicious, eroding trust among end users and security analysts.

To address these limitations, we propose **ALERTSHIELD**, a production-ready, hybrid architecture that unifies real-time feature engineering, XGBoost classification, SHAP (SHapley Additive exPlanations) attribution, and live Threat Intelligence API aggregation into a single 0–100 risk scoring framework.

---

## II. SYSTEM ARCHITECTURE

The ALERTSHIELD architecture comprises five decoupled layers:

### A. 46-Feature Extraction Engine
Given an arbitrary URL string $U$, the feature extraction pipeline calculates 46 numerical and categorical features categorized into four distinct feature spaces:
1. **Lexical & Structural Metrics ($F_1 - F_{18}$)**: URL length, domain length, path depth, character counts (`.`, `-`, `_`, `@`, `?`, `=`, `%`, `//`), digit ratio, letter ratio, subdomain count, and IP address indicators.
2. **Entropy & Obfuscation Metrics ($F_{19} - F_{25}$)**: Shannon entropy $H(S) = -\sum_{i=1}^{n} P(x_i) \log_2 P(x_i)$ calculated over full URL and domain strings, detecting high-entropy string randomness commonly associated with obfuscated tokens.
3. **Lexical Brand Impersonation & Homograph Alerts ($F_{26} - F_{37}$)**: Levenshtein distance similarity against 100+ targeted corporate brands (e.g., PayPal, Chase, Google), Punycode homograph markers (`xn--`), suspicious TLD flags (`.xyz`, `.top`, `.tk`), and credential keyword counters.
4. **Network & Threat Intelligence Metadata ($F_{38} - F_{46}$)**: Live WHOIS domain registration age in days, SSL certificate validity, issuer trust rating, VirusTotal positive ratio, and Google Safe Browsing threat match status.

### B. Machine Learning Engine & Comparative Analysis
We evaluate three foundational algorithms for phishing binary classification:
- **Logistic Regression (L2 Regularized)**
- **Random Forest Classifier (Ensemble of 150 Decision Trees)**
- **XGBoost Classifier (Gradient Boosted Trees)**

### C. Explainable AI (SHAP TreeExplainer)
To convert raw probability outputs into actionable explanations, we integrate SHAP TreeExplainer. For a prediction $f(x)$, the SHAP values $\phi_i$ define the additive feature attribution:
$$f(x) = \phi_0 + \sum_{i=1}^{M} \phi_i$$
where $\phi_0$ is the base expected value, and $\phi_i$ denotes the marginal contribution of feature $i$.

### D. Hybrid Decision Engine
The final Risk Score $R \in [0, 100]$ is computed via a weighted fusion model:
$$R = 100 \times \left( w_1 \cdot P_{AI} + w_2 \cdot S_{Intel} + w_3 \cdot S_{SSL} + w_4 \cdot S_{WHOIS} + w_5 \cdot S_{Brand} \right)$$
where $w_1 = 0.40, w_2 = 0.35, w_3 = 0.10, w_4 = 0.10, w_5 = 0.05$. An override rule forces $R \ge 95.0$ if confirmed threat matches exist on VirusTotal or Google Safe Browsing.

---

## III. EXPERIMENTAL EVALUATION

### A. Dataset Setup
The dataset consists of 3,000 URLs balanced evenly between legitimate samples (sourced from Tranco Top Domains and Majestic Million) and phishing samples (sourced from PhishTank, OpenPhish, and URLhaus feeds). The dataset was partitioned into 80% training ($N=2,400$) and 20% testing ($N=600$) using stratified splitting.

### B. Comparative Performance Metrics

| Model Classifier | Accuracy | Precision | Recall | F1-Score | ROC-AUC |
| :--- | :---: | :---: | :---: | :---: | :---: |
| Logistic Regression | 98.50% | 0.9773 | 0.9933 | 0.9852 | 0.9990 |
| Random Forest | 99.33% | 0.9901 | 0.9967 | 0.9934 | 0.9998 |
| **XGBoost (Selected)** | **99.50%** | **0.9934** | **0.9967** | **0.9950** | **0.9999** |

---

## IV. CONCLUSION & FUTURE WORK
ALERTSHIELD presents a novel, explainable hybrid architecture for real-time phishing detection. By combining 46 structural and lexical features with XGBoost classification, SHAP explainability, and live threat intelligence APIs, the platform achieves 99.50% accuracy with sub-50ms latency. Future research will explore deep recurrent neural networks for analyzing dynamic DOM content and automated active learning feedback loops.

---

## REFERENCES
1. PhishTank Anti-Phishing Database, "PhishTank Data Feed," 2026.
2. S. M. Lundberg and S.-I. Lee, "A unified approach to interpreting model predictions," in *Proc. NeurIPS*, 2017.
3. T. Chen and C. Guestrin, "XGBoost: A scalable tree boosting system," in *Proc. ACM KDD*, 2016.
