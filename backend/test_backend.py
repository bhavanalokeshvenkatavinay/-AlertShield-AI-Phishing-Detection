"""
ALERTSHIELD - Backend & Decision Engine Verification Test Script
"""

import sys
import os

# Set PYTHONPATH
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))
sys.path.append(os.path.abspath(os.path.dirname(__file__)))

from app.services.decision_engine import DecisionEngine

def run_tests():
    engine = DecisionEngine()

    test_urls = [
        ("https://google.com", "Expected Safe"),
        ("http://paypal-security-update-account.com/login.php", "Expected Phishing"),
        ("http://192.168.1.1/signin.html", "Expected IP Phishing")
    ]

    print("==================================================")
    print("      TESTING ALERTSHIELD HYBRID DECISION ENGINE  ")
    print("==================================================")

    for url, note in test_urls:
        res = engine.analyze_url(url)
        print(f"\nURL: {res['url']}")
        print(f"Domain: {res['domain']}")
        print(f"Risk Score: {res['risk_score']} / 100")
        print(f"Risk Level: {res['risk_level']}")
        print(f"Confidence: {res['confidence']}%")
        print(f"Reasons: {res['reasons']}")
        print("--------------------------------------------------")

if __name__ == "__main__":
    run_tests()
