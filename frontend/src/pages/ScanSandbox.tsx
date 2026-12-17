import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Search, ShieldAlert, ShieldCheck, AlertTriangle, 
  Globe, Lock, ExternalLink, Lightbulb, CheckCircle2, 
  XCircle, Clock, Calendar, BarChart2, Layers, Cpu,
  Database, RefreshCw, Radio, Server, ArrowRight, Shield, HelpCircle
} from 'lucide-react';
import { scanUrl, ScanResult } from '../services/api';
import { SHAPChart } from '../components/SHAPChart';

export const ScanSandbox: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [inputUrl, setInputUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Auto-scan if 'url' param is present in query string
  useEffect(() => {
    const queryUrl = searchParams.get('url');
    if (queryUrl) {
      setInputUrl(queryUrl);
      executeScan(queryUrl);
    }
  }, [searchParams]);

  const executeScan = async (urlToScan: string) => {
    if (!urlToScan.trim()) return;
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const res = await scanUrl(urlToScan.trim());
      setResult(res);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to connect to backend scan engine. Please ensure backend is running.');
    } finally {
      setLoading(false);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    executeScan(inputUrl);
  };

  const sampleUrls = [
    { label: 'PayPal Phish (Sample)', url: 'http://paypal-security-update-account.com/login.php' },
    { label: 'Google (Safe)', url: 'https://google.com' },
    { label: 'Bank Impersonation', url: 'http://bankofamerica-login-authorization.xyz/portal/auth' },
    { label: 'IP Address Phish', url: 'http://192.168.1.1/signin.html' }
  ];

  // Multi-tier classification logic
  const isPhishing = result?.risk_level === 'High' || result?.risk_level === 'Critical' || result?.risk_level === 'Phishing';
  const isInconclusive = result?.risk_level === 'Inconclusive' || result?.is_inconclusive === true;
  const isSuspicious = !isInconclusive && (result?.risk_level === 'Medium' || result?.risk_level === 'Low' || result?.risk_level === 'Suspicious');
  const isSafe = !isInconclusive && result?.risk_level === 'Safe';

  const bannerColor = isPhishing
    ? 'bg-rose-950/40 border-rose-500/50 shadow-rose-500/20 text-rose-200'
    : isInconclusive
    ? 'bg-indigo-950/40 border-indigo-500/50 shadow-indigo-500/20 text-indigo-200'
    : isSuspicious
    ? 'bg-amber-950/40 border-amber-500/50 shadow-amber-500/20 text-amber-200'
    : 'bg-emerald-950/40 border-emerald-500/50 shadow-emerald-500/20 text-emerald-200';

  const riskBadgeBg = isPhishing
    ? 'bg-rose-500/20 text-rose-400 border border-rose-500/40'
    : isInconclusive
    ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/40'
    : isSuspicious
    ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40'
    : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40';

  const getStatusBadgeStyle = (status?: string) => {
    switch (status) {
      case 'CLEAN':
        return 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30';
      case 'FLAGGED':
        return 'bg-rose-500/15 text-rose-400 border border-rose-500/30';
      case 'WARNING':
        return 'bg-amber-500/15 text-amber-400 border border-amber-500/30';
      case 'TIMEOUT':
        return 'bg-sky-500/15 text-sky-400 border border-sky-500/30';
      case 'ERROR':
        return 'bg-violet-500/15 text-violet-400 border border-violet-500/30';
      case 'UNAVAILABLE':
      default:
        return 'bg-slate-800 text-slate-400 border border-slate-700/60';
    }
  };

  const layers = result?.layers || {};
  const l1 = layers['1_ssl_tls'] || {};
  const l2 = layers['2_domain_reputation'] || {};
  const l3 = layers['3_whois_rdap'] || {};
  const l4 = layers['4_url_structure'] || {};
  const l5 = layers['5_homograph_punycode'] || {};
  const l6 = layers['6_ip_and_port'] || {};
  const l7 = layers['7_redirect_chain'] || {};
  const l8 = layers['8_xgboost_ai'] || {};
  const l9 = layers['9_virustotal'] || {};
  const l10 = layers['10_google_safebrowsing'] || {};

  const sslDetails = l1.details || result?.threat_details?.ssl || {};
  const whoisDetails = l3.details || result?.threat_details?.whois || {};

  return (
    <div className="space-y-8 max-w-6xl mx-auto py-6 px-4 sm:px-6">
      {/* Title */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight flex items-center gap-3">
          <Search className="w-7 h-7 text-purple-400" />
          Multi-Layer URL Security Analysis
        </h1>
        <p className="text-xs sm:text-sm text-slate-400 mt-1">
          10-layer cryptographic, structural, behavioral, and AI threat verification.
        </p>
      </div>

      {/* Input Bar */}
      <form onSubmit={handleFormSubmit} className="p-1.5 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-xl flex items-center gap-3">
        <div className="relative flex-1 flex items-center px-3">
          <Search className="w-5 h-5 text-slate-400 shrink-0 mr-3" />
          <input
            type="text"
            value={inputUrl}
            onChange={(e) => setInputUrl(e.target.value)}
            placeholder="Enter any domain or URL (e.g., https://paypal-security-update.xyz/login)..."
            className="w-full bg-transparent text-slate-100 placeholder-slate-500 py-3 text-sm font-medium focus:outline-none"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="px-6 py-3 bg-gradient-to-r from-purple-600 via-indigo-600 to-pink-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-xs sm:text-sm rounded-xl shadow-lg shadow-purple-600/20 transition flex items-center gap-2 disabled:opacity-50 active:scale-95 shrink-0"
        >
          {loading ? (
            <>
              <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
              Scanning Multi-Layer Engine...
            </>
          ) : (
            <>
              <Search className="w-4 h-4" />
              Scan Website
            </>
          )}
        </button>
      </form>

      {/* Preset Quick Samples */}
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="text-slate-400 font-semibold">Test Sample URLs:</span>
        {sampleUrls.map((sample, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => {
              setInputUrl(sample.url);
              executeScan(sample.url);
            }}
            className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-purple-300 rounded-lg border border-slate-800 transition font-mono text-[11px]"
          >
            {sample.label}
          </button>
        ))}
      </div>

      {/* Error Notice */}
      {error && (
        <div className="p-4 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-400 text-xs sm:text-sm font-medium flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          {error}
        </div>
      )}

      {/* Result Section */}
      <AnimatePresence>
        {result && (
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            className="space-y-8"
          >
            {/* Header: Scan Result Title */}
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-black text-white tracking-tight">Security Assessment Report</h2>
              <span className="text-xs text-slate-400 font-mono">
                Scanned at: {result.scanned_at ? new Date(result.scanned_at).toLocaleString() : 'Just now'}
              </span>
            </div>

            {/* Top Alert Banner */}
            <div className={`p-6 rounded-2xl border shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6 ${bannerColor}`}>
              <div className="flex items-center gap-4">
                <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 shadow-lg ${
                  isPhishing 
                    ? 'bg-rose-500/20 text-rose-400' 
                    : isInconclusive 
                    ? 'bg-indigo-500/20 text-indigo-400' 
                    : isSuspicious 
                    ? 'bg-amber-500/20 text-amber-400' 
                    : 'bg-emerald-500/20 text-emerald-400'
                }`}>
                  {isPhishing ? (
                    <ShieldAlert className="w-8 h-8" />
                  ) : isInconclusive ? (
                    <HelpCircle className="w-8 h-8" />
                  ) : isSuspicious ? (
                    <AlertTriangle className="w-8 h-8" />
                  ) : (
                    <ShieldCheck className="w-8 h-8" />
                  )}
                </div>
                <div>
                  <h3 className="text-xl font-black tracking-tight text-white">
                    {isPhishing
                      ? 'Phishing Website Detected'
                      : isInconclusive
                      ? 'Security Assessment Inconclusive (Insufficient Telemetry)'
                      : isSuspicious
                      ? 'Suspicious Activity Detected'
                      : 'Safe Website Verified'}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-xl leading-relaxed">
                    {isPhishing
                      ? 'This website is likely a phishing site and may try to steal your personal or financial information.'
                      : isInconclusive
                      ? 'Essential verification checks (Threat Intelligence or SSL Handshake) were incomplete, timed out, or returned errors. This website cannot be confirmed safe.'
                      : isSuspicious
                      ? 'This website exhibits structural or registration anomalies. Proceed with caution.'
                      : 'This website exhibits authentic characteristics, mature domain registration, and valid transport security.'}
                  </p>
                </div>
              </div>

              {/* Risk Score Display Badge */}
              <div className="px-6 py-3 rounded-2xl bg-[#070B14]/80 border border-slate-700/80 text-center shrink-0">
                <span className="text-[10px] uppercase font-bold tracking-widest text-slate-400 block">
                  Risk Score
                </span>
                <span className={`text-2xl sm:text-3xl font-black ${
                  isPhishing ? 'text-rose-400' : isInconclusive ? 'text-indigo-400' : isSuspicious ? 'text-amber-400' : 'text-emerald-400'
                }`}>
                  {result.risk_score} / 100
                </span>
              </div>
            </div>

            {/* Two Column Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Left Column: Forensic Parameters */}
              <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-4">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                  URL & Domain Parameters
                </h4>

                <div className="space-y-3 text-xs sm:text-sm">
                  {/* Scanned URL */}
                  <div className="flex items-start justify-between gap-4 pb-2 border-b border-slate-800">
                    <span className="text-slate-400 font-medium">Scanned URL</span>
                    <a
                      href={result.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-purple-400 hover:text-purple-300 underline font-mono truncate max-w-[260px] flex items-center gap-1"
                    >
                      {result.url}
                      <ExternalLink className="w-3 h-3 shrink-0 inline" />
                    </a>
                  </div>

                  {/* Result Badge */}
                  <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                    <span className="text-slate-400 font-medium">Result</span>
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${riskBadgeBg}`}>
                      {result.risk_level.toUpperCase()}
                    </span>
                  </div>

                  {/* ML Prediction */}
                  <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                    <span className="text-slate-400 font-medium">ML Prediction (XGBoost)</span>
                    <span className="text-white font-semibold">
                      {result.ai_score > 0.5 ? 'Phishing' : 'Legitimate'} (Confidence: {result.confidence}%)
                    </span>
                  </div>

                  {/* HTTPS Status */}
                  <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                    <span className="text-slate-400 font-medium">HTTPS Status</span>
                    <span className={`font-semibold flex items-center gap-1 ${
                      l1.status === 'CLEAN' ? 'text-emerald-400' :
                      l1.status === 'TIMEOUT' ? 'text-sky-400' :
                      'text-rose-400'
                    }`}>
                      {l1.status === 'CLEAN' ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" /> Enabled (TLS Active)
                        </>
                      ) : l1.status === 'TIMEOUT' ? (
                        <>
                          <Clock className="w-3.5 h-3.5" /> Unverified (Handshake Timeout)
                        </>
                      ) : (
                        <>
                          <XCircle className="w-3.5 h-3.5" /> {l1.status_badge || 'Not Secure (No HTTPS)'}
                        </>
                      )}
                    </span>
                  </div>

                  {/* Domain Age */}
                  <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                    <span className="text-slate-400 font-medium">Domain Age</span>
                    <span className="text-white font-semibold">
                      {whoisDetails.domain_age_days !== undefined && whoisDetails.domain_age_days !== null
                        ? whoisDetails.domain_age_days < 30
                          ? `${whoisDetails.domain_age_days} days (Newly Registered)`
                          : `${whoisDetails.domain_age_days} days`
                        : l3.status === 'TIMEOUT'
                        ? 'Lookup Timed Out (Age Unverified)'
                        : 'Private / Unavailable (Age Unverified)'}
                    </span>
                  </div>

                  {/* Scan Time */}
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 font-medium">Scan Time</span>
                    <span className="text-slate-300 font-mono text-xs">
                      {result.scanned_at ? new Date(result.scanned_at).toLocaleString() : new Date().toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>

              {/* Right Column: Detection Reasons */}
              <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-4">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                  Detection Reasons & Explainability (SHAP)
                </h4>

                <div className="space-y-2.5">
                  {(result.reasons || []).length > 0 ? (
                    result.reasons.map((reason, idx) => (
                      <div
                        key={idx}
                        className="flex items-start gap-2.5 p-3 rounded-xl bg-[#070B14]/80 border border-slate-800"
                      >
                        <span className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                          isPhishing ? 'bg-rose-500' : isInconclusive ? 'bg-indigo-500' : isSuspicious ? 'bg-amber-500' : 'bg-emerald-500'
                        }`} />
                        <p className="text-xs sm:text-sm text-slate-200 font-medium leading-relaxed">{reason}</p>
                      </div>
                    ))
                  ) : (
                    <div className="flex items-center gap-2 p-3 rounded-xl bg-slate-900/80 border border-slate-800 text-xs text-slate-400">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      No malicious signatures or anomalies detected.
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Recommendations Card */}
            <div className={`p-5 rounded-2xl border flex items-start gap-3.5 shadow-lg ${
              isInconclusive 
                ? 'bg-slate-900/70 border-indigo-500/30' 
                : isPhishing 
                ? 'bg-slate-900/70 border-rose-500/30' 
                : 'bg-slate-900/70 border-amber-500/30'
            }`}>
              <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 border ${
                isInconclusive 
                  ? 'bg-indigo-500/10 border-indigo-500/20 text-indigo-400' 
                  : isPhishing 
                  ? 'bg-rose-500/10 border-rose-500/20 text-rose-400' 
                  : 'bg-amber-500/10 border-amber-500/20 text-amber-400'
              }`}>
                <Lightbulb className="w-4 h-4" />
              </div>
              <div>
                <h5 className="text-sm font-bold text-slate-200">Security Recommendations</h5>
                <p className="text-xs sm:text-sm text-slate-300 mt-0.5 leading-relaxed">
                  {result.recommendations || 'Practice standard browsing security.'}
                </p>
              </div>
            </div>

            {/* 10 MULTI-LAYER SECURITY FORENSICS MATRIX */}
            <div className="space-y-4 pt-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-black text-white tracking-tight flex items-center gap-2">
                    <Layers className="w-5 h-5 text-purple-400" />
                    10-Layer Security Forensics Matrix
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Individual security verdicts across transport, registration, reputation, structure & external threat feeds.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                {/* Layer 1: HTTPS & SSL/TLS */}
                <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white flex items-center gap-2">
                      <Lock className="w-3.5 h-3.5 text-purple-400" /> 1. HTTPS & SSL/TLS Validation
                    </span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${getStatusBadgeStyle(l1.status)}`}>
                      {l1.status_badge || l1.status || 'UNAVAILABLE'}
                    </span>
                  </div>
                  <p className="text-slate-300 font-medium">{l1.summary || 'Certificate verification state.'}</p>
                  <p className="text-[11px] text-slate-500 italic">
                    {l1.rule_note || 'Rule: HTTPS provides transport encryption only. It does not prove website legitimacy.'}
                  </p>
                </div>

                {/* Layer 2: Domain Reputation */}
                <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white flex items-center gap-2">
                      <Globe className="w-3.5 h-3.5 text-blue-400" /> 2. Domain Reputation & Brand Spoof
                    </span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${getStatusBadgeStyle(l2.status)}`}>
                      {l2.status_badge || l2.status || 'CLEAN'}
                    </span>
                  </div>
                  <p className="text-slate-300 font-medium">{l2.summary || 'Domain trademark evaluation.'}</p>
                  <p className="text-[11px] text-slate-500 italic">
                    {l2.rule_note || 'Rule: Brand typosquatting and deceptive domain bodies indicate credential-harvesting intent.'}
                  </p>
                </div>

                {/* Layer 3: WHOIS / RDAP Registration Age */}
                <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white flex items-center gap-2">
                      <Calendar className="w-3.5 h-3.5 text-cyan-400" /> 3. Domain Registration Age (WHOIS/RDAP)
                    </span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${getStatusBadgeStyle(l3.status)}`}>
                      {l3.status_badge || l3.status || 'UNAVAILABLE'}
                    </span>
                  </div>
                  <p className="text-slate-300 font-medium">{l3.summary || 'Domain registration query.'}</p>
                  <p className="text-[11px] text-slate-500 italic">
                    {l3.rule_note || 'Rule: Unavailable WHOIS is not evidence of a new domain, nor proof of an established domain.'}
                  </p>
                </div>

                {/* Layer 4: URL Structure & Keywords */}
                <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white flex items-center gap-2">
                      <Search className="w-3.5 h-3.5 text-indigo-400" /> 4. URL Structure & Keywords
                    </span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${getStatusBadgeStyle(l4.status)}`}>
                      {l4.status_badge || l4.status || 'STANDARD'}
                    </span>
                  </div>
                  <p className="text-slate-300 font-medium">{l4.summary || 'Lexical structure analysis.'}</p>
                  <p className="text-[11px] text-slate-500 italic">
                    {l4.rule_note || 'Rule: Keywords like login/verify/account indicate credential solicitation.'}
                  </p>
                </div>

                {/* Layer 5: Homograph & Punycode */}
                <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white flex items-center gap-2">
                      <Shield className="w-3.5 h-3.5 text-pink-400" /> 5. Homograph & Punycode (IDN)
                    </span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${getStatusBadgeStyle(l5.status)}`}>
                      {l5.status_badge || l5.status || 'CLEAN'}
                    </span>
                  </div>
                  <p className="text-slate-300 font-medium">{l5.summary || 'Punycode attack probe.'}</p>
                  <p className="text-[11px] text-slate-500 italic">
                    {l5.rule_note || "Rule: 'xn--' prefix indicates internationalized character visual deception attacks."}
                  </p>
                </div>

                {/* Layer 6: IP & Unusual Ports */}
                <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white flex items-center gap-2">
                      <Server className="w-3.5 h-3.5 text-amber-400" /> 6. IP Address & Port Detection
                    </span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${getStatusBadgeStyle(l6.status)}`}>
                      {l6.status_badge || l6.status || 'STANDARD_HOST'}
                    </span>
                  </div>
                  <p className="text-slate-300 font-medium">{l6.summary || 'Hostname and port analysis.'}</p>
                  <p className="text-[11px] text-slate-500 italic">
                    {l6.rule_note || 'Rule: Raw IP hosts or non-standard ports (:8080, :8888) are common in phishing kits.'}
                  </p>
                </div>

                {/* Layer 7: Safe Redirect Chain */}
                <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white flex items-center gap-2">
                      <ArrowRight className="w-3.5 h-3.5 text-cyan-400" /> 7. Safe Redirect Chain Analysis
                    </span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${getStatusBadgeStyle(l7.status)}`}>
                      {l7.status_badge || l7.status || 'DIRECT'}
                    </span>
                  </div>
                  <p className="text-slate-300 font-medium">{l7.summary || 'HTTP redirection trace.'}</p>
                  <p className="text-[11px] text-slate-500 italic">
                    {l7.rule_note || 'Rule: Cross-domain redirects and loops are analyzed without downloading payloads.'}
                  </p>
                </div>

                {/* Layer 8: XGBoost AI Model */}
                <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white flex items-center gap-2">
                      <Cpu className="w-3.5 h-3.5 text-purple-400" /> 8. XGBoost AI Model Inference
                    </span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${getStatusBadgeStyle(l8.status)}`}>
                      {l8.status_badge || l8.status || 'ACTIVE'}
                    </span>
                  </div>
                  <p className="text-slate-300 font-medium">{l8.summary || 'Supervised gradient boosting prediction.'}</p>
                  <p className="text-[11px] text-slate-500 italic">
                    {l8.rule_note || 'Rule: Supervised gradient boosting trained on 46 lexical, structural & brand parameters.'}
                  </p>
                </div>

                {/* Layer 9: VirusTotal API */}
                <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white flex items-center gap-2">
                      <Database className="w-3.5 h-3.5 text-blue-400" /> 9. VirusTotal Reputation API
                    </span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${getStatusBadgeStyle(l9.status)}`}>
                      {l9.status_badge || l9.status || 'UNAVAILABLE'}
                    </span>
                  </div>
                  <p className="text-slate-300 font-medium">{l9.summary || 'Antivirus engine telemetry.'}</p>
                  <p className="text-[11px] text-slate-500 italic">
                    {l9.rule_note || 'Rule: Zero vendor hits indicates no known signature, but does not guarantee website safety.'}
                  </p>
                </div>

                {/* Layer 10: Google Safe Browsing */}
                <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white flex items-center gap-2">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> 10. Google Safe Browsing v4
                    </span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${getStatusBadgeStyle(l10.status)}`}>
                      {l10.status_badge || l10.status || 'UNAVAILABLE'}
                    </span>
                  </div>
                  <p className="text-slate-300 font-medium">{l10.summary || 'Official threat list matching.'}</p>
                  <p className="text-[11px] text-slate-500 italic">
                    {l10.rule_note || 'Rule: HTTP 401 indicates an API authentication error, never a clean result.'}
                  </p>
                </div>
              </div>
            </div>

            {/* SHAP Chart Breakdown */}
            {result.shap_contributions && result.shap_contributions.length > 0 && (
              <div className="pt-2">
                <SHAPChart 
                  data={result.shap_contributions} 
                  globalData={result.global_feature_importance}
                />
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
