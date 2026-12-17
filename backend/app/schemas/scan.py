"""
ALERTSHIELD - Scan & Prediction Schemas
"""

from datetime import datetime
from typing import List, Dict, Any, Optional
from pydantic import BaseModel


class URLScanRequest(BaseModel):
    url: str


class SHAPExplanation(BaseModel):
    feature: str
    shap_value: float
    feature_value: float


class ThreatIntelBreakdown(BaseModel):
    virustotal_positives: int
    virustotal_total: int
    google_safebrowsing: str
    whois_domain_age_days: int
    ssl_valid: bool
    ssl_issuer: Optional[str]
    phishtank_match: bool
    openphish_match: bool


class URLScanResponse(BaseModel):
    id: Optional[int] = None
    url: str
    domain: str
    risk_score: float  # 0 - 100
    risk_level: str  # Safe, Suspicious, Phishing, Inconclusive
    is_inconclusive: Optional[bool] = False
    confidence: float
    ai_score: float
    threat_intel_score: float
    reasons: List[str]
    positive_factors: Optional[List[str]] = []
    recommendations: Optional[str] = None
    shap_contributions: List[Dict[str, Any]] = []
    global_feature_importance: Optional[List[Dict[str, Any]]] = []
    threat_details: Dict[str, Any] = {}
    layers: Optional[Dict[str, Any]] = {}
    scanned_at: datetime

    class Config:
        from_attributes = True
