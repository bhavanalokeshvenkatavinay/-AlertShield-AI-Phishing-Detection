"""
ALERTSHIELD - Admin Activity Audit Logger Service
Records administrative events into MySQL table admin_logs using SQLAlchemy transactions with error handling.
"""

from typing import Optional, Any
from datetime import datetime
from sqlalchemy.orm import Session
from app.models.others import AdminLog


def log_admin_activity(
    db: Session,
    admin_id: int,
    action: str,
    target: Optional[str] = None,
    details: Optional[str] = None
) -> Optional[AdminLog]:
    """
    Safely records an administrative event into the MySQL admin_logs table.
    Uses dedicated transaction handling and rollback on failure to guarantee
    that audit logging errors do not interrupt core business execution.
    """
    try:
        log_entry = AdminLog(
            admin_id=admin_id,
            action=action.strip()[:100],
            target=target.strip()[:255] if target else None,
            details=details.strip() if details else None,
            timestamp=datetime.utcnow()
        )
        db.add(log_entry)
        db.commit()
        db.refresh(log_entry)
        return log_entry
    except Exception as e:
        db.rollback()
        print(f"[AUDIT LOGGING ERROR] Failed to record admin activity ({action}): {e}")
        return None
