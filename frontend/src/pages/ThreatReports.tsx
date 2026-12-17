import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  ShieldAlert, Send, CheckCircle2, AlertTriangle, 
  Globe, Shield, Sparkles, FileText, Lock, 
  ExternalLink, Check, RefreshCw, Cpu, Database
} from 'lucide-react';
import { submitReport, getReports } from '../services/api';

export const ThreatReportsPage: React.FC = () => {
  const [url, setUrl] = useState('');
  const [category, setCategory] = useState('phishing');
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [recentReports, setRecentReports] = useState<any[]>([]);

  useEffect(() => {
    // Fetch recent community reports
    getReports()
      .then((data) => {
        if (Array.isArray(data)) {
          setRecentReports(data.slice(0, 5));
        }
      })
      .catch(() => {});
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) return;

    setIsSubmitting(true);
    setErrorMsg(null);

    try {
      await submitReport(url.trim(), category, description.trim());
      setSubmitted(true);
      setUrl('');
      setDescription('');
      // Refresh reports list
      getReports().then((data) => {
        if (Array.isArray(data)) setRecentReports(data.slice(0, 5));
      }).catch(() => {});
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.detail || 'Failed to submit threat report. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const getCategoryBadge = (cat: string) => {
    switch (cat?.toLowerCase()) {
      case 'phishing':
        return 'bg-rose-500/15 text-rose-400 border-rose-500/30';
      case 'impersonation':
        return 'bg-purple-500/15 text-purple-400 border-purple-500/30';
      case 'scam':
        return 'bg-amber-500/15 text-amber-400 border-amber-500/30';
      case 'malware':
        return 'bg-red-500/15 text-red-400 border-red-500/30';
      default:
        return 'bg-indigo-500/15 text-indigo-400 border-indigo-500/30';
    }
  };

  return (
    <div className="max-w-6xl mx-auto py-8 sm:py-10 px-4 sm:px-6 lg:px-8 space-y-8">
      {/* Header with Cyberpunk Branding */}
      <div>
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-purple-500/10 border border-purple-500/30 text-purple-300 text-xs font-bold tracking-wide shadow-sm shadow-purple-500/15 mb-3">
          <ShieldAlert className="w-3.5 h-3.5 text-purple-400" />
          Threat Intelligence Reporting
        </div>
        <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-white tracking-tight">
          Threat Reporting &{' '}
          <span className="bg-gradient-to-r from-purple-400 via-pink-400 to-indigo-300 bg-clip-text text-transparent">
            Phishing Feed Center
          </span>
        </h1>
        <p className="text-xs sm:text-sm text-slate-300/80 mt-2 max-w-2xl leading-relaxed">
          Submit deceptive URLs, zero-day scams, and credential harvesters directly into the AlertShield forensic verification pipeline.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Submission Form */}
        <div className="lg:col-span-7 bg-[#0A0F1D] border border-slate-800/80 rounded-2xl p-6 sm:p-8 shadow-2xl relative overflow-hidden backdrop-blur-xl">
          {/* Glowing Top Gradient Bar */}
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-purple-500 via-indigo-500 to-pink-500" />

          {submitted ? (
            <div className="text-center py-10 space-y-4">
              <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center mx-auto text-emerald-400 shadow-lg shadow-emerald-500/20">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h2 className="text-xl font-black text-white tracking-tight">Threat Report Ingested</h2>
              <p className="text-xs text-slate-300 max-w-md mx-auto leading-relaxed">
                Thank you for contributing to the community defense network. Our automated decision engine and threat feed aggregators have queued your report for verification.
              </p>
              <div className="pt-4 flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setSubmitted(false)}
                  className="px-5 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-purple-600/25 transition"
                >
                  Submit Another Report
                </button>
                <Link
                  to="/history"
                  className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-800 text-xs font-semibold rounded-xl transition"
                >
                  View Scan History
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <h2 className="text-base font-bold text-white tracking-wide">Submit Malicious URL</h2>
                <p className="text-xs text-slate-400 mt-0.5">Enter the suspicious link and observed attack indicators</p>
              </div>

              {errorMsg && (
                <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-300 text-xs font-medium flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* URL Input */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-300">
                  Suspicious URL / Target Domain <span className="text-purple-400">*</span>
                </label>
                <div className="relative">
                  <Globe className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-400" />
                  <input
                    type="url"
                    required
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    placeholder="https://paypal-security-verification.xyz/login.php..."
                    className="w-full bg-[#070B14] text-slate-100 text-xs pl-10 pr-4 py-3 rounded-xl border border-slate-800 focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500/30 font-mono transition"
                  />
                </div>
                <p className="text-[10px] text-slate-500">Provide the exact link as received in email, SMS, or deceptive webpage.</p>
              </div>

              {/* Category Dropdown */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-300">
                  Threat Category <span className="text-purple-400">*</span>
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full bg-[#070B14] text-slate-100 text-xs px-3.5 py-3 rounded-xl border border-slate-800 focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500/30 font-semibold transition"
                >
                  <option value="phishing">Credential Phishing (Fake Login / Password Harvester)</option>
                  <option value="impersonation">Brand Impersonation / Typosquatting</option>
                  <option value="scam">Financial Scam / Crypto Giveaway</option>
                  <option value="malware">Malware / Ransomware Distribution Host</option>
                  <option value="social_engineering">Social Engineering / Fake Technical Support</option>
                </select>
              </div>

              {/* Description */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-300">
                  Attack Details & Observed Behavior
                </label>
                <textarea
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Observed fake PayPal login asking for 2FA codes and credit card details. Sender email used spoofed header..."
                  className="w-full bg-[#070B14] text-slate-100 text-xs p-3.5 rounded-xl border border-slate-800 focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500/30 transition resize-none leading-relaxed"
                />
              </div>

              {/* Submit CTA */}
              <button
                type="submit"
                disabled={isSubmitting || !url.trim()}
                className="w-full sm:w-auto px-6 py-3.5 bg-gradient-to-r from-purple-600 via-indigo-600 to-pink-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-xs sm:text-sm rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-purple-600/30 transition active:scale-95 disabled:opacity-50"
              >
                {isSubmitting ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
                    Submitting Report...
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    Submit Threat Report
                  </>
                )}
              </button>
            </form>
          )}
        </div>

        {/* Right Column: Pipeline Guide & Community Feed */}
        <div className="lg:col-span-5 space-y-6">
          {/* Automated Verification Pipeline Card */}
          <div className="p-6 rounded-2xl bg-[#0A0F1D] border border-slate-800/80 space-y-4 shadow-xl">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Cpu className="w-4 h-4 text-purple-400" />
              Automated Forensic Ingestion Pipeline
            </h3>
            <div className="space-y-3 text-xs">
              <div className="flex items-start gap-3 p-2.5 rounded-xl bg-[#070B14] border border-slate-800/60">
                <span className="w-5 h-5 rounded-full bg-purple-500/20 text-purple-400 flex items-center justify-center font-mono text-[10px] font-bold shrink-0 mt-0.5">1</span>
                <div>
                  <span className="font-bold text-slate-200">Port 443 Socket Handshake</span>
                  <p className="text-[11px] text-slate-400 mt-0.5">Direct cryptographic inspection of SSL certificate, issuer authority, and expiry.</p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-2.5 rounded-xl bg-[#070B14] border border-slate-800/60">
                <span className="w-5 h-5 rounded-full bg-indigo-500/20 text-indigo-400 flex items-center justify-center font-mono text-[10px] font-bold shrink-0 mt-0.5">2</span>
                <div>
                  <span className="font-bold text-slate-200">46-Feature Extraction</span>
                  <p className="text-[11px] text-slate-400 mt-0.5">Extracts lexical structure, Shannon entropy, Punycode IDN homographs, and brand similarity.</p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-2.5 rounded-xl bg-[#070B14] border border-slate-800/60">
                <span className="w-5 h-5 rounded-full bg-cyan-500/20 text-cyan-400 flex items-center justify-center font-mono text-[10px] font-bold shrink-0 mt-0.5">3</span>
                <div>
                  <span className="font-bold text-slate-200">Threat Feeds Cross-Verification</span>
                  <p className="text-[11px] text-slate-400 mt-0.5">Queries Google Safe Browsing, VirusTotal 70+ engines, and ICANN WHOIS domain age.</p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-2.5 rounded-xl bg-[#070B14] border border-slate-800/60">
                <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-mono text-[10px] font-bold shrink-0 mt-0.5">4</span>
                <div>
                  <span className="font-bold text-slate-200">Continuous AI Retrain Queue</span>
                  <p className="text-[11px] text-slate-400 mt-0.5">Verified zero-hour attacks enrich training datasets to improve XGBoost champion model accuracy.</p>
                </div>
              </div>
            </div>
          </div>

          {/* Recent Verified Community Submissions */}
          <div className="p-6 rounded-2xl bg-[#0A0F1D] border border-slate-800/80 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Database className="w-4 h-4 text-cyan-400" />
                Recent Verified Reports Feed
              </h3>
              <span className="text-[10px] text-slate-500 font-mono">Live Sync</span>
            </div>

            {recentReports.length === 0 ? (
              <p className="text-xs text-slate-500 italic">No community reports submitted recently.</p>
            ) : (
              <div className="space-y-2">
                {recentReports.map((r, i) => (
                  <div key={r.id || i} className="p-2.5 rounded-xl bg-[#070B14] border border-slate-800/60 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-mono text-slate-200 truncate">{r.url}</p>
                      <span className="text-[10px] text-slate-500">
                        {r.created_at ? new Date(r.created_at).toLocaleDateString() : 'Just now'}
                      </span>
                    </div>
                    <span className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border uppercase tracking-wider shrink-0 ${getCategoryBadge(r.category)}`}>
                      {r.category || 'Threat'}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <div className="pt-2 border-t border-slate-800/60 flex items-center justify-between text-xs">
              <Link to="/scan" className="text-purple-400 hover:text-purple-300 font-semibold flex items-center gap-1 transition">
                <span>Run Interactive URL Scan</span>
                <ExternalLink className="w-3 h-3" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
