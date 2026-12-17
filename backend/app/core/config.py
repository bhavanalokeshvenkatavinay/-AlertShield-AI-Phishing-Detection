"""
ALERTSHIELD - Backend Core Configuration
Uses Pydantic v2 Settings for Environment Variables with MySQL 8 Support.
"""

import os
import urllib.parse
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    PROJECT_NAME: str = "ALERTSHIELD"
    VERSION: str = "1.0.0"
    API_V1_STR: str = "/api/v1"
    
    SECRET_KEY: str = "alertshield_super_secret_jwt_key_2026_ieee_production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7  # 7 Days

    # Database Configuration (MySQL 8)
    MYSQL_USER: str = "root"
    MYSQL_PASSWORD: str = "Lokesh08052005@"
    MYSQL_HOST: str = "localhost"
    MYSQL_PORT: str = "3306"
    MYSQL_DB: str = "alertshielddb"

    @property
    def DATABASE_URL(self) -> str:
        """Dynamically builds MySQL connection string with URL-encoded password."""
        encoded_pass = urllib.parse.quote_plus(self.MYSQL_PASSWORD)
        mysql_url = f"mysql+pymysql://{self.MYSQL_USER}:{encoded_pass}@{self.MYSQL_HOST}:{self.MYSQL_PORT}/{self.MYSQL_DB}"
        return os.getenv("DATABASE_URL", mysql_url)

    # CORS Origins
    CORS_ORIGINS: List[str] = [
        "http://localhost:5173",
        "http://localhost:5174",
        "http://localhost:3000",
        "http://127.0.0.1:5173",
        "http://127.0.0.1:5174",
        "http://127.0.0.1:3000",
        "chrome-extension://*"
    ]

    # Threat Intelligence API Keys (Optional defaults)
    VIRUSTOTAL_API_KEY: str = ""
    GOOGLE_SAFEBROWSING_API_KEY: str = ""

    model_config = SettingsConfigDict(
        env_file=os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), ".env"),
        env_file_encoding="utf-8",
        extra="ignore"
    )


settings = Settings()
