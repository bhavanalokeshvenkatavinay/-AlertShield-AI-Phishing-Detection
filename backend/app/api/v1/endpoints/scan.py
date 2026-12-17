"""
ALERTSHIELD - URL Scan API Router
"""

from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user_optional
from app.models.user import User
from app.models.scan_history import ScanHistory
from app.schemas.scan import URLScanRequest, URLScanResponse
from app.services.decision_engine import DecisionEngine

router = APIRouter(prefix="/scan", tags=["URL Scan & Prediction"])
engine = DecisionEngine()


@router.post("/", response_model=URLScanResponse)
def scan_url(
    req: URLScanRequest,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user_optional)
):
    """
    Performs real-time AI & Threat Intelligence analysis on a URL.
    Saves scan history to database.
    """
    if not req.url or len(req.url.strip()) < 3:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A valid non-empty URL must be provided."
        )

    # Perform full hybrid analysis
    res = engine.analyze_url(req.url, db=db)

    user_id = current_user.id if current_user else None

    # Persist Scan to History
    scan_entry = ScanHistory(
        user_id=user_id,
        url=res["url"],
        domain=res["domain"],
        risk_score=res["risk_score"],
        risk_level=res["risk_level"],
        confidence=res["confidence"],
        ai_score=res["ai_score"],
        threat_intel_score=res["threat_intel_score"],
        shap_explanations=res["reasons"],
        threat_details=res["threat_details"]
    )
    db.add(scan_entry)
    db.commit()
    db.refresh(scan_entry)

    res["id"] = scan_entry.id
    res["scanned_at"] = scan_entry.scanned_at
    return res


@router.get("/{scan_id}", response_model=URLScanResponse)
def get_scan_details(scan_id: int, db: Session = Depends(get_db)):
    """Retrieves previous scan results by ID."""
    scan = db.query(ScanHistory).filter(ScanHistory.id == scan_id).first()
    if not scan:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Scan record not found."
        )

    threat_details = scan.threat_details or {}
    layers = threat_details.get("layers", {}) if isinstance(threat_details, dict) else {}

    return {
        "id": scan.id,
        "url": scan.url,
        "domain": scan.domain,
        "risk_score": scan.risk_score,
        "risk_level": scan.risk_level,
        "confidence": scan.confidence,
        "ai_score": scan.ai_score,
        "threat_intel_score": scan.threat_intel_score,
        "reasons": scan.shap_explanations or [],
        "positive_factors": [],
        "recommendations": "Review findings and practice standard browsing vigilance.",
        "shap_contributions": [],
        "threat_details": threat_details,
        "layers": layers,
        "scanned_at": scan.scanned_at
    }
