"""
ALERTSHIELD - Report Model
"""

from datetime import datetime
from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from app.core.database import Base


class Report(Base):
    __tablename__ = "reports"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    url = Column(Text, nullable=False)
    category = Column(String(100), default="phishing")  # phishing, malware, scam, impersonation
    description = Column(Text, nullable=True)
    status = Column(String(50), default="pending")  # pending, verified, rejected
    reported_at = Column(DateTime, default=datetime.utcnow, index=True)

    user = relationship("User", back_populates="reports")
