"""
ALERTSHIELD - SSL/TLS Certificate Validator
Performs live cryptographic socket handshakes.
Strict Rules:
- Valid HTTPS provides transport layer security, but does NOT guarantee a website is legitimate.
- SSL/TLS timeout must NOT be classified as an invalid certificate (marked as TIMEOUT with unverified status).
- Plain HTTP does not automatically indicate phishing.
"""

import ssl
import socket
import datetime
from typing import Dict, Any


def validate_ssl(domain: str, port: int = 443) -> Dict[str, Any]:
    """
    Validates SSL/TLS certificate, expiration, and issuer CA for target domain.
    Distinguishes CLEAN, WARNING, TIMEOUT, UNAVAILABLE, and ERROR states.
    """
    clean_domain = domain.strip().lower()
    if ":" in clean_domain:
        parts = clean_domain.split(":")
        clean_domain = parts[0]
        try:
            port = int(parts[1])
        except ValueError:
            port = 443

    # Raw IP address
    if clean_domain.replace(".", "").isdigit():
        return {
            "status": "UNAVAILABLE",
            "ssl_valid": False,
            "is_https_capable": False,
            "issuer": None,
            "ssl_age_days": None,
            "days_until_expiration": None,
            "protocol": None,
            "security_note": "Target is a raw IP address without hostname SSL certificate."
        }

    ctx = ssl.create_default_context()
    ctx.check_hostname = True
    ctx.verify_mode = ssl.CERT_REQUIRED

    try:
        with socket.create_connection((clean_domain, port), timeout=5.0) as sock:
            with ctx.wrap_socket(sock, server_hostname=clean_domain) as ssock:
                cert = ssock.getpeercert()
                protocol = ssock.version()
                cipher = ssock.cipher()

                not_before = datetime.datetime.strptime(cert['notBefore'], '%b %d %H:%M:%S %Y %Z')
                not_after = datetime.datetime.strptime(cert['notAfter'], '%b %d %H:%M:%S %Y %Z')
                now = datetime.datetime.utcnow()

                ssl_valid = not_before <= now <= not_after
                ssl_age_days = max(0, (now - not_before).days)
                days_until_exp = max(0, (not_after - now).days)
                issuer_info = dict(x[0] for x in cert.get('issuer', []))
                issuer = issuer_info.get('organizationName', issuer_info.get('commonName', 'Trusted CA'))

                if ssl_valid:
                    return {
                        "status": "CLEAN",
                        "ssl_valid": True,
                        "is_https_capable": True,
                        "issuer": issuer,
                        "ssl_age_days": ssl_age_days,
                        "days_until_expiration": days_until_exp,
                        "protocol": protocol,
                        "cipher": cipher[0] if cipher else None,
                        "security_note": "SSL/TLS active. Note: HTTPS only encrypts transport and does not guarantee website legitimacy."
                    }
                else:
                    return {
                        "status": "WARNING",
                        "ssl_valid": False,
                        "is_https_capable": True,
                        "issuer": issuer,
                        "ssl_age_days": ssl_age_days,
                        "days_until_expiration": days_until_exp,
                        "protocol": protocol,
                        "cipher": cipher[0] if cipher else None,
                        "security_note": "Certificate has expired or is not yet valid."
                    }
    except ssl.SSLCertVerificationError as e:
        return {
            "status": "WARNING",
            "ssl_valid": False,
            "is_https_capable": True,
            "issuer": "Untrusted / Self-Signed",
            "ssl_age_days": None,
            "days_until_expiration": None,
            "protocol": None,
            "security_note": f"Certificate verification failed: {e.verify_message if hasattr(e, 'verify_message') else 'Self-signed or invalid CA.'}"
        }
    except socket.timeout:
        return {
            "status": "TIMEOUT",
            "ssl_valid": None,  # Not marked as invalid - state is unverified
            "is_https_capable": None,
            "issuer": None,
            "ssl_age_days": None,
            "days_until_expiration": None,
            "protocol": None,
            "security_note": "SSL/TLS handshake connection timed out on port 443. Certificate state unverified."
        }
    except socket.gaierror:
        return {
            "status": "ERROR",
            "ssl_valid": None,
            "is_https_capable": None,
            "issuer": None,
            "ssl_age_days": None,
            "days_until_expiration": None,
            "protocol": None,
            "security_note": "Domain name resolution (DNS) failed during SSL check."
        }
    except (ConnectionRefusedError, OSError):
        return {
            "status": "UNAVAILABLE",
            "ssl_valid": False,
            "is_https_capable": False,
            "issuer": None,
            "ssl_age_days": None,
            "days_until_expiration": None,
            "protocol": None,
            "security_note": "Port 443 closed or connection refused. Website operates on unencrypted HTTP."
        }
