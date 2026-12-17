"""
ALERTSHIELD - Scan History Model
"""

from datetime import datetime
from sqlalchemy import Column, Integer, String, Float, DateTime, Text, ForeignKey, JSON
from sqlalchemy.orm import relationship
from app.core.database import Base


class ScanHistory(Base):
    __tablename__ = "scan_history"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)  # Nullable for anonymous/extension scans
    url = Column(Text, nullable=False)
    domain = Column(String(255), index=True, nullable=False)
    risk_score = Column(Float, nullable=False)  # 0 to 100
    risk_level = Column(String(50), nullable=False)  # Safe, Low, Medium, High, Critical
    confidence = Column(Float, nullable=False)  # Percentage 0 to 100
    ai_score = Column(Float, nullable=False)  # 0.0 to 1.0
    threat_intel_score = Column(Float, nullable=False)  # 0.0 to 1.0
    shap_explanations = Column(JSON, nullable=True)  # List of top feature reasons
    threat_details = Column(JSON, nullable=True)  # VirusTotal, WHOIS, SSL details
    scanned_at = Column(DateTime, default=datetime.utcnow, index=True)

    user = relationship("User", back_populates="scans")
    feedback = relationship("Feedback", back_populates="scan", uselist=False)
