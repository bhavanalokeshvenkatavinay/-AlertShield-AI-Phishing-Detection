"""
ALERTSHIELD - 10-Layer Forensics Matrix & Decision Engine Verification Test Suite
Tests:
1. Google Safe Browsing HTTP 401 Authentication Error Handling
2. Google Safe Browsing and VirusTotal Timeouts
3. SSL/TLS Handshake Timeout (unverified, not marked invalid)
4. Missing / Private WHOIS records (unverified, not penalized)
5. VirusTotal Zero Detections (not guaranteed safe)
6. Plain HTTP URLs (not falsely declared phishing)
7. HTTPS Phishing URLs (HTTPS != safe)
8. Confirmed Malicious / Blacklist URLs (override to Phishing)
9. INCONCLUSIVE Verdict on Incomplete / Failed Telemetry (never falsely Safe 0/100)
10. Authoritative Whitelist Verification (google.com -> Safe)
11. XGBoost Model Loading & SHAP Explainability Integrity
"""

import sys
import os
import unittest
from unittest.mock import patch, MagicMock
import requests

# Add workspace and backend paths
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "../..")))
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.services.threat_intel.feeds_matcher import check_google_safebrowsing, check_virustotal, check_phishtank_openphish
from app.services.threat_intel.ssl_validator import validate_ssl
from app.services.threat_intel.whois_checker import check_whois
from app.services.decision_engine import DecisionEngine
from ai_engine.explain import SHAPExplainerService


