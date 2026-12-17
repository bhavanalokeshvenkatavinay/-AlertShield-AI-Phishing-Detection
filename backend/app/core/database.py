"""
ALERTSHIELD - Database Engine & Session Manager
Automatically connects to MySQL 8, creates DB if missing, and initializes all tables.
"""

import os
import pymysql
import urllib.parse
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base
from app.core.config import settings

# Ensure MySQL Database exists before creating SQLAlchemy engine
def ensure_mysql_database_exists():
    if "sqlite" in settings.DATABASE_URL:
        return
    try:
        conn = pymysql.connect(
            host=settings.MYSQL_HOST,
            user=settings.MYSQL_USER,
            password=settings.MYSQL_PASSWORD,
            port=int(settings.MYSQL_PORT)
        )
        cursor = conn.cursor()
        cursor.execute(f"CREATE DATABASE IF NOT EXISTS `{settings.MYSQL_DB}` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;")
        conn.close()
    except Exception as e:
        print(f"[DATABASE WARNING] Could not auto-create MySQL database `{settings.MYSQL_DB}`: {e}")

# Pre-check DB creation
ensure_mysql_database_exists()

# Engine configuration
connect_args = {"check_same_thread": False} if "sqlite" in settings.DATABASE_URL else {}

engine = create_engine(
    settings.DATABASE_URL,
    connect_args=connect_args,
    pool_pre_ping=True,
    pool_recycle=3600,
    pool_size=10,
    max_overflow=20
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


def get_db():
    """Dependency for providing a database session per request."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_db():
    """Initializes all database tables defined in SQLAlchemy models."""
    import app.models  # Import all models to register with Base
    Base.metadata.create_all(bind=engine)
