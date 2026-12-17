"""
ALERTSHIELD - Dashboard Real Database Integration Test Suite
Validates:
1. Dashboard total scans equals SELECT COUNT(*) FROM scan_history
2. Exact classification counts fetched directly from MySQL database
3. All 8 distinct risk_level categories are preserved (Safe, Low, Medium, Suspicious, Inconclusive, High, Critical, Phishing)
4. Low, Medium, High, and Critical are NOT silently combined with Suspicious or Phishing
5. Donut chart data matches actual database counts
6. Daily scan trends reflect genuine scanned_at timestamps
7. Average latency returns 'N/A' when no execution-time data is recorded (no fabricated latency)
8. Saving a new scan immediately reflects in updated dashboard telemetry
"""

import sys
import os
import unittest

# Setup paths
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "../..")))
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from fastapi.testclient import TestClient
from sqlalchemy import func
from app.main import app
from app.core.database import SessionLocal
from app.models.scan_history import ScanHistory


class TestDashboardRealDatabaseIntegration(unittest.TestCase):

    @classmethod
    def setUpClass(cls):
        cls.client = TestClient(app)

    def setUp(self):
        self.db = SessionLocal()

    def tearDown(self):
        self.db.close()

    def test_01_total_scans_equals_select_count(self):
        """Test that dashboard total scans equals SELECT COUNT(*) FROM scan_history."""
        expected_total = self.db.query(func.count(ScanHistory.id)).scalar()

        # Test default call (which defaults to 'all' / All Time)
        resp = self.client.get("/api/v1/analytics/dashboard")
        self.assertEqual(resp.status_code, 200)
        data = resp.json()

        actual_total = data["summary"]["total_scans"]
        self.assertEqual(
            actual_total,
            expected_total,
            f"Dashboard total scans ({actual_total}) does NOT equal SELECT COUNT(*) FROM scan_history ({expected_total})!"
        )
        print(f" [PASS] Total scans strictly equals SELECT COUNT(*) FROM scan_history: {actual_total}")

        # Also test with explicit ?time_range=all
        resp_all = self.client.get("/api/v1/analytics/dashboard?time_range=all")
        self.assertEqual(resp_all.status_code, 200)
        self.assertEqual(resp_all.json()["summary"]["total_scans"], expected_total)

    def test_02_classification_counts_match_database_directly(self):
        """Test that classification counts are fetched directly from MySQL without mock data."""
        # Query MySQL directly for all distinct risk_level counts
        db_distribution = dict(
            self.db.query(ScanHistory.risk_level, func.count(ScanHistory.id))
            .group_by(ScanHistory.risk_level)
            .all()
        )

        resp = self.client.get("/api/v1/analytics/dashboard?time_range=all")
        self.assertEqual(resp.status_code, 200)
        summary = resp.json()["summary"]
        api_counts = summary["risk_level_counts"]

        for risk_level, expected_count in db_distribution.items():
            actual_count = api_counts.get(risk_level, 0)
            self.assertEqual(
                actual_count,
                expected_count,
                f"Mismatch for risk_level '{risk_level}': API returned {actual_count}, expected {expected_count}"
            )
            print(f" [PASS] Direct DB match for '{risk_level}': {actual_count} records")

    def test_03_no_silent_combining_of_risk_levels(self):
        """Test that Low/Medium and High/Critical are NOT combined with Suspicious or Phishing."""
        resp = self.client.get("/api/v1/analytics/dashboard?time_range=all")
        self.assertEqual(resp.status_code, 200)
        summary = resp.json()["summary"]

        low_count = summary["low_risk_urls"]
        suspicious_count = summary["suspicious_urls"]
        high_count = summary["high_risk_urls"]
        critical_count = summary["critical_risk_urls"]
        phishing_count = summary["phishing_detected"]

        # Ensure Low and Medium are preserved separately from Suspicious
        db_low = self.db.query(ScanHistory).filter(ScanHistory.risk_level == "Low").count()
        db_suspicious = self.db.query(ScanHistory).filter(ScanHistory.risk_level == "Suspicious").count()
        self.assertEqual(low_count, db_low)
        self.assertEqual(suspicious_count, db_suspicious)
        self.assertNotEqual(suspicious_count, db_low + db_suspicious, "Low was silently merged into Suspicious!")

        # Ensure High and Critical are preserved separately from Phishing
        db_high = self.db.query(ScanHistory).filter(ScanHistory.risk_level == "High").count()
        db_critical = self.db.query(ScanHistory).filter(ScanHistory.risk_level == "Critical").count()
        db_phishing = self.db.query(ScanHistory).filter(ScanHistory.risk_level == "Phishing").count()
        self.assertEqual(high_count, db_high)
        self.assertEqual(critical_count, db_critical)
        self.assertEqual(phishing_count, db_phishing)
        self.assertNotEqual(phishing_count, db_high + db_critical + db_phishing, "High/Critical was silently merged into Phishing!")

        print(f" [PASS] Verified distinct separation: Low={low_count}, Suspicious={suspicious_count}, High={high_count}, Critical={critical_count}, Phishing={phishing_count}")

    def test_04_donut_chart_uses_actual_database_counts(self):
        """Test that Donut chart contains all active database risk levels and sums to total scans."""
        resp = self.client.get("/api/v1/analytics/dashboard?time_range=all")
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        donut = data["risk_distribution"]

        total_scans = data["summary"]["total_scans"]
        donut_sum = sum(item["value"] for item in donut)
        self.assertEqual(
            donut_sum,
            total_scans,
            f"Donut chart values sum ({donut_sum}) does not equal total scans ({total_scans})!"
        )

        donut_names = set(item["name"] for item in donut)
        db_levels = set(
            r[0] for r in self.db.query(ScanHistory.risk_level)
            .group_by(ScanHistory.risk_level)
            .having(func.count(ScanHistory.id) > 0)
            .all()
        )
        self.assertEqual(donut_names, db_levels, "Donut chart does not contain all database risk levels!")
        print(f" [PASS] Donut chart accurately reflects {len(donut)} database risk levels summing to {donut_sum}")

    def test_05_daily_trends_from_actual_timestamps(self):
        """Test that scan trends reflect genuine scanned_at timestamps."""
        resp = self.client.get("/api/v1/analytics/dashboard?time_range=all")
        self.assertEqual(resp.status_code, 200)
        trends = resp.json()["daily_trends"]

        self.assertGreater(len(trends), 0)
        # Sum of trend scans equals total scans in database
        trend_total = sum(t["total_scans"] for t in trends)
        db_total = self.db.query(func.count(ScanHistory.id)).scalar()
        self.assertEqual(trend_total, db_total, f"Trends total ({trend_total}) does not equal database total ({db_total})")
        print(f" [PASS] Daily trends match {len(trends)} database dates with cumulative total {trend_total}")

    def test_06_average_latency_returns_na_without_fabrication(self):
        """Test that average latency is reported as 'N/A' when no execution-time data is recorded."""
        resp = self.client.get("/api/v1/analytics/dashboard")
        self.assertEqual(resp.status_code, 200)
        data = resp.json()

        self.assertIn(data["avg_latency"], ["N/A", None])
        self.assertIsNone(data["summary"]["avg_scan_time_ms"])
        print(f" [PASS] Latency honestly reported as '{data['avg_latency']}' (zero fabrication)")

    def test_07_dashboard_updates_after_new_scan(self):
        """Test that saving a new scan immediately increments dashboard total scans by 1."""
        initial_resp = self.client.get("/api/v1/analytics/dashboard?time_range=all")
        initial_total = initial_resp.json()["summary"]["total_scans"]

        # Insert a real scan
        test_scan = ScanHistory(
            url="http://test-real-db-update.org/login",
            domain="test-real-db-update.org",
            risk_score=75.0,
            risk_level="Phishing",
            confidence=95.0,
            ai_score=0.88,
            threat_intel_score=0.72
        )
        self.db.add(test_scan)
        self.db.commit()
        scan_id = test_scan.id

        try:
            # Query dashboard again
            updated_resp = self.client.get("/api/v1/analytics/dashboard?time_range=all")
            updated_total = updated_resp.json()["summary"]["total_scans"]

            self.assertEqual(
                updated_total,
                initial_total + 1,
                f"Dashboard total scans did not increment by 1! ({initial_total} -> {updated_total})"
            )
            print(f" [PASS] Live update verified: total scans dynamically incremented from {initial_total} to {updated_total}")
        finally:
            # Clean up test scan
            s = self.db.query(ScanHistory).filter(ScanHistory.id == scan_id).first()
            if s:
                self.db.delete(s)
                self.db.commit()


if __name__ == "__main__":
    unittest.main()
