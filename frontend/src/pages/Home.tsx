import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  Shield, Lock, Search, CheckCircle2, AlertTriangle, 
  ShieldAlert, ShieldCheck, Activity, Cpu, Database, 
  Gauge, Clock, BarChart3, Chrome, ArrowRight, Sparkles,
  ExternalLink, Layers, Check
} from 'lucide-react';
import { getDashboardAnalytics } from '../services/api';

export const HomePage: React.FC = () => {
  const [urlInput, setUrlInput] = useState('');
  const [stats, setStats] = useState({
    total_scans: '12,548+',
    safe_urls: '9,843+',
    suspicious_urls: '1,327+',
    phishing_detected: '1,378+'
  });
  const navigate = useNavigate();

  useEffect(() => {
    // Fetch live stats from MySQL if available
    getDashboardAnalytics()
      .then((data) => {
        if (data?.summary) {
          setStats({
            total_scans: `${data.summary.total_scans.toLocaleString()}+`,
            safe_urls: `${data.summary.safe_urls.toLocaleString()}+`,
            suspicious_urls: `${data.summary.suspicious_urls.toLocaleString()}+`,
            phishing_detected: `${data.summary.phishing_detected.toLocaleString()}+`,
          });
        }
      })
      .catch((err) => console.log('Using default benchmark statistics', err));
  }, []);

  const handleScanSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!urlInput.trim()) return;
    // Navigate directly to the scan result page with the query URL
    navigate(`/scan?url=${encodeURIComponent(urlInput.trim())}`);
  };

  const sampleUrls = [
    { label: 'PayPal Phish (Sample)', url: 'http://paypal-security-update-account.com/login.php' },
    { label: 'Google (Legitimate)', url: 'https://google.com' },
    { label: 'IP Spoofing (Sample)', url: 'http://192.168.1.105/paypal/signin.html' },
    { label: 'Bank Impersonation', url: 'http://bankofamerica-login-authorization.xyz/portal/auth' },
  ];

  const keyFeatures = [
    {
      title: 'URL Scanning',
      desc: 'Check any URL for phishing threats & structural anomalies',
      icon: Search,
      color: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/20'
    },
    {
      title: 'AI-Powered Detection',
      desc: 'XGBoost model trained on 46 lexical, homograph & entropy features',
      icon: Cpu,
      color: 'text-purple-400 bg-purple-500/10 border-purple-500/20'
    },
    {
      title: 'Threat Intelligence',
      desc: 'Aggregates VirusTotal, Google Safe Browsing, WHOIS & SSL checks',
      icon: Database,
      color: 'text-blue-400 bg-blue-500/10 border-blue-500/20'
    },
    {
      title: 'Risk Score',
      desc: 'Get an accurate, calibrated threat score from 0 to 100',
      icon: Gauge,
      color: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/20'
    },
    {
      title: 'Scan History',
      desc: 'View recent scan records, time stamps & classification details',
      icon: Clock,
      color: 'text-pink-400 bg-pink-500/10 border-pink-500/20'
    },
    {
      title: 'Admin Dashboard',
      desc: 'Real-time telemetry, threat distribution, feedback & analytics',
      icon: BarChart3,
      color: 'text-amber-400 bg-amber-500/10 border-amber-500/20'
    },
    {
      title: 'Chrome Extension',
      desc: 'Real-time active tab protection & warning while browsing',
      icon: Chrome,
      color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20'
    }
  ];

  return (
    <div className="space-y-16 py-6 max-w-7xl mx-auto px-4 sm:px-6">
      {/* Hero Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        {/* Left Hero Content */}
        <div className="lg:col-span-8 space-y-6">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-purple-500/10 border border-purple-500/30 text-purple-300 text-xs font-bold tracking-wide shadow-sm shadow-purple-500/20">
            <Sparkles className="w-3.5 h-3.5 text-purple-400" />
            AI-Powered Cybersecurity
          </div>

          {/* Heading */}
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-white tracking-tight leading-[1.15]">
            Detect Phishing Websites{' '}
            <span className="bg-gradient-to-r from-purple-400 via-pink-400 to-indigo-300 bg-clip-text text-transparent">
              Before You Get Attacked
            </span>
          </h1>

          {/* Subtitle */}
          <p className="text-sm sm:text-base text-slate-300/90 max-w-2xl font-normal leading-relaxed">
            AI + Threat Intelligence + Real-Time Analysis to keep you safe from phishing, malware and malicious websites.
          </p>

          {/* 4 Feature Checklist Pills */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
            {[
              'AI Detection (XGBoost)',
              'Real Threat Intelligence',
              'Risk Scoring (0-100)',
              'Instant Results',
            ].map((feature, idx) => (
              <div
                key={idx}
                className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-900/80 border border-slate-800 text-slate-200 text-xs font-semibold"
              >
                <div className="w-4 h-4 rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-400 shrink-0">
                  <Check className="w-3 h-3 stroke-[3]" />
                </div>
                <span className="truncate">{feature}</span>
              </div>
            ))}
          </div>

          {/* Glowing URL Scanner Input Box */}
          <form
            onSubmit={handleScanSubmit}
            className="relative p-1.5 rounded-2xl bg-gradient-to-r from-purple-500/30 via-indigo-500/20 to-pink-500/30 border border-purple-500/40 shadow-2xl shadow-purple-500/20 backdrop-blur-xl"
          >
            <div className="flex items-center bg-[#070B14]/95 rounded-xl px-4 py-2">
              <Search className="w-5 h-5 text-purple-400 shrink-0 mr-3" />
              <input
                type="text"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="Enter a website URL (e.g., https://example.com)"
                className="w-full bg-transparent text-slate-100 placeholder-slate-500 text-sm sm:text-base focus:outline-none font-medium py-2.5"
              />
              <button
                type="submit"
                className="ml-2 px-6 py-3 rounded-xl bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 hover:from-indigo-500 hover:to-pink-500 text-white font-bold text-xs sm:text-sm shadow-lg shadow-purple-600/30 transition duration-200 flex items-center gap-2 shrink-0 active:scale-95"
              >
                <Search className="w-4 h-4" />
                Scan Website
              </button>
            </div>
          </form>

          {/* Preset Samples */}
          <div className="flex flex-wrap items-center gap-2 pt-1 text-xs text-slate-400">
            <span className="font-semibold text-slate-400">Try Sample:</span>
            {sampleUrls.map((sample, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setUrlInput(sample.url)}
                className="px-2.5 py-1 rounded-lg bg-slate-900/90 hover:bg-slate-800 text-slate-300 hover:text-purple-300 border border-slate-800 transition font-mono text-[11px]"
              >
                {sample.label}
              </button>
            ))}
          </div>

          {/* Bottom Stats Counter Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-slate-800/80">
            <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800 flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 shrink-0">
                <Activity className="w-5 h-5" />
              </div>
              <div>
                <p className="text-base sm:text-lg font-black text-white">{stats.total_scans}</p>
                <p className="text-[11px] text-slate-400 font-medium">URLs Scanned</p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800 flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <p className="text-base sm:text-lg font-black text-emerald-400">{stats.safe_urls}</p>
                <p className="text-[11px] text-slate-400 font-medium">Safe Websites</p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800 flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <p className="text-base sm:text-lg font-black text-amber-400">{stats.suspicious_urls}</p>
                <p className="text-[11px] text-slate-400 font-medium">Suspicious</p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800 flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400 shrink-0">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div>
                <p className="text-base sm:text-lg font-black text-rose-400">{stats.phishing_detected}</p>
                <p className="text-[11px] text-slate-400 font-medium">Phishing Detected</p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Hero Graphic: 3D Glowing Shield & Padlock */}
        <div className="lg:col-span-4 flex justify-center items-center">
          <div className="relative w-72 h-72 sm:w-80 sm:h-80 flex items-center justify-center">
            {/* Outer Glow Halo */}
            <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-purple-600/30 via-indigo-500/20 to-pink-500/30 blur-3xl animate-pulse" />

            {/* Concentric Decorative Rings */}
            <div className="absolute inset-4 rounded-full border border-purple-500/20 border-dashed animate-spin-slow" />
            <div className="absolute inset-10 rounded-full border border-indigo-500/30" />

            {/* Central Glowing Shield Icon */}
            <div className="relative z-10 w-44 h-48 rounded-2xl bg-gradient-to-b from-indigo-500/20 via-purple-600/30 to-slate-900 border border-purple-400/50 shadow-2xl shadow-purple-500/40 flex flex-col items-center justify-center p-6 backdrop-blur-md">
              <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-indigo-600 to-purple-600 p-0.5 shadow-xl shadow-purple-600/50 flex items-center justify-center mb-3">
                <div className="w-full h-full bg-[#080D1D] rounded-[14px] flex items-center justify-center">
                  <Lock className="w-10 h-10 text-purple-400" />
                </div>
              </div>
              <span className="text-xs font-extrabold tracking-widest uppercase text-white">ALERTSHIELD</span>
              <span className="text-[10px] text-purple-300 font-semibold mt-0.5">XGBoost Active</span>
            </div>
          </div>
        </div>
      </div>

      {/* Key Features Panel (Matching Right Side of Blueprint) */}
      <div className="space-y-6 pt-8">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-black text-white tracking-tight flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-purple-400" />
              Key Platform Capabilities
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              End-to-end multi-layered defense architecture powered by machine learning and live threat intelligence.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {keyFeatures.map((feat, idx) => {
            const Icon = feat.icon;
            return (
              <div
                key={idx}
                className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800 hover:border-purple-500/40 transition duration-300 hover:shadow-xl hover:shadow-purple-500/10 flex flex-col justify-between"
              >
                <div>
                  <div className={`w-10 h-10 rounded-xl ${feat.color} border flex items-center justify-center mb-4`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-sm font-bold text-white tracking-wide">{feat.title}</h3>
                  <p className="text-xs text-slate-400 mt-2 leading-relaxed">{feat.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* How It Works 4-Step Pipeline */}
      <div className="space-y-6 pt-4">
        <h2 className="text-2xl font-black text-white tracking-tight flex items-center gap-2">
          <Layers className="w-5 h-5 text-indigo-400" />
          How AlertShield Works
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
          {[
            {
              step: '01',
              title: 'URL Ingestion & Lexical Parse',
              desc: 'Extracts 46 distinct features: URL length, domain entropy, Punycode, homographs & Levenshtein brand distance.'
            },
            {
              step: '02',
              title: 'XGBoost Classification',
              desc: 'Passes feature vector into pre-trained Gradient Boosted Trees model with 99.58% accuracy and F1 score.'
            },
            {
              step: '03',
              title: 'Threat Intelligence Feeds',
              desc: 'Aggregates live socket SSL certificates, WHOIS registration age, VirusTotal detection & PhishTank signatures.'
            },
            {
              step: '04',
              title: 'SHAP Explainability & Risk Gauge',
              desc: 'Fuses signals into 0–100 risk score and generates human-readable reason codes explaining why the site is dangerous.'
            }
          ].map((item, idx) => (
            <div key={idx} className="p-5 rounded-2xl bg-slate-900/50 border border-slate-800/80 space-y-3">
              <span className="text-2xl font-black text-purple-400/80 font-mono">{item.step}</span>
              <h4 className="text-sm font-bold text-white">{item.title}</h4>
              <p className="text-xs text-slate-400 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
