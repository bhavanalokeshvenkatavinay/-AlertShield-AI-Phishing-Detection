"""
ALERTSHIELD - Multi-Source Domain Age & Registration Checker
Uses RDAP (Registration Data Access Protocol) with WHOIS fallback.
Strict Rules:
- Missing WHOIS/RDAP data is marked as UNAVAILABLE or TIMEOUT, NOT interpreted as an old or new domain.
- Domain age is None when unavailable, preventing artificial safety bonus or false newly-registered penalty.
"""

import datetime
from typing import Dict, Any, Optional
import requests


def check_whois(domain: str) -> Dict[str, Any]:
    """
    Performs RDAP and WHOIS domain queries to get verified domain creation age,
    registrar, and expiration details.
    Distinguishes CLEAN, WARNING, TIMEOUT, UNAVAILABLE, and ERROR states.
    """
    clean_domain = domain.strip().lower()
    if ":" in clean_domain:
        clean_domain = clean_domain.split(":")[0]

    # IP addresses have no domain WHOIS
    if clean_domain.replace(".", "").isdigit():
        return {
            "status": "UNAVAILABLE",
            "is_available": False,
            "domain_age_days": None,
            "registrar": "Raw IP Address (No Domain Registration)",
            "expiration_days": None,
            "creation_date": None,
            "message": "Target is a raw IP address (no domain registration)."
        }

    now = datetime.datetime.utcnow()
    timed_out = False

    # Step 1: RDAP Query (ICANN / IANA Standard REST Protocol)
    try:
        rdap_url = f"https://rdap.org/domain/{clean_domain}"
        resp = requests.get(rdap_url, timeout=3.5, headers={"Accept": "application/json"})
        if resp.status_code == 200:
            data = resp.json()
            events = data.get("events", [])
            reg_date_str = None
            exp_date_str = None

            for ev in events:
                action = ev.get("eventAction", "").lower()
                if action in ["registration", "created", "registered"]:
                    reg_date_str = ev.get("eventDate")
                elif action in ["expiration", "expires"]:
                    exp_date_str = ev.get("eventDate")

            age_days = None
            if reg_date_str:
                try:
                    clean_date = reg_date_str.replace("Z", "+00:00")
                    reg_dt = datetime.datetime.fromisoformat(clean_date).replace(tzinfo=None)
                    age_days = max(0, (now - reg_dt).days)
                except Exception:
                    pass

            exp_days = None
            if exp_date_str:
                try:
                    clean_exp = exp_date_str.replace("Z", "+00:00")
                    exp_dt = datetime.datetime.fromisoformat(clean_exp).replace(tzinfo=None)
                    exp_days = max(0, (exp_dt - now).days)
                except Exception:
                    pass

            # Extract registrar entity
            registrar = "Unknown"
            entities = data.get("entities", [])
            for ent in entities:
                if "registrar" in ent.get("roles", []):
                    vcard = ent.get("vcardArray", [])
                    if len(vcard) > 1:
                        for item in vcard[1]:
                            if len(item) > 3 and item[0] == "fn":
                                registrar = item[3]
                                break

            if age_days is not None:
                if age_days < 30:
                    status = "WARNING"
                    msg = f"Newly registered domain ({age_days} days old). 90%+ of phishing attacks use newly registered domains."
                elif age_days < 90:
                    status = "WARNING"
                    msg = f"Relatively new domain ({age_days} days old, registered by {registrar})."
                else:
                    status = "CLEAN"
                    msg = f"Established mature domain ({age_days} days old, registered by {registrar})."

                return {
                    "status": status,
                    "is_available": True,
                    "domain_age_days": age_days,
                    "registrar": registrar,
                    "expiration_days": exp_days,
                    "creation_date": reg_date_str,
                    "message": msg
                }
    except requests.exceptions.Timeout:
        timed_out = True
    except Exception:
        pass

    # Step 2: WHOIS Protocol Fallback
    try:
        import whois
        w = whois.whois(clean_domain)
        creation_date = w.creation_date
        expiration_date = w.expiration_date

        if isinstance(creation_date, list):
            creation_date = creation_date[0]
        if isinstance(expiration_date, list):
            expiration_date = expiration_date[0]

        if creation_date:
            age_days = max(0, (now - creation_date).days)
            exp_days = max(0, (expiration_date - now).days) if expiration_date else 365
            registrar = str(w.registrar) if w.registrar else "Unknown"

            if age_days < 30:
                status = "WARNING"
                msg = f"Newly registered domain ({age_days} days old via WHOIS)."
            elif age_days < 90:
                status = "WARNING"
                msg = f"Relatively new domain ({age_days} days old via WHOIS)."
            else:
                status = "CLEAN"
                msg = f"Established domain ({age_days} days old, registrar: {registrar})."

            return {
                "status": status,
                "is_available": True,
                "domain_age_days": age_days,
                "registrar": registrar,
                "expiration_days": exp_days,
                "creation_date": str(creation_date),
                "message": msg
            }
    except Exception:
        pass

    # Step 3: Handle Timeout vs Private/Redacted
    if timed_out:
        return {
            "status": "TIMEOUT",
            "is_available": False,
            "domain_age_days": None,
            "registrar": "Query Timed Out",
            "expiration_days": None,
            "creation_date": None,
            "message": "Domain registration query (RDAP/WHOIS) timed out. Age unverified."
        }

    return {
        "status": "UNAVAILABLE",
        "is_available": False,
        "domain_age_days": None,
        "registrar": "Privacy Protected / RDAP Unavailable",
        "expiration_days": None,
        "creation_date": None,
        "message": "Domain registration records are private, redacted, or unavailable on public RDAP. Age unverified."
    }