class TestForensicsMatrix(unittest.TestCase):

    def setUp(self):
        self.engine = DecisionEngine()

    # 1. Google Safe Browsing HTTP 401 must be an Authentication Error, never clean
    @patch("requests.post")
    def test_gsb_401_authentication_error(self, mock_post):
        mock_resp = MagicMock()
        mock_resp.status_code = 401
        mock_post.return_value = mock_resp

        res = check_google_safebrowsing("http://unknown-suspicious-domain.xyz")
        self.assertEqual(res["status"], "ERROR")
        self.assertEqual(res["error_type"], "AUTHENTICATION_ERROR")
        self.assertIn("401", res["message"])
        self.assertNotEqual(res["status"], "CLEAN")

    # 2. Google Safe Browsing Timeout
    @patch("requests.post")
    def test_gsb_timeout(self, mock_post):
        mock_post.side_effect = requests.exceptions.Timeout("Connection timed out")

        res = check_google_safebrowsing("http://unknown-suspicious-domain.xyz")
        self.assertEqual(res["status"], "TIMEOUT")
        self.assertNotEqual(res["status"], "CLEAN")

    # 3. SSL/TLS Handshake Timeout must NOT mean invalid certificate
    @patch("socket.create_connection")
    def test_ssl_timeout_unverified(self, mock_conn):
        import socket
        mock_conn.side_effect = socket.timeout("Handshake timed out")

        res = validate_ssl("slow-response-domain.org")
        self.assertEqual(res["status"], "TIMEOUT")
        # Critical rule: ssl_valid must be None (unverified), not False (invalid)
        self.assertIsNone(res["ssl_valid"])
        self.assertIn("timed out", res["security_note"])

    # 4. Missing WHOIS data must NOT be interpreted as old or new domain
    @patch("requests.get")
    def test_missing_whois_unverified(self, mock_get):
        mock_resp = MagicMock()
        mock_resp.status_code = 404
        mock_get.return_value = mock_resp

        res = check_whois("private-registration-domain.com")
        self.assertEqual(res["status"], "UNAVAILABLE")
        self.assertIsNone(res["domain_age_days"])
        self.assertFalse(res["is_available"])

    # 5. VirusTotal Zero detections must NOT guarantee a safe website
    @patch("requests.get")
    def test_virustotal_zero_hits_note(self, mock_get):
        mock_resp = MagicMock()
        mock_resp.status_code = 200
        mock_resp.json.return_value = {
            "data": {
                "attributes": {
                    "last_analysis_stats": {
                        "malicious": 0, "suspicious": 0, "harmless": 65, "undetected": 25
                    }
                }
            }
        }
        mock_get.return_value = mock_resp

        res = check_virustotal("https://brand-new-phish-domain.xyz")
        self.assertEqual(res["status"], "CLEAN")
        self.assertEqual(res["positives"], 0)
        self.assertIn("Zero detections do not guarantee", res["message"])

    # 6. Benign plain HTTP URL must NOT automatically be flagged as Phishing
    def test_benign_http_not_phishing(self):
        # example.com is standard benign HTTP
        res = self.engine.analyze_url("http://example.com")
        self.assertNotEqual(res["risk_level"], "Phishing")
        self.assertLess(res["risk_score"], 40.0)

    # 7. HTTPS Phishing URL must still be detected as Phishing (HTTPS != Safe)
    def test_https_phishing_detected(self):
        # A phishing URL served over HTTPS
        res = self.engine.analyze_url("https://paypal-security-update-account.com/login.php")
        self.assertEqual(res["risk_level"], "Phishing")
        self.assertGreaterEqual(res["risk_score"], 75.0)

    # 8. Confirmed Malicious / Blacklist URL overrides to Phishing
    def test_confirmed_blacklist_override(self):
        res = self.engine.analyze_url("http://chasebank-secure-customer-login.top/account/verify")
        self.assertEqual(res["risk_level"], "Phishing")
        self.assertGreaterEqual(res["risk_score"], 90.0)

    # 9. INCONCLUSIVE: Critical checks failed on unknown domain must NEVER declare SAFE 0/100
    @patch("app.services.threat_intel.threat_service.validate_ssl")
    @patch("app.services.threat_intel.threat_service.check_whois")
    @patch("app.services.threat_intel.threat_service.check_google_safebrowsing")
    @patch("app.services.threat_intel.threat_service.check_virustotal")
    def test_inconclusive_verdict_when_checks_fail(self, mock_vt, mock_gsb, mock_whois, mock_ssl):
        # Simulate SSL timeout, WHOIS unavailable, GSB 401 auth error, VT not in db
        mock_ssl.return_value = {
            "status": "TIMEOUT",
            "ssl_valid": None,
            "security_note": "Handshake timed out"
        }
        mock_whois.return_value = {
            "status": "UNAVAILABLE",
            "is_available": False,
            "domain_age_days": None,
            "message": "Private records"
        }
        mock_gsb.return_value = {
            "status": "ERROR",
            "error_type": "AUTHENTICATION_ERROR",
            "flagged": None,
            "message": "HTTP 401 Unauthorized"
        }
        mock_vt.return_value = {
            "status": "UNAVAILABLE",
            "positives": None,
            "total": None,
            "message": "Not in database"
        }

        # Analyze an unknown domain with clean structure but failed/unverified telemetry
        res = self.engine.analyze_url("http://myresearchnotes.org")
        
        # Must be INCONCLUSIVE, NEVER SAFE 0/100!
        self.assertEqual(res["risk_level"], "Inconclusive")
        self.assertTrue(res["is_inconclusive"])
        self.assertGreaterEqual(res["risk_score"], 40.0)
        self.assertIn("Assessment Inconclusive", res["reasons"][0])

    # 10. Authoritative Whitelist Domain is verified Safe
    def test_authoritative_domain_safe(self):
        res = self.engine.analyze_url("https://google.com")
        self.assertEqual(res["risk_level"], "Safe")
        self.assertLessEqual(res["risk_score"], 15.0)

    # 11. XGBoost Model & SHAP Explainer Integrity
    def test_xgboost_model_and_shap_integrity(self):
        svc = SHAPExplainerService()
        self.assertTrue(svc.model is not None, "XGBoost model should be loaded in memory")
        self.assertTrue(svc.explainer is not None, "SHAP explainer should be initialized")
        
        res = svc.predict_and_explain("https://google.com")
        self.assertTrue(res["model_loaded"])
        self.assertIn("XGBoost", res["model_name"])
        self.assertIsNotNone(res["phishing_probability"])
        self.assertGreater(len(res["shap_contributions"]), 0, "SHAP contributions must be populated")


if __name__ == "__main__":
    unittest.main()
