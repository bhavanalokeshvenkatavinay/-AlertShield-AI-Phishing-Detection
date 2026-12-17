// ALERTSHIELD Manifest V3 Background Service Worker
// Provides Real-time Automated Phishing Interception & Warning Overlays

const BACKEND_API_URL = "http://localhost:8000/api/v1/scan/";

// --------------------------------------------------
// Listen for completed page navigation to scan automatically
// --------------------------------------------------
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (
    changeInfo.status === "complete" &&
    tab.url &&
    (tab.url.startsWith("http://") || tab.url.startsWith("https://"))
  ) {
    // Avoid re-alerting on localhost AlertShield dashboard or API
    if (tab.url.includes("localhost:5173") || tab.url.includes("localhost:8000")) {
      return;
    }

    scanTabUrlAutomatically(tab.url, tabId);
  }
});


// --------------------------------------------------
// Safely update Chrome extension badge
// --------------------------------------------------
async function updateBadge(tabId, riskScore, riskLevel) {
  try {
    await chrome.tabs.get(tabId);

    const score = Math.round(Number(riskScore) || 0);
    const levelStr = String(riskLevel || "").toLowerCase();

    let badgeColor = "#10B981"; // Green - Safe

    if (
      levelStr === "phishing" ||
      levelStr === "critical" ||
      levelStr === "high" ||
      score >= 70
    ) {
      badgeColor = "#EF4444"; // Red - Phishing
    } else if (
      levelStr === "suspicious" ||
      levelStr === "medium" ||
      (score >= 35 && score < 70)
    ) {
      badgeColor = "#F59E0B"; // Orange - Suspicious
    } else if (levelStr === "inconclusive") {
      badgeColor = "#8B5CF6"; // Purple - Inconclusive
    } else if (levelStr === "low") {
      badgeColor = "#3B82F6"; // Blue - Low risk
    } else {
      badgeColor = "#10B981"; // Green - Safe
    }

    await chrome.action.setBadgeText({
      text: String(score),
      tabId: tabId
    });

    await chrome.action.setBadgeBackgroundColor({
      color: badgeColor,
      tabId: tabId
    });
  } catch (error) {
    // Tab may have closed
    console.log("[ALERTSHIELD] Badge update ignored (tab closed):", tabId);
  }
}


// --------------------------------------------------
// Scan URL automatically using AlertShield backend
// --------------------------------------------------
async function scanTabUrlAutomatically(url, tabId) {
  try {
    console.log("[ALERTSHIELD Auto-Guard] Scanning target:", url);

    const response = await fetch(BACKEND_API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: url })
    });

    if (!response.ok) {
      throw new Error(`Backend returned HTTP ${response.status}`);
    }

    const data = await response.json();
    console.log("[ALERTSHIELD Auto-Guard] Scan result received:", data);

    // Cache scan result
    await chrome.storage.local.set({ [url]: data });

    // Update extension badge
    await updateBadge(tabId, data.risk_score, data.risk_level);

    const riskScore = Math.round(Number(data.risk_score) || 0);
    const levelStr = String(data.risk_level || "").toLowerCase();
    const isPhishing = levelStr === "phishing" || levelStr === "critical" || levelStr === "high" || riskScore >= 70;
    const isSuspicious = !isPhishing && (levelStr === "suspicious" || levelStr === "medium" || (riskScore >= 35 && riskScore < 70));

    // AUTOMATIC WARNING INTERCEPT: If site is dangerous phishing, inject warning modal immediately!
    if (isPhishing) {
      // 1. Desktop Notification
      try {
        chrome.notifications.create(`alertshield-threat-${tabId}-${Date.now()}`, {
          type: "basic",
          iconUrl: "icons/icon128.png",
          title: "🚨 ALERTSHIELD: Phishing Threat Intercepted!",
          message: `Warning: ${data.domain || url} is classified as high-risk phishing (${riskScore}/100). Do not enter passwords!`,
          priority: 2,
          requireInteraction: true
        });
      } catch (notifErr) {
        console.log("[ALERTSHIELD] Notification error:", notifErr);
      }

      // 2. Inject Full-Screen Intercept Modal onto the webpage
      chrome.scripting.executeScript({
        target: { tabId: tabId },
        func: injectPhishingWarningOverlay,
        args: [data, url]
      }).catch(err => console.log("[ALERTSHIELD] Modal injection ignored:", err.message));

    } else if (isSuspicious) {
      // Inject non-intrusive sticky top warning banner
      chrome.scripting.executeScript({
        target: { tabId: tabId },
        func: injectSuspiciousBanner,
        args: [data, url]
      }).catch(err => console.log("[ALERTSHIELD] Banner injection ignored:", err.message));
    }

  } catch (error) {
    console.error("[ALERTSHIELD Auto-Guard] Scan error:", error);
  }
}


