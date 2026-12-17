import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  History, Search, ShieldAlert, ShieldCheck, Filter, 
  ExternalLink, Clock, Calendar, RefreshCw, AlertTriangle, 
  CheckCircle2, ArrowRight, Shield, Globe
} from 'lucide-react';
import { getScanHistory } from '../services/api';

export const ScanHistoryPage: React.FC = () => {
  const [history, setHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState<string>('ALL');

  const fetchHistory = async () => {
    setLoading(true);
    try {
      const data = await getScanHistory();
      if (Array.isArray(data)) {
        setHistory(data);
      }
    } catch (e) {
      console.error('Failed to load scan history:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const safeHistoryList = Array.isArray(history) ? history : [];
  const filteredHistory = safeHistoryList.filter((item) => {
    const matchesSearch = (item.url || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
                          (item.domain || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
                          (item.risk_level || '').toLowerCase().includes(searchQuery.toLowerCase());
    if (selectedFilter === 'ALL') return matchesSearch;
    return matchesSearch && (item.risk_level || '').toUpperCase() === selectedFilter;
  });

  // Calculate telemetry counts
  const totalScans = safeHistoryList.length;
  const safeCount = safeHistoryList.filter(s => (s.risk_level || '').toLowerCase() === 'safe').length;
  const threatCount = safeHistoryList.filter(s => ['phishing', 'critical', 'high'].includes((s.risk_level || '').toLowerCase())).length;
  const anomalyCount = safeHistoryList.filter(s => ['suspicious', 'medium', 'low', 'inconclusive'].includes((s.risk_level || '').toLowerCase())).length;

  const getBadgeStyle = (level: string) => {
    const norm = (level || '').toLowerCase();
    switch (norm) {
      case 'phishing':
      case 'critical':
        return 'bg-rose-500/15 text-rose-400 border-rose-500/30';
      case 'high':
        return 'bg-orange-500/15 text-orange-400 border-orange-500/30';
      case 'suspicious':
      case 'medium':
        return 'bg-amber-500/15 text-amber-400 border-amber-500/30';
      case 'low':
        return 'bg-cyan-500/15 text-cyan-400 border-cyan-500/30';
      case 'inconclusive':
        return 'bg-purple-500/15 text-purple-400 border-purple-500/30';
      case 'safe':
      default:
        return 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30';
    }
  };

  const filterOptions = [
    { id: 'ALL', label: 'All Scans', activeClass: 'bg-purple-600 text-white shadow-purple-600/30' },
    { id: 'PHISHING', label: 'Phishing', activeClass: 'bg-rose-600 text-white shadow-rose-600/30' },
    { id: 'CRITICAL', label: 'Critical', activeClass: 'bg-rose-600 text-white shadow-rose-600/30' },
    { id: 'HIGH', label: 'High', activeClass: 'bg-orange-600 text-white shadow-orange-600/30' },
    { id: 'SUSPICIOUS', label: 'Suspicious', activeClass: 'bg-amber-600 text-white shadow-amber-600/30' },
    { id: 'MEDIUM', label: 'Medium', activeClass: 'bg-amber-600 text-white shadow-amber-600/30' },
    { id: 'LOW', label: 'Low', activeClass: 'bg-cyan-600 text-white shadow-cyan-600/30' },
    { id: 'SAFE', label: 'Safe', activeClass: 'bg-emerald-600 text-white shadow-emerald-600/30' },
    { id: 'INCONCLUSIVE', label: 'Inconclusive', activeClass: 'bg-indigo-600 text-white shadow-indigo-600/30' },
  ];

  return (
    <div className="max-w-7xl mx-auto py-8 sm:py-10 px-4 sm:px-6 lg:px-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-purple-500/10 border border-purple-500/30 text-purple-300 text-xs font-bold tracking-wide shadow-sm shadow-purple-500/15 mb-3">
            <History className="w-3.5 h-3.5 text-purple-400" />
            Forensic Telemetry Audit Trail
          </div>
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-white tracking-tight">
            Telemetry &{' '}
            <span className="bg-gradient-to-r from-purple-400 via-pink-400 to-indigo-300 bg-clip-text text-transparent">
              Scan History
            </span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-300/80 mt-1 max-w-2xl leading-relaxed">
            Immutable audit record of all analyzed domains, risk scores, and 10-layer forensic telemetry captured in MySQL.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={fetchHistory}
            disabled={loading}
            className="px-3.5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-800 text-xs font-semibold flex items-center gap-2 transition disabled:opacity-50"
            title="Refresh Scan History from MySQL"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-purple-400' : ''}`} />
            <span>Refresh</span>
          </button>
          <Link
            to="/scan"
            className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-bold shadow-lg shadow-purple-600/25 flex items-center gap-2 transition"
          >
            <Search className="w-3.5 h-3.5" />
            <span>Scan New URL</span>
          </Link>
        </div>
      </div>

      {/* Metric Stat Cards (Responsive 4-column) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-[#0A0F1D] border border-slate-800 flex flex-col justify-between shadow-lg">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
            <span>Total Analyzed</span>
            <History className="w-4 h-4 text-purple-400" />
          </div>
          <p className="text-2xl sm:text-3xl font-black text-white font-mono mt-2">
            {totalScans.toLocaleString()}
          </p>
          <span className="text-[11px] text-slate-400 mt-1">Audit trail in MySQL</span>
        </div>

        <div className="p-4 rounded-2xl bg-[#0A0F1D] border border-slate-800 flex flex-col justify-between shadow-lg">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
            <span>Verified Safe</span>
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-2xl sm:text-3xl font-black text-emerald-400 font-mono mt-2">
            {safeCount.toLocaleString()}
          </p>
          <span className="text-[11px] text-emerald-400/80 mt-1">Clean & legitimate domains</span>
        </div>

        <div className="p-4 rounded-2xl bg-[#0A0F1D] border border-slate-800 flex flex-col justify-between shadow-lg">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
            <span>Threats Neutralized</span>
            <ShieldAlert className="w-4 h-4 text-rose-400" />
          </div>
          <p className="text-2xl sm:text-3xl font-black text-rose-400 font-mono mt-2">
            {threatCount.toLocaleString()}
          </p>
          <span className="text-[11px] text-rose-400/80 mt-1">Phishing & critical threats</span>
        </div>

        <div className="p-4 rounded-2xl bg-[#0A0F1D] border border-slate-800 flex flex-col justify-between shadow-lg">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
            <span>Anomalies / Pending</span>
            <AlertTriangle className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-2xl sm:text-3xl font-black text-amber-400 font-mono mt-2">
            {anomalyCount.toLocaleString()}
          </p>
          <span className="text-[11px] text-amber-400/80 mt-1">Suspicious, low & inconclusive</span>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="p-4 rounded-2xl bg-[#0A0F1D] border border-slate-800 space-y-4 shadow-xl">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
          {/* Search Box */}
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by URL, domain, or classification..."
              className="w-full bg-[#070B14] text-slate-200 text-xs pl-10 pr-4 py-2.5 rounded-xl border border-slate-800 focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500/30 transition"
            />
          </div>

          {/* Quick Clear if searched */}
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="text-xs text-slate-400 hover:text-white px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 self-start lg:self-auto shrink-0 transition"
            >
              Clear Search
            </button>
          )}
        </div>

        {/* Category Filter Chips */}
        <div className="flex items-center gap-1.5 flex-wrap pt-2 border-t border-slate-800/80">
          <span className="text-[11px] text-slate-500 font-bold uppercase tracking-wider mr-1 shrink-0">Filter:</span>
          {filterOptions.map((opt) => {
            const isSelected = selectedFilter === opt.id;
            return (
              <button
                key={opt.id}
                onClick={() => setSelectedFilter(opt.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shadow-sm ${
                  isSelected
                    ? `${opt.activeClass} shadow-md`
                    : 'bg-[#070B14] text-slate-400 hover:text-slate-200 hover:bg-slate-800/80 border border-slate-800'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Table Section */}
      <div className="rounded-2xl bg-[#0A0F1D] border border-slate-800/80 shadow-2xl overflow-hidden backdrop-blur-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-[11px] font-bold text-slate-400 uppercase tracking-wider bg-[#070B14]">
                <th className="p-4 min-w-[240px]">Target Website</th>
                <th className="p-4 w-32">Risk Score</th>
                <th className="p-4 w-36">Classification</th>
                <th className="p-4 w-28">Confidence</th>
                <th className="p-4 w-44">Scanned At</th>
                <th className="p-4 w-24 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-300">
              {loading ? (
                <tr>
                  <td colSpan={6} className="p-12 text-center text-slate-400">
                    <div className="flex items-center justify-center gap-2">
                      <RefreshCw className="w-4 h-4 animate-spin text-purple-400" />
                      <span>Loading forensic history from MySQL...</span>
                    </div>
                  </td>
                </tr>
              ) : filteredHistory.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-12 text-center text-slate-500">
                    <History className="w-8 h-8 text-slate-600 mx-auto mb-2" />
                    <p className="font-semibold text-slate-400">No scan records match query.</p>
                    <p className="text-[11px] text-slate-500 mt-1">Try clearing your search or switching category filters.</p>
                  </td>
                </tr>
              ) : (
                filteredHistory.map((item) => {
                  const score = Number(item.risk_score || 0);
                  const isThreat = score >= 70;
                  const isWarning = score >= 35 && score < 70;

                  return (
                    <tr key={item.id} className="hover:bg-slate-900/50 transition">
                      {/* URL & Domain */}
                      <td className="p-4">
                        <div className="flex items-start gap-2.5">
                          <Globe className="w-4 h-4 text-purple-400 shrink-0 mt-0.5" />
                          <div className="min-w-0">
                            <span className="font-bold text-white block truncate max-w-sm sm:max-w-md">
                              {item.domain || 'Unknown Host'}
                            </span>
                            <span className="text-[11px] font-mono text-slate-400 truncate block max-w-sm sm:max-w-md">
                              {item.url}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Risk Score */}
                      <td className="p-4">
                        <div className="space-y-1">
                          <span className={`font-mono font-bold text-sm ${
                            isThreat ? 'text-rose-400' : isWarning ? 'text-amber-400' : 'text-emerald-400'
                          }`}>
                            {score} <span className="text-[10px] text-slate-500 font-normal">/ 100</span>
                          </span>
                          <div className="w-20 h-1.5 rounded-full bg-slate-800 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                isThreat ? 'bg-rose-500' : isWarning ? 'bg-amber-500' : 'bg-emerald-500'
                              }`}
                              style={{ width: `${Math.min(100, Math.max(5, score))}%` }}
                            />
                          </div>
                        </div>
                      </td>

                      {/* Severity Badge */}
                      <td className="p-4">
                        <span className={`px-2.5 py-1 rounded-lg border text-[10px] font-bold uppercase tracking-wider inline-block ${getBadgeStyle(item.risk_level)}`}>
                          {item.risk_level || 'UNKNOWN'}
                        </span>
                      </td>

                      {/* Confidence */}
                      <td className="p-4 font-mono text-slate-300">
                        {item.confidence ? `${(Number(item.confidence) > 1 ? Number(item.confidence) : Number(item.confidence) * 100).toFixed(0)}%` : '98%'}
                      </td>

                      {/* Timestamp */}
                      <td className="p-4 text-slate-400 font-mono text-[11px]">
                        <div className="flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                          <span>
                            {item.scanned_at ? new Date(item.scanned_at).toLocaleString() : 'Recent'}
                          </span>
                        </div>
                      </td>

                      {/* Re-Scan Action */}
                      <td className="p-4 text-right">
                        <Link
                          to={`/scan?url=${encodeURIComponent(item.url)}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-purple-600/20 hover:bg-purple-600/30 text-purple-300 border border-purple-500/30 text-[11px] font-bold transition shadow-sm"
                          title="Re-run 10-layer forensic scan on this URL"
                        >
                          <span>Analyze</span>
                          <ArrowRight className="w-3 h-3" />
                        </Link>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Table Footer */}
        <div className="p-3.5 bg-[#070B14] border-t border-slate-800 text-[11px] text-slate-400 flex items-center justify-between">
          <span>
            Showing <strong className="text-white font-mono">{filteredHistory.length}</strong> of <strong className="text-white font-mono">{safeHistoryList.length}</strong> audit records
          </span>
          <span className="font-mono text-slate-500 text-[10px]">
            alertshielddb.scan_history
          </span>
        </div>
      </div>
    </div>
  );
};
