import React from 'react';
import { Link } from 'react-router-dom';
import { Shield, Lock, ExternalLink, Heart } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-[#050811] border-t border-slate-800/80 py-10 px-4 sm:px-6 text-slate-400 text-xs mt-16">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-purple-600/20 border border-purple-500/30 flex items-center justify-center text-purple-400">
            <Shield className="w-4 h-4" />
          </div>
          <div>
            <span className="font-black text-white tracking-wider">ALERTSHIELD</span>
            <p className="text-[10px] text-slate-500">AI-Powered Phishing Detection & Threat Intelligence Platform</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-slate-400 font-medium">
          <Link to="/" className="hover:text-purple-400 transition">Home</Link>
          <Link to="/scan" className="hover:text-purple-400 transition">URL Scanner</Link>
          <Link to="/threat-intel" className="hover:text-purple-400 transition">Threat Intelligence</Link>
          <Link to="/reports" className="hover:text-purple-400 transition">Reports</Link>
          <Link to="/history" className="hover:text-purple-400 transition">Scan History</Link>
          <Link to="/about" className="hover:text-purple-400 transition">About Research</Link>
          <Link to="/admin/login" className="hover:text-purple-400 transition">Admin Portal</Link>
        </div>

        <div className="text-[11px] text-slate-500">
          Final Year B.Tech Cyber Security Project • 2026
        </div>
      </div>
    </footer>
  );
};