// --------------------------------------------------
// Injected Functions (Run in web page context)
// --------------------------------------------------

function injectPhishingWarningOverlay(data, url) {
  // Prevent duplicate modals
  if (document.getElementById("alertshield-phish-overlay")) return;

  const overlay = document.createElement("div");
  overlay.id = "alertshield-phish-overlay";
  overlay.style.cssText = `
    position: fixed !important;
    top: 0 !important;
    left: 0 !important;
    width: 100vw !important;
    height: 100vh !important;
    background: rgba(7, 11, 20, 0.96) !important;
    backdrop-filter: blur(14px) !important;
    z-index: 2147483647 !important;
    display: flex !important;
    align-items: center !important;
    justify-content: center !important;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif !important;
    color: #F8FAFC !important;
    padding: 20px !important;
    box-sizing: border-box !important;
  `;

  const riskScore = Math.round(data.risk_score || 0);
  const reasonsList = (data.reasons || [])
    .slice(0, 3)
    .map(r => `<li style="margin-bottom: 6px; color: #E2E8F0; font-size: 13px; line-height: 1.4;">${r}</li>`)
    .join("");

  overlay.innerHTML = `
    <div style="
      max-width: 580px;
      width: 100%;
      background: #0B1021;
      border: 2px solid rgba(239, 68, 68, 0.8);
      box-shadow: 0 25px 60px rgba(239, 68, 68, 0.3), 0 0 40px rgba(239, 68, 68, 0.15);
      border-radius: 24px;
      padding: 36px 32px;
      text-align: center;
      box-sizing: border-box;
    ">
      <div style="
        width: 76px;
        height: 76px;
        background: rgba(239, 68, 68, 0.15);
        border: 2px solid rgba(239, 68, 68, 0.5);
        border-radius: 22px;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 38px;
        margin: 0 auto 16px auto;
        box-shadow: 0 0 24px rgba(239, 68, 68, 0.4);
      ">🚨</div>

      <div style="
        display: inline-block;
        background: rgba(239, 68, 68, 0.2);
        color: #F87171;
        border: 1px solid rgba(239, 68, 68, 0.4);
        padding: 4px 14px;
        border-radius: 9999px;
        font-size: 11px;
        font-weight: 800;
        letter-spacing: 1px;
        text-transform: uppercase;
        margin-bottom: 12px;
      ">CRITICAL PHISHING THREAT DETECTED</div>

      <h1 style="font-size: 24px; font-weight: 900; color: #FFFFFF; margin: 0 0 8px 0; line-height: 1.3;">
        Deceptive Website Intercepted
      </h1>

      <p style="font-size: 14px; color: #94A3B8; margin: 0 0 20px 0; line-height: 1.5;">
        ALERTSHIELD real-time intelligence detected high phishing risk on this page. Entering credentials, bank details, or passwords here could lead to fraud.
      </p>

      <div style="
        background: #070B14;
        border: 1px solid #1E293B;
        border-radius: 16px;
        padding: 16px 20px;
        margin-bottom: 22px;
        text-align: left;
      ">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; border-bottom: 1px solid #1E293B; padding-bottom: 10px;">
          <span style="font-size: 12px; color: #64748B; font-weight: 600;">CALCULATED RISK SCORE</span>
          <span style="font-size: 16px; color: #EF4444; font-weight: 900;">${riskScore} / 100</span>
        </div>
        <div style="font-size: 11px; color: #94A3B8; font-weight: 700; margin-bottom: 6px; text-transform: uppercase;">Detection Signals:</div>
        <ul style="margin: 0; padding-left: 20px;">
          ${reasonsList || '<li style="color: #E2E8F0; font-size: 13px;">High probability AI classification & anomaly heuristics.</li>'}
        </ul>
      </div>

      <div style="display: flex; flex-direction: column; gap: 10px;">
        <button id="alertshield-btn-safety" style="
          width: 100%;
          padding: 14px;
          background: linear-gradient(135deg, #EF4444 0%, #DC2626 100%);
          color: #FFFFFF;
          border: none;
          border-radius: 14px;
          font-weight: 800;
          font-size: 14px;
          cursor: pointer;
          box-shadow: 0 4px 18px rgba(239, 68, 68, 0.4);
        ">🛡️ Back to Safety (Recommended)</button>

        <button id="alertshield-btn-report" style="
          width: 100%;
          padding: 12px;
          background: #1E293B;
          color: #E2E8F0;
          border: 1px solid #334155;
          border-radius: 14px;
          font-weight: 700;
          font-size: 13px;
          cursor: pointer;
        ">📊 View Full Forensic Diagnostics</button>

        <button id="alertshield-btn-proceed" style="
          background: transparent;
          border: none;
          color: #64748B;
          font-size: 11px;
          cursor: pointer;
          text-decoration: underline;
          margin-top: 6px;
        ">I understand the risks, proceed to site anyway</button>
      </div>
    </div>
  `;

  document.body.appendChild(overlay);

  document.getElementById("alertshield-btn-safety")?.addEventListener("click", () => {
    if (window.history.length > 1) {
      window.history.back();
    } else {
      window.location.href = "https://google.com";
    }
  });

  document.getElementById("alertshield-btn-report")?.addEventListener("click", () => {
    window.open(`http://localhost:5173/scan?url=${encodeURIComponent(url)}`, "_blank");
  });

  document.getElementById("alertshield-btn-proceed")?.addEventListener("click", () => {
    overlay.remove();
  });
}


