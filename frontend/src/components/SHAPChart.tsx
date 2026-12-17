import React, { useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
  ReferenceLine
} from 'recharts';
import { 
  Sparkles, Globe, Target, ShieldCheck, 
  AlertTriangle, CheckCircle2, Info, ChevronRight, BarChart2 
} from 'lucide-react';

export interface LocalSHAPItem {
  feature: string;
  shap_value: number;
  feature_value: number;
}

export interface GlobalSHAPItem {
  rank?: number;
  feature: string;
  mean_abs_shap: number;
  importance_pct?: number;
}

interface SHAPChartProps {
  data: LocalSHAPItem[];
  globalData?: GlobalSHAPItem[];
}

const FEATURE_METADATA: Record<string, { label: string; desc: string; safeReason: string; phishReason: string }> = {
  num_hyphens_domain: { 
    label: 'Domain Hyphen Count', 
    desc: 'Hyphens in domain body (e.g. paypal-security-update.com)',
    safeReason: 'Zero deceptive hyphens in domain hostname.',
    phishReason: 'Multiple hyphens used to mimic corporate brand names.'
  },
  num_dots: { 
    label: 'URL Dot Count', 
    desc: 'Total periods across URL (used for subdomain masking)',
    safeReason: 'Standard single-dot apex domain structure.',
    phishReason: 'Excess periods used to obscure authentic destination host.'
  },
  num_subdomains: { 
    label: 'Subdomain Depth', 
    desc: 'Count of nested prefixes preceding the registered domain',
    safeReason: 'Apex domain with standard zero/single prefix.',
    phishReason: 'Deep nested subdomains masquerading as trusted portals.'
  },
  suspicious_keyword_count: { 
    label: 'Suspicious Keywords', 
    desc: 'Security terms: login, verify, secure, account, billing, update',
    safeReason: 'No deceptive credential-harvesting keywords found in URL.',
    phishReason: 'Contains urgency or credential keywords designed to deceive.'
  },
  is_https: { 
    label: 'HTTPS Security Protocol', 
    desc: 'Direct TLS encrypted socket connection',
    safeReason: 'Encrypted HTTPS protocol connection active.',
    phishReason: 'Insecure plaintext HTTP transmission without encryption.'
  },
  brand_similarity_score: { 
    label: 'Brand Similarity (Typosquat)', 
    desc: 'Levenshtein distance to protected banking and tech trademarks',
    safeReason: 'No typosquatting similarity to protected brand names.',
    phishReason: 'High visual similarity to trusted brand (credential spoofing).'
  },
  num_digits: { 
    label: 'Numeric Digits in Domain', 
    desc: 'Numbers embedded in the registered domain body',
    safeReason: 'No randomized numeric digits embedded in hostname.',
    phishReason: 'Contains numerical strings typical of automated phishing kits.'
  },
  domain_length: { 
    label: 'Domain Character Length', 
    desc: 'Character length of the registered domain name',
    safeReason: 'Standard concise domain character length.',
    phishReason: 'Excessively long domain designed to push TLD out of view.'
  },
  domain_entropy: { 
    label: 'Domain Character Entropy', 
    desc: 'Shannon randomness of domain characters (DGA detection)',
    safeReason: 'Natural linguistic letter distribution (low randomness).',
    phishReason: 'High character randomness indicative of algorithmically generated domain.'
  },
  num_hyphens: { 
    label: 'Total URL Hyphens', 
    desc: 'Total hyphen count across complete URL string',
    safeReason: 'Clean URL path without excessive hyphen delimiters.',
    phishReason: 'High hyphen density across URL path segments.'
  },
  has_ip_address: { 
    label: 'Raw IP Address Host', 
    desc: 'Direct IP usage bypassing DNS name lookup',
    safeReason: 'Legitimate registered domain hostname used.',
    phishReason: 'Direct IP address host used to bypass domain reputation checks.'
  },
  tld_risk_score: { 
    label: 'TLD Extension Risk', 
    desc: 'Risk profile of top-level domain (.xyz, .tk, .top vs .com, .org)',
    safeReason: 'Standard reputable top-level domain extension.',
    phishReason: 'High-risk or disposable TLD frequently abused for phishing.'
  },
  ssl_cert_age_days: { 
    label: 'SSL Certificate Age', 
    desc: 'Days elapsed since SSL certificate issuance',
    safeReason: 'Well-established SSL certificate with verified lifespan.',
    phishReason: 'Freshly minted SSL certificate under 14 days old.'
  },
  whois_domain_age_days: { 
    label: 'WHOIS Domain Age', 
    desc: 'Days elapsed since original ICANN domain registration',
    safeReason: 'Mature, well-established domain registration history.',
    phishReason: 'Newly registered domain (under 30 days old).'
  },
  vt_malicious_count: { 
    label: 'VirusTotal Detections', 
    desc: 'Blacklist hits across 70+ cybersecurity vendors',
    safeReason: 'Zero antivirus engines flag URL as malicious.',
    phishReason: 'Confirmed malicious hits in global antivirus feeds.'
  },
};

