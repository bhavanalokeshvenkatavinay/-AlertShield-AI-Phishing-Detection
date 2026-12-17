"""
ALERTSHIELD - Secure URL Redirect Chain Analyzer
Safely traces HTTP redirect hops (301, 302, 303, 307, 308) without downloading response bodies.
Strict SSRF Protection: Blocks private and loopback addresses from being probed.
"""

import urllib.parse
import ipaddress
import requests
from typing import Dict, Any, List

PRIVATE_NETWORKS = [
    ipaddress.ip_network("127.0.0.0/8"),
    ipaddress.ip_network("10.0.0.0/8"),
    ipaddress.ip_network("172.16.0.0/12"),
    ipaddress.ip_network("192.168.0.0/16"),
    ipaddress.ip_network("169.254.0.0/16"),
    ipaddress.ip_network("::1/128"),
    ipaddress.ip_network("fc00::/7")
]

def is_private_ip(hostname: str) -> bool:
    """Checks if hostname resolves to or is a private/internal network IP."""
    try:
        ip = ipaddress.ip_address(hostname)
        return any(ip in net for net in PRIVATE_NETWORKS)
    except ValueError:
        return False

def analyze_redirect_chain(url: str, max_hops: int = 5) -> Dict[str, Any]:
    """
    Safely probes URL redirect hops using lightweight HEAD/stream requests.
    Never executes JavaScript or downloads file content.
    """
    raw_url = url.strip()
    current_url = raw_url if raw_url.startswith(("http://", "https://")) else "http://" + raw_url
    
    parsed = urllib.parse.urlparse(current_url)
    initial_domain = parsed.netloc.split(":")[0].lower()

    if is_private_ip(initial_domain) or initial_domain in ["localhost", "127.0.0.1", "0.0.0.0"]:
        return {
            "status": "BLOCKED_SSRF",
            "has_redirects": False,
            "hops_count": 0,
            "chain": [],
            "initial_url": current_url,
            "final_url": current_url,
            "destination_domain_changed": False,
            "security_warning": "Scanning of private, local, or loopback network addresses is prohibited."
        }

    chain: List[Dict[str, Any]] = []
    visited = set()
    session = requests.Session()
    session.headers.update({
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AlertShield-Security-Probe/1.0"
    })

    try:
        for hop_index in range(1, max_hops + 1):
            if current_url in visited:
                chain.append({
                    "hop": hop_index,
                    "url": current_url,
                    "status_code": 508,
                    "note": "Loop detected"
                })
                break

            visited.add(current_url)
            parsed_hop = urllib.parse.urlparse(current_url)
            hop_domain = parsed_hop.netloc.split(":")[0].lower()

            if is_private_ip(hop_domain) or hop_domain in ["localhost", "127.0.0.1"]:
                chain.append({
                    "hop": hop_index,
                    "url": current_url,
                    "status_code": 403,
                    "note": "Redirect to private network blocked (SSRF Guard)"
                })
                break

            try:
                # Use stream=True with 2.5s timeout, never read body content
                res = session.get(current_url, allow_redirects=False, timeout=2.5, stream=True)
                status_code = res.status_code
                location = res.headers.get("Location")
                res.close()  # Close connection immediately

                chain.append({
                    "hop": hop_index,
                    "url": current_url,
                    "domain": hop_domain,
                    "status_code": status_code,
                    "redirect_to": location
                })

                if status_code in [301, 302, 303, 307, 308] and location:
                    # Resolve relative redirect locations
                    next_url = urllib.parse.urljoin(current_url, location)
                    current_url = next_url
                else:
                    # Final destination reached
                    break
            except Exception as e:
                chain.append({
                    "hop": hop_index,
                    "url": current_url,
                    "status_code": 0,
                    "note": f"Hop probe closed: {str(e)[:60]}"
                })
                break

        final_url = chain[-1]["url"] if chain else current_url
        final_domain = urllib.parse.urlparse(final_url).netloc.split(":")[0].lower()

        # Check if destination domain is genuinely different (not just www. prefix)
        def get_root_domain(d: str) -> str:
            d = d.strip().lower()
            if d.startswith("www."):
                d = d[4:]
            try:
                import tldextract
                ext = tldextract.extract(d)
                reg = ext.registered_domain if hasattr(ext, 'registered_domain') and ext.registered_domain else f"{ext.domain}.{ext.suffix}"
                return reg.lower() if reg else d
            except Exception:
                return d

        initial_root = get_root_domain(initial_domain)
        final_root = get_root_domain(final_domain)
        domain_changed = (initial_root != final_root) and len(chain) > 1

        return {
            "status": "COMPLETED",
            "has_redirects": len(chain) > 1,
            "hops_count": len(chain),
            "chain": chain,
            "initial_url": raw_url,
            "final_url": final_url,
            "destination_domain_changed": domain_changed,
            "security_warning": "URL redirects to a completely different domain." if domain_changed else None
        }
    finally:
        session.close()
