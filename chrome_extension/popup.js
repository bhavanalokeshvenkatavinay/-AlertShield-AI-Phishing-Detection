// ALERTSHIELD Extension Popup Controller

const BACKEND_API_URL = "http://localhost:8000/api/v1/scan/";

document.addEventListener("DOMContentLoaded", async () => {
  const closeBtn = document.getElementById("btnClose");
  if (closeBtn) {
    closeBtn.addEventListener("click", () => window.close());
  }

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab || !tab.url) return;

  const currentUrl = tab.url;

  try {
    const res = await fetch(BACKEND_API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: currentUrl })
    });

    if (res.ok) {
      const data = await res.json();
      renderScanResult(data, currentUrl);
    } else {
      document.getElementById("loading").innerHTML = "<p style='color:#EF4444'>Backend connection error.</p>";
    }
  } catch (err) {
    document.getElementById("loading").innerHTML = "<p style='color:#EF4444'>Cannot reach FastAPI server (localhost:8000).</p>";
  }
});

function renderScanResult(data, currentUrl) {
  document.getElementById("loading").classList.add("hidden");
  document.getElementById("resultContainer").classList.remove("hidden");

  const statusCard = document.getElementById("statusCard");
  const statusIcon = document.getElementById("statusIcon");
  const statusTitle = document.getElementById("statusTitle");
  const statusDesc = document.getElementById("statusDesc");
  const scoreVal = document.getElementById("riskScoreVal");
  const httpsVal = document.getElementById("httpsVal");
  const threatVal = document.getElementById("threatVal");
  const btnViewReport = document.getElementById("btnViewReport");

  const riskScore = Math.round(Number(data.risk_score) || 0);
  const levelStr = String(data.risk_level || "").toLowerCase();

  // Consistent classification matching AlertShield backend decision engine
  const isPhish = levelStr === "phishing" || levelStr === "critical" || levelStr === "high" || riskScore >= 70;
  const isSuspicious = !isPhish && (levelStr === "suspicious" || levelStr === "medium" || (riskScore >= 35 && riskScore < 70));
  const isInconclusive = !isPhish && !isSuspicious && (levelStr === "inconclusive" || Boolean(data.is_inconclusive));

  // Status Card & Shield Icon Styling
  if (isPhish) {
    statusCard.className = "status-card phishing";
    statusTitle.textContent = "Phishing Detected";
    statusDesc.textContent = "This website is classified as a dangerous phishing threat.";
    if (statusIcon) statusIcon.textContent = "🚨";
    scoreVal.className = "value danger-val";
  } else if (isSuspicious) {
    statusCard.className = "status-card suspicious";
    statusTitle.textContent = "Suspicious Website";
    statusDesc.textContent = "Unusual domain properties or anomalies detected.";
    if (statusIcon) statusIcon.textContent = "⚠️";
    scoreVal.className = "value warn-val";
  } else if (isInconclusive) {
    statusCard.className = "status-card inconclusive";
    statusTitle.textContent = "Inconclusive Assessment";
    statusDesc.textContent = "Threat telemetry incomplete. Exercise caution.";
    if (statusIcon) statusIcon.textContent = "❓";
    scoreVal.className = "value inconclusive-val";
  } else {
    statusCard.className = "status-card safe";
    statusTitle.textContent = "Safe Website";
    statusDesc.textContent = "This website looks safe to use.";
    if (statusIcon) statusIcon.textContent = "🛡️";
    scoreVal.className = "value safe-val";
  }

  scoreVal.textContent = `${riskScore} / 100`;

  // HTTPS Status
  const isHttps = data.threat_details?.ssl?.ssl_valid || currentUrl.startsWith("https://");
  httpsVal.textContent = isHttps ? "✓ Enabled" : "✗ Insecure";
  httpsVal.className = isHttps ? "value text-success" : "value text-danger";

  // Threat Intel status
  const vtPositives = data.threat_details?.virustotal?.positives || 0;
  const gsbFlagged = data.threat_details?.google_safebrowsing?.flagged;

  if (vtPositives > 0 || gsbFlagged) {
    threatVal.textContent = `Threat flagged (${vtPositives} engines)`;
    threatVal.className = "value text-danger";
  } else if (isPhish) {
    threatVal.textContent = "AI Model: Phishing Risk";
    threatVal.className = "value text-danger";
  } else if (isSuspicious) {
    threatVal.textContent = "Anomalies detected";
    threatVal.className = "value text-warning";
  } else {
    threatVal.textContent = "No threats found";
    threatVal.className = "value text-muted";
  }

  // Open Full Web Report
  if (btnViewReport) {
    btnViewReport.addEventListener("click", () => {
      const reportUrl = `http://localhost:5173/scan?url=${encodeURIComponent(currentUrl)}`;
      chrome.tabs.create({ url: reportUrl });
    });
  }
}