function injectSuspiciousBanner(data, url) {
  if (document.getElementById("alertshield-suspicious-banner")) return;

  const banner = document.createElement("div");
  banner.id = "alertshield-suspicious-banner";
  banner.style.cssText = `
    position: fixed !important;
    top: 0 !important;
    left: 0 !important;
    width: 100% !important;
    background: #0B1021 !important;
    border-bottom: 2px solid #F59E0B !important;
    box-shadow: 0 4px 20px rgba(0, 0, 0, 0.6) !important;
    z-index: 2147483647 !important;
    padding: 12px 20px !important;
    display: flex !important;
    align-items: center !important;
    justify-content: space-between !important;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important;
    color: #F8FAFC !important;
    box-sizing: border-box !important;
  `;

  const riskScore = Math.round(data.risk_score || 0);

  banner.innerHTML = `
    <div style="display: flex; align-items: center; gap: 12px;">
      <span style="font-size: 20px;">⚠️</span>
      <div>
        <strong style="color: #F59E0B; font-size: 13px;">ALERTSHIELD Warning:</strong>
        <span style="font-size: 12px; color: #CBD5E1; margin-left: 6px;">
          This website has suspicious properties (Risk Score: <strong>${riskScore}/100</strong>). Exercise caution with confidential credentials.
        </span>
      </div>
    </div>
    <div style="display: flex; align-items: center; gap: 10px;">
      <button id="alertshield-banner-report" style="
        background: #1E293B;
        border: 1px solid #475569;
        color: #F8FAFC;
        padding: 6px 14px;
        border-radius: 8px;
        font-size: 11px;
        font-weight: 700;
        cursor: pointer;
      ">View Analysis</button>
      <button id="alertshield-banner-close" style="
        background: transparent;
        border: none;
        color: #94A3B8;
        font-size: 16px;
        cursor: pointer;
        padding: 0 6px;
      ">✕</button>
    </div>
  `;

  document.body.prepend(banner);

  document.getElementById("alertshield-banner-report")?.addEventListener("click", () => {
    window.open(`http://localhost:5173/scan?url=${encodeURIComponent(url)}`, "_blank");
  });

  document.getElementById("alertshield-banner-close")?.addEventListener("click", () => {
    banner.remove();
  });
}
