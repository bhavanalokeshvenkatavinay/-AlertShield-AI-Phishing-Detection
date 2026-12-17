import React from 'react';
import { Database, ShieldCheck, Globe, Lock, Cpu, Server, CheckCircle2 } from 'lucide-react';

export const ThreatIntelPage: React.FC = () => {
  const intelSources = [
    {
      name: 'VirusTotal API v3',
      provider: 'Google / Chronicle Security',
      role: 'Global Antivirus Aggregator',
      description: 'Scans URLs across 70+ antivirus and cybersecurity engines including Kaspersky, Bitdefender, Sophos, and Microsoft Defender.',
      features: ['Multiscan positive engine ratio', 'Malicious & suspicious counts', 'Historical threat categories']
    },
    {
      name: 'Google Safe Browsing v4',
      provider: 'Google Security Team',
      role: 'Browser Blacklist Feed',
      description: 'Powers security warnings in Google Chrome, Mozilla Firefox, and Apple Safari. Identifies unsafe websites and social engineering attacks.',
      features: ['Social engineering detection', 'Malware distribution identification', 'Real-time blacklist matching']
    },
    {
      name: 'PhishTank & OpenPhish',
      provider: 'Community & Open Threat Exchange',
      role: 'Crowdsourced Phishing DB',
      description: 'Maintains live feeds of verified active phishing URLs submitted and verified by the global cybersecurity community.',
      features: ['Instant zero-hour phishing signatures', 'Targeted brand identification', 'Community verified feeds']
    },
    {
      name: 'Live SSL/TLS Socket Handshake',
      provider: 'Direct Socket Connection (Port 443)',
      role: 'Cryptographic Certificate Verification',
      description: 'Performs direct TLS handshake with the domain to verify SSL certificate validity, issuer authority (CA), and expiration days.',
      features: ['Certificate authority inspection', 'Expiry date calculation', 'Self-signed & expired cert alerts']
    },
    {
      name: 'WHOIS Protocol Inspection',
      provider: 'ICANN / Regional Internet Registries',
      role: 'Domain Registration Intelligence',
      description: 'Queries WHOIS databases to evaluate domain age and registration duration. 90%+ of phishing domains are under 30 days old.',
      features: ['Domain creation age in days', 'Registrar identification', 'Newly registered domain risk scoring']
    }
  ];

  return (
    <div className="max-w-6xl mx-auto py-8 px-4 sm:px-6 space-y-10">
      <div>
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-500/10 border border-blue-500/30 text-blue-300 text-xs font-bold tracking-wide mb-3">
          <Database className="w-3.5 h-3.5 text-blue-400" />
          Threat Intelligence Architecture
        </div>
        <h1 className="text-3xl font-black text-white tracking-tight">Multi-Source Threat Intelligence</h1>
        <p className="text-sm text-slate-300/90 mt-2 max-w-2xl leading-relaxed">
          AlertShield combines machine learning with the world's most authoritative threat databases, providing multi-layered defense against deceptive websites.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {intelSources.map((source, idx) => (
          <div key={idx} className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-lg font-bold text-white tracking-tight">{source.name}</h3>
                <span className="text-xs text-purple-400 font-semibold">{source.provider}</span>
              </div>
              <span className="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-300 text-[10px] font-bold uppercase tracking-wider border border-slate-700">
                {source.role}
              </span>
            </div>

            <p className="text-xs text-slate-400 leading-relaxed">{source.description}</p>

            <div className="space-y-1.5 pt-2 border-t border-slate-800/80">
              {source.features.map((feat, fIdx) => (
                <div key={fIdx} className="flex items-center gap-2 text-xs text-slate-300">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>{feat}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
