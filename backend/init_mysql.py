"""
ALERTSHIELD - MySQL Database Initializer & Table Generator
Connects to MySQL Server, creates 'alertshielddb' if missing, and generates all 7 tables.
"""

import sys
import os
import pymysql
import urllib.parse

# Set sys.path
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.core.config import settings
from app.core.database import engine, Base
import app.models  # Load all models (users, scan_history, reports, feedback, api_cache, model_versions, admin_logs)


def init_mysql():
    user = settings.MYSQL_USER
    password = settings.MYSQL_PASSWORD
    host = settings.MYSQL_HOST
    port = int(settings.MYSQL_PORT)
    db_name = settings.MYSQL_DB

    print(f"Connecting to MySQL Server at {host}:{port} as user '{user}'...")

    try:
        # Step 1: Connect to MySQL server without selecting DB
        conn = pymysql.connect(
            host=host,
            user=user,
            password=password,
            port=port
        )
        cursor = conn.cursor()

        # Step 2: Create Database if not exists
        cursor.execute(f"CREATE DATABASE IF NOT EXISTS `{db_name}` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;")
        print(f"[+] MySQL Database `{db_name}` verified/created successfully.")
        conn.close()

        # Step 3: Run SQLAlchemy Table Generation
        print("Creating all tables in MySQL database...")
        Base.metadata.create_all(bind=engine)
        print("[+] All tables successfully created in MySQL:")
        for table in Base.metadata.tables.keys():
            print(f"  - {table}")
        print("\n[SUCCESS] MySQL Database and backend tables are fully initialized and ready!")

    except Exception as e:
        print(f"[-] MySQL Initialization Error: {e}")


if __name__ == "__main__":
    init_mysql()
