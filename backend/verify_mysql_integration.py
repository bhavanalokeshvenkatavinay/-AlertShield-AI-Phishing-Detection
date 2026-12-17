"""
ALERTSHIELD - End-to-End MySQL Backend Integration Test
"""

import sys
import os

# Set sys.path
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))
sys.path.append(os.path.abspath(os.path.dirname(__file__)))

from app.core.config import settings
from app.core.database import SessionLocal, init_db, engine
from app.models.user import User
from app.models.scan_history import ScanHistory
from app.models.report import Report
from app.models.others import Feedback, APICache, ModelVersion, AdminLog
from app.core.security import get_password_hash, verify_password, create_access_token
from app.services.decision_engine import DecisionEngine


def run_integration_test():
    print("==========================================================")
    print("  ALERTSHIELD - BACKEND & MYSQL INTEGRATION TEST")
    print("==========================================================")
    print(f"Database URL: {settings.DATABASE_URL.split('@')[-1]}")
    
    # Step 1: Ensure DB & Tables are created
    init_db()
    db = SessionLocal()

    try:
        # Step 2: Test User Registration / Query
        test_email = "admin@alertshield.ai"
        user = db.query(User).filter(User.email == test_email).first()
        if not user:
            user = User(
                email=test_email,
                password_hash=get_password_hash("Admin123!"),
                full_name="System Administrator",
                role="admin"
            )
            db.add(user)
            db.commit()
            db.refresh(user)
            print(f"[+] Created Admin User in MySQL: ID={user.id}, Email={user.email}, Role={user.role}")
        else:
            print(f"[+] Found Existing User in MySQL: ID={user.id}, Email={user.email}")

        # Step 3: Test Password verification & JWT Token generation
        assert verify_password("Admin123!", user.password_hash)
        token = create_access_token(subject=user.id, role=user.role)
        print(f"[+] Generated JWT Token: {token[:25]}...")

        # Step 4: Test Decision Engine & Scan History Persistence
        engine_svc = DecisionEngine()
        scan_result = engine_svc.analyze_url("https://paypal-secure-login-update.com/signin", db=db)
        
        scan_entry = ScanHistory(
            user_id=user.id,
            url=scan_result["url"],
            domain=scan_result["domain"],
            risk_score=scan_result["risk_score"],
            risk_level=scan_result["risk_level"],
            confidence=scan_result["confidence"],
            ai_score=scan_result["ai_score"],
            threat_intel_score=scan_result["threat_intel_score"],
            shap_explanations=scan_result["reasons"],
            threat_details=scan_result["threat_details"]
        )
        db.add(scan_entry)
        db.commit()
        db.refresh(scan_entry)
        print(f"[+] Saved Scan History to MySQL: ID={scan_entry.id}, Risk={scan_entry.risk_level} ({scan_entry.risk_score}/100)")

        # Step 5: Test Report submission
        report = Report(
            user_id=user.id,
            url="http://fake-bank-login.com",
            category="phishing",
            description="Phishing impersonation page targeting credentials"
        )
        db.add(report)
        db.commit()
        db.refresh(report)
        print(f"[+] Saved Report to MySQL: ID={report.id}, Category={report.category}")

        # Step 6: Test Feedback submission
        fb = Feedback(
            scan_id=scan_entry.id,
            user_id=user.id,
            correct_label="phishing",
            comments="Correctly detected high-risk phishing domain"
        )
        db.add(fb)
        db.commit()
        db.refresh(fb)
        print(f"[+] Saved Feedback to MySQL: ID={fb.id}, Label={fb.correct_label}")

        # Step 7: Verify Counts Across Tables
        user_count = db.query(User).count()
        scan_count = db.query(ScanHistory).count()
        report_count = db.query(Report).count()
        fb_count = db.query(Feedback).count()
        cache_count = db.query(APICache).count()

        print("\n--- Current MySQL Database Table Counts ---")
        print(f"Users:        {user_count}")
        print(f"Scan History: {scan_count}")
        print(f"Reports:      {report_count}")
        print(f"Feedback:     {fb_count}")
        print(f"API Cache:    {cache_count}")
        print("------------------------------------------")

        print("\n[SUCCESS] Backend & MySQL Database connection is 100% operational!")

    finally:
        db.close()


if __name__ == "__main__":
    run_integration_test()
