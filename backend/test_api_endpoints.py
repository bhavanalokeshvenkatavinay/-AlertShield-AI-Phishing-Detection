"""
ALERTSHIELD - FastAPI Endpoints & MySQL TestClient Verification
"""

import sys
import os

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))
sys.path.append(os.path.abspath(os.path.dirname(__file__)))

from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_api():
    print("Testing Root Health Check Endpoint...")
    res = client.get("/")
    assert res.status_code == 200, f"Root failed: {res.text}"
    print(f"[+] Root Health Check: {res.json()}")

    print("Testing Login Endpoint with MySQL user...")
    login_res = client.post("/api/v1/auth/login", json={
        "email": "admin@alertshield.ai",
        "password": "Admin123!"
    })
    assert login_res.status_code == 200, f"Login failed: {login_res.text}"
    token_data = login_res.json()
    token = token_data["access_token"]
    print(f"[+] Login successful, received JWT token for user: {token_data['email']}")

    headers = {"Authorization": f"Bearer {token}"}

    print("Testing /auth/me Profile endpoint...")
    me_res = client.get("/api/v1/auth/me", headers=headers)
    assert me_res.status_code == 200, f"Me failed: {me_res.text}"
    print(f"[+] User profile from MySQL: {me_res.json()['email']} (Role: {me_res.json()['role']})")

    print("Testing /scan/ Endpoint...")
    scan_res = client.post("/api/v1/scan/", json={"url": "https://github.com"}, headers=headers)
    assert scan_res.status_code == 200, f"Scan failed: {scan_res.text}"
    scan_json = scan_res.json()
    print(f"[+] Scanned URL: {scan_json['url']} -> Risk: {scan_json['risk_level']} ({scan_json['risk_score']}/100)")

    print("Testing /history/ Endpoint...")
    hist_res = client.get("/api/v1/history/", headers=headers)
    assert hist_res.status_code == 200, f"History failed: {hist_res.text}"
    print(f"[+] Retrieved {len(hist_res.json())} scan history items from MySQL")

    print("Testing /analytics/dashboard Endpoint...")
    dash_res = client.get("/api/v1/analytics/dashboard", headers=headers)
    assert dash_res.status_code == 200, f"Analytics failed: {dash_res.text}"
    dash_json = dash_res.json()
    print(f"[+] Analytics Summary: {dash_json['summary']}")

    print("\n[ALL TESTS PASSED] Backend API and MySQL Database are working seamlessly!")


if __name__ == "__main__":
    test_api()
