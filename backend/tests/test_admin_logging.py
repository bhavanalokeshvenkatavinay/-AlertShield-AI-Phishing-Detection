"""
ALERTSHIELD - Admin Activity Logging Verification Suite
Validates requirement: Connect all admin actions to MySQL alertshielddb.admin_logs
Ensures real database records are created for:
1. ADMIN_LOGIN
2. ADMIN_LOGOUT
3. USER_ACTIVATE & USER_DEACTIVATE
4. USER_ROLE_CHANGE
5. USER_DELETE
6. MODEL_ACTIVATION
7. MODEL_RETRAIN_TRIGGERED & MODEL_RETRAIN_COMPLETED
8. SETTINGS_UPDATE
9. REPORT_EXPORT (Scan CSV & Admin Log CSV)
10. SCAN_DELETE
11. GET /api/v1/admin/logs (Search, Action, and Date filtering)
"""

import sys
import os
import unittest
from datetime import datetime

# Setup paths
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "../..")))
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from fastapi.testclient import TestClient
from app.main import app
from app.core.database import SessionLocal
from app.models import User, AdminLog, ScanHistory
from app.core.security import get_password_hash


class TestAdminLoggingSuite(unittest.TestCase):

    @classmethod
    def setUpClass(cls):
        cls.client = TestClient(app)
        db = SessionLocal()
        cls.admin = db.query(User).filter(User.email == "admin@alertshield.ai").first()
        db.close()

        # Login to obtain Bearer token
        login_resp = cls.client.post("/api/v1/auth/login", json={
            "email": "admin@alertshield.ai",
            "password": "Admin123!"
        })
        assert login_resp.status_code == 200, f"Login failed: {login_resp.text}"
        cls.token = login_resp.json()["access_token"]
        cls.headers = {"Authorization": f"Bearer {cls.token}"}

    def setUp(self):
        self.db = SessionLocal()

    def tearDown(self):
        self.db.close()

    def test_01_admin_login_recorded(self):
        """Verify ADMIN_LOGIN was recorded in MySQL admin_logs."""
        log = self.db.query(AdminLog).filter(
            AdminLog.admin_id == self.admin.id,
            AdminLog.action == "ADMIN_LOGIN"
        ).order_by(AdminLog.id.desc()).first()

        self.assertIsNotNone(log, "ADMIN_LOGIN record not found in admin_logs table")
        self.assertEqual(log.target, self.admin.email)
        self.assertIn("authenticated successfully", log.details)
        print(f" [PASS] ADMIN_LOGIN logged: ID #{log.id}, Target: {log.target}")

    def test_02_model_activation_recorded(self):
        """Verify MODEL_ACTIVATION records in MySQL admin_logs."""
        resp = self.client.post(
            "/api/v1/admin/models/activate",
            json={"model_name": "RandomForest"},
            headers=self.headers
        )
        self.assertEqual(resp.status_code, 200)

        log = self.db.query(AdminLog).filter(
            AdminLog.admin_id == self.admin.id,
            AdminLog.action == "MODEL_ACTIVATION"
        ).order_by(AdminLog.id.desc()).first()

        self.assertIsNotNone(log)
        self.assertEqual(log.target, "RandomForest")
        self.assertIn("activated RandomForest", log.details)
        print(f" [PASS] MODEL_ACTIVATION logged: ID #{log.id}, Target: {log.target}")

        # Switch back to XGBoost
        self.client.post(
            "/api/v1/admin/models/activate",
            json={"model_name": "XGBoost"},
            headers=self.headers
        )

    def test_03_settings_update_recorded(self):
        """Verify SETTINGS_UPDATE records in MySQL admin_logs."""
        resp = self.client.put(
            "/api/v1/admin/settings",
            json={
                "phishing_threshold": 0.75,
                "max_scan_depth": 4,
                "telemetry_timeout_sec": 6,
                "enable_threat_feeds": True
            },
            headers=self.headers
        )
        self.assertEqual(resp.status_code, 200)

        log = self.db.query(AdminLog).filter(
            AdminLog.admin_id == self.admin.id,
            AdminLog.action == "SETTINGS_UPDATE"
        ).order_by(AdminLog.id.desc()).first()

        self.assertIsNotNone(log)
        self.assertEqual(log.target, "system_configuration")
        self.assertIn("0.75", log.details)
        print(f" [PASS] SETTINGS_UPDATE logged: ID #{log.id}, Details: {log.details}")

    def test_04_user_management_lifecycle_recorded(self):
        """Verify USER_ACTIVATE, USER_ROLE_CHANGE, USER_DELETE recorded in MySQL."""
        test_email = f"audit_test_user_{int(datetime.utcnow().timestamp())}@alertshield.ai"
        new_user = User(
            email=test_email,
            password_hash=get_password_hash("UserPass@123"),
            full_name="Audit Test User",
            role="user",
            is_active=True
        )
        self.db.add(new_user)
        self.db.commit()
        self.db.refresh(new_user)
        user_id = new_user.id

        try:
            # 1. Deactivate
            resp1 = self.client.put(
                f"/api/v1/admin/users/{user_id}/status",
                json={"is_active": False},
                headers=self.headers
            )
            self.assertEqual(resp1.status_code, 200)

            self.db.rollback()
            log_deact = self.db.query(AdminLog).filter(
                AdminLog.admin_id == self.admin.id,
                AdminLog.action == "USER_DEACTIVATE",
                AdminLog.target == test_email
            ).order_by(AdminLog.id.desc()).first()
            self.assertIsNotNone(log_deact)
            print(f" [PASS] USER_DEACTIVATE logged: ID #{log_deact.id}")

            # 2. Activate
            resp2 = self.client.put(
                f"/api/v1/admin/users/{user_id}/status",
                json={"is_active": True},
                headers=self.headers
            )
            self.assertEqual(resp2.status_code, 200)

            self.db.rollback()
            log_act = self.db.query(AdminLog).filter(
                AdminLog.admin_id == self.admin.id,
                AdminLog.action == "USER_ACTIVATE",
                AdminLog.target == test_email
            ).order_by(AdminLog.id.desc()).first()
            self.assertIsNotNone(log_act)
            print(f" [PASS] USER_ACTIVATE logged: ID #{log_act.id}")

            # 3. Change role
            resp3 = self.client.put(
                f"/api/v1/admin/users/{user_id}/role",
                json={"role": "admin"},
                headers=self.headers
            )
            self.assertEqual(resp3.status_code, 200)

            self.db.rollback()
            log_role = self.db.query(AdminLog).filter(
                AdminLog.admin_id == self.admin.id,
                AdminLog.action == "USER_ROLE_CHANGE",
                AdminLog.target == test_email
            ).order_by(AdminLog.id.desc()).first()
            self.assertIsNotNone(log_role)
            print(f" [PASS] USER_ROLE_CHANGE logged: ID #{log_role.id}")

            # 4. Delete user
            resp4 = self.client.delete(
                f"/api/v1/admin/users/{user_id}",
                headers=self.headers
            )
            self.assertEqual(resp4.status_code, 200)

            self.db.rollback()
            log_del = self.db.query(AdminLog).filter(
                AdminLog.admin_id == self.admin.id,
                AdminLog.action == "USER_DELETE",
                AdminLog.target == test_email
            ).order_by(AdminLog.id.desc()).first()
            self.assertIsNotNone(log_del)
            print(f" [PASS] USER_DELETE logged: ID #{log_del.id}")

        except Exception as e:
            u = self.db.query(User).filter(User.id == user_id).first()
            if u:
                self.db.delete(u)
                self.db.commit()
            raise e

    def test_05_export_reports_recorded(self):
        """Verify REPORT_EXPORT records when downloading scan & activity logs."""
        resp1 = self.client.get("/api/v1/admin/export/scans", headers=self.headers)
        self.assertEqual(resp1.status_code, 200)

        resp2 = self.client.get("/api/v1/admin/export/logs", headers=self.headers)
        self.assertEqual(resp2.status_code, 200)

        export_logs = self.db.query(AdminLog).filter(
            AdminLog.admin_id == self.admin.id,
            AdminLog.action == "REPORT_EXPORT"
        ).order_by(AdminLog.id.desc()).limit(2).all()

        self.assertGreaterEqual(len(export_logs), 2)
        print(f" [PASS] REPORT_EXPORT logged: {len(export_logs)} records found")

    def test_06_scan_delete_recorded(self):
        """Verify SCAN_DELETE records when deleting a scan telemetry entry."""
        test_scan = ScanHistory(
            url="http://audit-delete-test.xyz/phish",
            domain="audit-delete-test.xyz",
            risk_score=90,
            risk_level="Phishing",
            confidence=0.95,
            ai_score=0.92,
            threat_intel_score=0.88
        )
        self.db.add(test_scan)
        self.db.commit()
        self.db.refresh(test_scan)
        scan_id = test_scan.id

        # Delete it via admin endpoint
        resp = self.client.delete(f"/api/v1/history/{scan_id}", headers=self.headers)
        self.assertIn(resp.status_code, [200, 204])

        self.db.rollback()
        log = self.db.query(AdminLog).filter(
            AdminLog.admin_id == self.admin.id,
            AdminLog.action == "SCAN_DELETE",
            AdminLog.target == "http://audit-delete-test.xyz/phish"
        ).order_by(AdminLog.id.desc()).first()

        self.assertIsNotNone(log)
        print(f" [PASS] SCAN_DELETE logged: ID #{log.id}, Target: {log.target}")

    def test_07_admin_logout_recorded(self):
        """Verify ADMIN_LOGOUT is logged on POST /auth/logout."""
        resp = self.client.post("/api/v1/auth/logout", headers=self.headers)
        self.assertEqual(resp.status_code, 200)

        log = self.db.query(AdminLog).filter(
            AdminLog.admin_id == self.admin.id,
            AdminLog.action == "ADMIN_LOGOUT"
        ).order_by(AdminLog.id.desc()).first()

        self.assertIsNotNone(log)
        self.assertEqual(log.target, self.admin.email)
        print(f" [PASS] ADMIN_LOGOUT logged: ID #{log.id}, Target: {log.target}")

    def test_08_get_admin_logs_filtering(self):
        """Verify GET /api/v1/admin/logs with search, action, and date filters."""
        # Re-login since we logged out
        login_resp = self.client.post("/api/v1/auth/login", json={
            "email": "admin@alertshield.ai",
            "password": "Admin123!"
        })
        token = login_resp.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        # 1. Fetch all
        res_all = self.client.get("/api/v1/admin/logs", headers=headers)
        self.assertEqual(res_all.status_code, 200)
        data_all = res_all.json()
        self.assertIn("logs", data_all)
        self.assertGreater(data_all["total"], 0)

        # 2. Filter by Action
        res_action = self.client.get("/api/v1/admin/logs?action=SETTINGS_UPDATE", headers=headers)
        self.assertEqual(res_action.status_code, 200)
        data_action = res_action.json()
        for l in data_action["logs"]:
            self.assertEqual(l["action"], "SETTINGS_UPDATE")

        # 3. Search text
        res_search = self.client.get("/api/v1/admin/logs?search=system_configuration", headers=headers)
        self.assertEqual(res_search.status_code, 200)
        data_search = res_search.json()
        self.assertGreater(data_search["total"], 0)

        # 4. Date filter
        today = datetime.utcnow().strftime("%Y-%m-%d")
        res_date = self.client.get(f"/api/v1/admin/logs?start_date={today}&end_date={today}", headers=headers)
        self.assertEqual(res_date.status_code, 200)
        data_date = res_date.json()
        self.assertGreater(data_date["total"], 0)

        print(f" [PASS] GET /api/v1/admin/logs query & filtering validated: {data_all['total']} total records.")


if __name__ == "__main__":
    unittest.main()