export const getFeatureMeta = (rawFeature: string) => {
  const key = (rawFeature || '').trim().toLowerCase();
  if (FEATURE_METADATA[key]) {
    return FEATURE_METADATA[key];
  }
  const label = key
    .split('_')
    .map(w => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
  return {
    label,
    desc: 'Extracted forensic feature input',
    safeReason: 'Value conforms to verified legitimate patterns.',
    phishReason: 'Value triggered anomaly indicators.'
  };
};

const DEFAULT_GLOBAL_SHAP: GlobalSHAPItem[] = [
  { rank: 1, feature: "num_hyphens_domain", mean_abs_shap: 5.0492, importance_pct: 59.65 },
  { rank: 2, feature: "num_dots", mean_abs_shap: 2.2132, importance_pct: 26.15 },
  { rank: 3, feature: "num_subdomains", mean_abs_shap: 0.5324, importance_pct: 6.29 },
  { rank: 4, feature: "suspicious_keyword_count", mean_abs_shap: 0.1738, importance_pct: 2.05 },
  { rank: 5, feature: "is_https", mean_abs_shap: 0.1248, importance_pct: 1.47 },
  { rank: 6, feature: "brand_similarity_score", mean_abs_shap: 0.1242, importance_pct: 1.47 },
  { rank: 7, feature: "num_digits", mean_abs_shap: 0.1003, importance_pct: 1.19 },
  { rank: 8, feature: "domain_length", mean_abs_shap: 0.0709, importance_pct: 0.84 },
  { rank: 9, feature: "domain_entropy", mean_abs_shap: 0.0341, importance_pct: 0.40 },
  { rank: 10, feature: "num_hyphens", mean_abs_shap: 0.0224, importance_pct: 0.26 }
];

export const SHAPChart: React.FC<SHAPChartProps> = ({ data, globalData }) => {
  const [viewMode, setViewMode] = useState<'local' | 'global'>('local');

  const resolvedGlobal = (globalData && globalData.length > 0) ? globalData : DEFAULT_GLOBAL_SHAP;

  // Process Local Prediction Attribution Data
  const rawLocalItems = (data || []).slice(0, 8);
  const maxLocalAbs = Math.max(...rawLocalItems.map(item => Math.abs(item.shap_value || 0)), 1);
  const localAxisLimit = Math.max(Math.ceil(maxLocalAbs * 1.25 * 10) / 10, 2);

  const localChartData = rawLocalItems.map((item) => {
    const rawVal = Number(item.shap_value || 0);
    const isPos = rawVal > 0;
    const meta = getFeatureMeta(item.feature);

    return {
      name: meta.label,
      rawFeature: item.feature,
      rawShap: rawVal,
      displayShap: isPos ? `+${rawVal.toFixed(3)}` : `${rawVal.toFixed(3)}`,
      absImpact: Math.abs(rawVal),
      isPositive: isPos,
      featureValue: item.feature_value,
      desc: meta.desc,
      explanation: isPos ? meta.phishReason : meta.safeReason
    };
  });

  // Process Global Feature Importance Data
  const globalChartData = resolvedGlobal.slice(0, 8).map((item, idx) => {
    const meta = getFeatureMeta(item.feature);
    const impactVal = Number(item.mean_abs_shap || 0);

    return {
      name: meta.label,
      rawFeature: item.feature,
      impact: impactVal,
      displayImpact: impactVal.toFixed(3),
      importancePct: item.importance_pct || 0,
      rank: item.rank || idx + 1,
      desc: meta.desc
    };
  });

  const maxGlobalVal = Math.max(...globalChartData.map(d => d.impact), 1);
  const globalAxisLimit = Math.ceil(maxGlobalVal * 1.15 * 10) / 10;

  // Custom Tooltip for Local Prediction Attribution
  const LocalTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const entry = payload[0].payload;
      return (
        <div className="bg-[#0A0F1D] border border-slate-700/90 p-4 rounded-xl shadow-2xl backdrop-blur-xl min-w-[300px] text-left z-50 space-y-2.5">
          <div className="flex items-center justify-between gap-3 pb-2 border-b border-slate-800">
            <span className="text-xs font-bold text-white tracking-wide">
              {entry.name}
            </span>
            <span
              className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                entry.isPositive
                  ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                  : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
              }`}
            >
              {entry.isPositive ? 'Increases Risk' : 'Reduces Risk'}
            </span>
          </div>

          <div className="space-y-1.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-400 font-medium">SHAP Impact Value:</span>
              <span className={`font-mono font-black text-sm ${entry.isPositive ? 'text-rose-400' : 'text-emerald-400'}`}>
                {entry.displayShap}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-slate-400 font-medium">Observed Feature Value:</span>
              <span className="font-mono font-bold text-amber-300 text-xs px-2 py-0.5 rounded bg-slate-900 border border-slate-800">
                {String(entry.featureValue)}
              </span>
            </div>

            <div className="pt-2 border-t border-slate-800 text-[11px] leading-relaxed">
              <p className={entry.isPositive ? 'text-rose-300/90' : 'text-emerald-300/90'}>
                {entry.isPositive ? '⚠️ ' : '🛡️ '}
                {entry.explanation}
              </p>
            </div>
          </div>
        </div>
      );
    }
    return null;
  };

  // Custom Tooltip for Global Feature Importance
  const GlobalTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const entry = payload[0].payload;
      return (
        <div className="bg-[#0A0F1D] border border-cyan-500/40 p-4 rounded-xl shadow-2xl backdrop-blur-xl min-w-[290px] text-left z-50 space-y-2.5">
          <div className="flex items-center justify-between gap-3 pb-2 border-b border-slate-800">
            <span className="text-xs font-bold text-white tracking-wide">
              {entry.name}
            </span>
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 uppercase">
              Rank #{entry.rank}
            </span>
          </div>

          <div className="space-y-1.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-400 font-medium">Mean Absolute SHAP:</span>
              <span className="font-mono font-black text-cyan-300 text-sm">
                {entry.impact.toFixed(4)}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-slate-400 font-medium">Attribution Share:</span>
              <span className="font-mono font-bold text-emerald-300 text-xs">
                {entry.importancePct}% of model power
              </span>
            </div>

            <div className="pt-2 border-t border-slate-800 text-[11px] text-slate-300 leading-relaxed">
              <p>🌐 {entry.desc}</p>
            </div>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="rounded-2xl bg-[#0A0F1D] border border-slate-800/80 p-5 sm:p-7 shadow-2xl relative overflow-hidden backdrop-blur-xl space-y-6">
      {/* Top Cyberpunk Neon Accent Line */}
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-purple-500 via-indigo-500 to-cyan-500" />

      {/* Header with Title and Mode Switcher */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-800/80">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <div className="w-8 h-8 rounded-xl bg-purple-500/10 border border-purple-500/30 flex items-center justify-center text-purple-400">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <span className="text-xs text-purple-400 font-bold uppercase tracking-wider">Explainable AI (XAI)</span>
              <h3 className="text-base sm:text-lg font-black text-white tracking-tight">
                {viewMode === 'local' 
                  ? 'Local URL Feature Attribution' 
                  : 'Global Model Feature Importance'}
              </h3>
            </div>
          </div>
          <p className="text-xs text-slate-400 max-w-xl leading-relaxed">
            {viewMode === 'local'
              ? 'Directional force attribution showing how specific features of this URL shifted the AI decision towards Safe (left) or Phishing (right).'
              : 'Overall feature importance ranking across the stratified evaluation dataset benchmark (Mean Absolute SHAP score).'}
          </p>
        </div>

        {/* View Switcher Pills */}
        <div className="flex items-center p-1 bg-[#070B14] rounded-xl border border-slate-800 self-start md:self-auto shrink-0 text-xs">
          <button
            type="button"
            onClick={() => setViewMode('local')}
            className={`px-3.5 py-2 rounded-lg font-bold transition flex items-center gap-2 ${
              viewMode === 'local'
                ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-lg shadow-purple-600/30'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Target className="w-3.5 h-3.5" />
            <span>Local URL Attribution</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('global')}
            className={`px-3.5 py-2 rounded-lg font-bold transition flex items-center gap-2 ${
              viewMode === 'global'
                ? 'bg-gradient-to-r from-cyan-600 to-blue-600 text-white shadow-lg shadow-cyan-600/30'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            <span>Global Feature Importance</span>
          </button>
        </div>
      </div>

      {/* Directional Legend Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs pt-1">
        {viewMode === 'local' ? (
          <div className="flex items-center gap-4 flex-wrap">
            <div className="flex items-center gap-2 px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/30">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-sm shadow-emerald-400/50 shrink-0" />
              <span className="text-emerald-300 font-semibold text-[11px]">
                ← Supports Safe / Legitimate (-SHAP)
              </span>
            </div>
            <div className="flex items-center gap-2 px-2.5 py-1 rounded-lg bg-rose-500/10 border border-rose-500/30">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500 shadow-sm shadow-rose-500/50 shrink-0" />
              <span className="text-rose-300 font-semibold text-[11px]">
                Increases Phishing Risk (+SHAP) →
              </span>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-2 px-2.5 py-1 rounded-lg bg-cyan-500/10 border border-cyan-500/30">
            <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 shadow-sm shadow-cyan-400/50 shrink-0" />
            <span className="text-cyan-300 font-semibold text-[11px]">
              Mean Absolute SHAP Score (Overall Dataset Influence)
            </span>
          </div>
        )}

        <span className="text-[11px] text-slate-500 font-mono hidden sm:inline">
          {viewMode === 'local' ? 'XGBoost TreeExplainer Local Attribution' : 'Stratified N=600 Holdout Benchmark'}
        </span>
      </div>

      {/* Chart Canvas */}
      <div className="h-80 w-full pt-2">
        <ResponsiveContainer width="100%" height="100%">
          {viewMode === 'local' ? (
            <BarChart
              data={localChartData}
              layout="vertical"
              margin={{ top: 10, right: 30, left: 20, bottom: 10 }}
            >
              <defs>
                <linearGradient id="localSafeGrad" x1="1" y1="0" x2="0" y2="0">
                  <stop offset="0%" stopColor="#10B981" />
                  <stop offset="100%" stopColor="#059669" />
                </linearGradient>
                <linearGradient id="localPhishGrad" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#FB7185" />
                  <stop offset="100%" stopColor="#E11D48" />
                </linearGradient>
              </defs>

              <XAxis
                type="number"
                domain={[-localAxisLimit, localAxisLimit]}
                stroke="#475569"
                fontSize={11}
                tickLine={{ stroke: '#334155' }}
                tickFormatter={(val) => (val === 0 ? '0 (Neutral)' : val > 0 ? `+${val}` : `${val}`)}
                tick={{ fill: '#94A3B8', fontFamily: 'Inter, sans-serif' }}
              />

              <YAxis
                dataKey="name"
                type="category"
                stroke="#475569"
                fontSize={12}
                width={190}
                tickLine={false}
                tick={{ fill: '#F1F5F9', fontWeight: 600, fontFamily: 'Inter, sans-serif' }}
              />

              <ReferenceLine x={0} stroke="#64748B" strokeWidth={2} strokeDasharray="3 3" />

              <Tooltip
                cursor={{ fill: 'rgba(255, 255, 255, 0.04)', radius: 6 }}
                content={<LocalTooltip />}
              />

              <Bar dataKey="rawShap" radius={[4, 4, 4, 4]} maxBarSize={20}>
                {localChartData.map((entry, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={entry.isPositive ? 'url(#localPhishGrad)' : 'url(#localSafeGrad)'}
                  />
                ))}
              </Bar>
            </BarChart>
          ) : (
            <BarChart
              data={globalChartData}
              layout="vertical"
              margin={{ top: 10, right: 55, left: 20, bottom: 10 }}
            >
              <defs>
                <linearGradient id="globalShapGrad" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#38BDF8" />
                  <stop offset="100%" stopColor="#0284C7" />
                </linearGradient>
              </defs>

              <XAxis
                type="number"
                domain={[0, globalAxisLimit]}
                stroke="#475569"
                fontSize={11}
                tickLine={{ stroke: '#334155' }}
                tick={{ fill: '#94A3B8', fontFamily: 'Inter, sans-serif' }}
              />

              <YAxis
                dataKey="name"
                type="category"
                stroke="#475569"
                fontSize={12}
                width={190}
                tickLine={false}
                tick={{ fill: '#F1F5F9', fontWeight: 600, fontFamily: 'Inter, sans-serif' }}
              />

              <Tooltip
                cursor={{ fill: 'rgba(255, 255, 255, 0.04)', radius: 6 }}
                content={<GlobalTooltip />}
              />

              <Bar dataKey="impact" radius={[0, 6, 6, 0]} maxBarSize={20}>
                {globalChartData.map((_, index) => (
                  <Cell key={`cell-${index}`} fill="url(#globalShapGrad)" />
                ))}
              </Bar>
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>

      {/* Top Decisive Factors Summary Cards */}
      <div className="pt-2 border-t border-slate-800/80 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-white flex items-center gap-1.5">
            <Info className="w-3.5 h-3.5 text-purple-400" />
            {viewMode === 'local' ? 'Top Decisive Factors for This URL' : 'Top 4 Benchmark Drivers'}
          </span>
          <span className="text-[10px] text-slate-500 font-mono">
            {viewMode === 'local' ? 'Per-prediction XAI reason' : 'Global model attribution'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {(viewMode === 'local' ? localChartData : globalChartData).slice(0, 4).map((item: any, idx: number) => {
            const isLocal = viewMode === 'local';
            const isPos = isLocal ? item.isPositive : false;

            return (
              <div 
                key={idx}
                className={`p-3 rounded-xl border flex flex-col justify-between transition-all ${
                  isLocal
                    ? isPos
                      ? 'bg-rose-950/20 border-rose-500/30 hover:border-rose-500/50'
                      : 'bg-emerald-950/20 border-emerald-500/30 hover:border-emerald-500/50'
                    : 'bg-[#070B14] border-slate-800 hover:border-cyan-500/40'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-bold text-white truncate max-w-[140px]">
                      {item.name}
                    </span>
                    <span className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold ${
                      isLocal
                        ? isPos
                          ? 'bg-rose-500/20 text-rose-300'
                          : 'bg-emerald-500/20 text-emerald-300'
                        : 'bg-cyan-500/20 text-cyan-300'
                    }`}>
                      {isLocal ? item.displayShap : `${item.displayImpact}`}
                    </span>
                  </div>

                  <p className="text-[11px] text-slate-400 leading-relaxed mt-1 line-clamp-2">
                    {isLocal ? item.explanation : item.desc}
                  </p>
                </div>

                {isLocal && (
                  <div className="pt-2 mt-2 border-t border-slate-800/60 flex items-center justify-between text-[10px] text-slate-400 font-mono">
                    <span>Observed:</span>
                    <strong className="text-white">{String(item.featureValue)}</strong>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
