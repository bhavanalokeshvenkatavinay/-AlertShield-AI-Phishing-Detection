import React from 'react';
import { Shield, BookOpen, Award, CheckCircle2, Code, Terminal, Layers } from 'lucide-react';

export const AboutPage: React.FC = () => {
  return (
    <div className="max-w-5xl mx-auto py-8 px-4 sm:px-6 space-y-10">
      <div>
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-purple-500/10 border border-purple-500/30 text-purple-300 text-xs font-bold tracking-wide mb-3">
          <Award className="w-3.5 h-3.5 text-purple-400" />
          Final Year B.Tech Cyber Security Project
        </div>
        <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight">About AlertShield</h1>
        <p className="text-sm text-slate-300/90 mt-2 max-w-3xl leading-relaxed">
          ALERTSHIELD is an enterprise-grade AI-powered phishing detection and threat intelligence platform designed to neutralize zero-hour social engineering attacks before credentials or sensitive data are compromised.
        </p>
      </div>

      {/* Highlights Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-3">
          <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400">
            <BookOpen className="w-5 h-5" />
          </div>
          <h3 className="text-base font-bold text-white">IEEE Research Paper</h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            Formulated as a publication-quality double-column IEEE format study comparing Random Forest, Logistic Regression, and XGBoost with SHAP explainability.
          </p>
        </div>

        <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
            <Layers className="w-5 h-5" />
          </div>
          <h3 className="text-base font-bold text-white">46-Feature Extraction</h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            Analyzes raw URLs across lexical, Shannon entropy, Punycode IDN homographs, Levenshtein brand similarity distance, SSL parameters, and WHOIS age.
          </p>
        </div>

        <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-3">
          <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400">
            <Shield className="w-5 h-5" />
          </div>
          <h3 className="text-base font-bold text-white">0–100 Hybrid Scoring</h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            Fuses AI model probabilities (40%), Threat Intel feeds (35%), SSL validity (10%), WHOIS domain age (10%), and Brand distance (5%).
          </p>
        </div>
      </div>

      {/* Technology Stack Table */}
      <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-4">
        <h3 className="text-sm font-bold text-white uppercase tracking-wider">Technology Stack & Specifications</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 text-xs">
          <div className="p-3.5 rounded-xl bg-[#070B14] border border-slate-800">
            <span className="text-purple-400 font-bold block mb-1">Frontend</span>
            <p className="text-slate-300 font-medium">React 19, TypeScript, Vite, Tailwind CSS, Recharts</p>
          </div>
          <div className="p-3.5 rounded-xl bg-[#070B14] border border-slate-800">
            <span className="text-indigo-400 font-bold block mb-1">Backend</span>
            <p className="text-slate-300 font-medium">Python 3.12+, FastAPI, SQLAlchemy, Uvicorn</p>
          </div>
          <div className="p-3.5 rounded-xl bg-[#070B14] border border-slate-800">
            <span className="text-cyan-400 font-bold block mb-1">AI Engine</span>
            <p className="text-slate-300 font-medium">XGBoost, SHAP TreeExplainer, Scikit-Learn</p>
          </div>
          <div className="p-3.5 rounded-xl bg-[#070B14] border border-slate-800">
            <span className="text-emerald-400 font-bold block mb-1">Database & Client</span>
            <p className="text-slate-300 font-medium">MySQL 8, Chrome Extension (Manifest V3)</p>
          </div>
        </div>
      </div>
    </div>
  );
};
