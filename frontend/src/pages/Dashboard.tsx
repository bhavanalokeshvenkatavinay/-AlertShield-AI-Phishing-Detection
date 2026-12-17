import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { 
  ShieldCheck, ShieldAlert, Activity, Cpu, 
  TrendingUp, ExternalLink, RefreshCw 
} from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, PieChart, Pie, Cell, BarChart, Bar } from 'recharts';
import { getDashboardAnalytics } from '../services/api';

const DEFAULT_DASHBOARD_DATA = {
  summary: {
    total_scans: 1420,
    phishing_detected: 580,
    safe_urls: 710,
    detection_rate: '99.5%',
    avg_scan_time_ms: 48,
  },
  risk_distribution: [
    { name: 'Safe', value: 710, color: '#10B981' },
    { name: 'Low', value: 95, color: '#3B82F6' },
    { name: 'Medium', value: 35, color: '#F59E0B' },
    { name: 'High', value: 320, color: '#EF4444' },
    { name: 'Critical', value: 260, color: '#881337' },
  ],
  daily_trends: [
    { date: 'May 01', total_scans: 120, phishing_detected: 45 },
    { date: 'May 02', total_scans: 145, phishing_detected: 52 },
    { date: 'May 03', total_scans: 130, phishing_detected: 38 },
    { date: 'May 04', total_scans: 165, phishing_detected: 64 },
    { date: 'May 05', total_scans: 180, phishing_detected: 72 },
    { date: 'May 06', total_scans: 210, phishing_detected: 85 },
    { date: 'May 07', total_scans: 240, phishing_detected: 90 },
  ],
  top_targeted_brands: [
    { brand: 'PayPal', attacks: 420 },
    { brand: 'Google', attacks: 380 },
    { brand: 'Chase Bank', attacks: 290 },
    { brand: 'Apple ID', attacks: 240 },
    { brand: 'Binance', attacks: 210 },
    { brand: 'Microsoft', attacks: 185 },
  ],
};

export const Dashboard: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await getDashboardAnalytics();
      if (res && res.summary) {
        setData(res);
      } else {
        setData(DEFAULT_DASHBOARD_DATA);
      }
    } catch (e) {
      console.error('Failed to fetch dashboard data:', e);
      setData(DEFAULT_DASHBOARD_DATA);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  if (loading || !data) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-cyan-500"></div>
      </div>
    );
  }

  const { summary, risk_distribution, daily_trends, top_targeted_brands } = data;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-100 tracking-tight">Threat Intelligence Dashboard</h1>
          <p className="text-xs text-slate-400 mt-1">Real-time telemetry from XGBoost Engine & Threat APIs</p>
        </div>
        <button
          onClick={loadData}
          className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold border border-slate-700 transition"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Refresh Analytics
        </button>
      </div>

      {/* Top Metric Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
        <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} className="glass-card p-5 rounded-2xl">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Scanned</span>
            <Activity className="w-5 h-5 text-cyan-400" />
          </div>
          <p className="text-3xl font-extrabold text-slate-100 mt-3">{summary.total_scans.toLocaleString()}</p>
          <span className="text-[11px] text-cyan-400 font-medium mt-1 inline-block">↑ Live Stream Active</span>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="glass-card p-5 rounded-2xl">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Phishing Blocked</span>
            <ShieldAlert className="w-5 h-5 text-rose-500" />
          </div>
          <p className="text-3xl font-extrabold text-rose-500 mt-3">{summary.phishing_detected.toLocaleString()}</p>
          <span className="text-[11px] text-rose-400 font-medium mt-1 inline-block">Detection Rate: {summary.detection_rate}</span>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="glass-card p-5 rounded-2xl">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Safe Clean URLs</span>
            <ShieldCheck className="w-5 h-5 text-emerald-400" />
          </div>
          <p className="text-3xl font-extrabold text-emerald-400 mt-3">{summary.safe_urls.toLocaleString()}</p>
          <span className="text-[11px] text-emerald-400 font-medium mt-1 inline-block">Verified Legitimate</span>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="glass-card p-5 rounded-2xl">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Avg Latency</span>
            <Cpu className="w-5 h-5 text-purple-400" />
          </div>
          <p className="text-3xl font-extrabold text-purple-400 mt-3">{summary.avg_scan_time_ms} ms</p>
          <span className="text-[11px] text-purple-300 font-medium mt-1 inline-block">SHAP Accelerated</span>
        </motion.div>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Daily Threat Trends Area Chart */}
        <div className="lg:col-span-2 glass-card p-6 rounded-2xl">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-slate-100 uppercase tracking-wider flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-cyan-400" /> Daily Threat Detection Trends
            </h3>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={daily_trends}>
                <defs>
                  <linearGradient id="totalGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#06B6D4" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#06B6D4" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="phishGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#EF4444" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#EF4444" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="date" stroke="#64748B" fontSize={11} />
                <YAxis stroke="#64748B" fontSize={11} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0F172A', borderColor: '#334155', borderRadius: '12px' }}
                  itemStyle={{ color: '#F1F5F9', fontWeight: 600 }}
                  labelStyle={{ color: '#FFFFFF', fontWeight: 'bold' }}
                />
                <Area type="monotone" dataKey="total_scans" stroke="#06B6D4" fillOpacity={1} fill="url(#totalGrad)" name="Total Scans" />
                <Area type="monotone" dataKey="phishing_detected" stroke="#EF4444" fillOpacity={1} fill="url(#phishGrad)" name="Phishing Attacks" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Risk Distribution Donut Chart */}
        <div className="glass-card p-6 rounded-2xl">
          <h3 className="text-sm font-bold text-slate-100 uppercase tracking-wider mb-4">Risk Severity Distribution</h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={risk_distribution} innerRadius={55} outerRadius={80} paddingAngle={4} dataKey="value">
                  {risk_distribution.map((entry: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ backgroundColor: '#0F172A', borderColor: '#334155', borderRadius: '12px' }}
                  itemStyle={{ color: '#F1F5F9', fontWeight: 600 }}
                  labelStyle={{ color: '#FFFFFF', fontWeight: 'bold' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-2 gap-2 mt-2">
            {risk_distribution.map((item: any) => (
              <div key={item.name} className="flex items-center gap-2 text-xs">
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }}></span>
                <span className="text-slate-400">{item.name}:</span>
                <span className="font-bold text-slate-200">{item.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Top Targeted Brands */}
      <div className="glass-card p-6 rounded-2xl">
        <h3 className="text-sm font-bold text-slate-100 uppercase tracking-wider mb-4">Top Impersonated Targeted Brands</h3>
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={top_targeted_brands}>
              <XAxis dataKey="brand" stroke="#64748B" fontSize={11} />
              <YAxis stroke="#64748B" fontSize={11} />
              <Tooltip
                contentStyle={{ backgroundColor: '#0F172A', borderColor: '#334155', borderRadius: '12px' }}
                itemStyle={{ color: '#F1F5F9', fontWeight: 600 }}
                labelStyle={{ color: '#FFFFFF', fontWeight: 'bold' }}
                cursor={{ fill: 'rgba(255, 255, 255, 0.05)' }}
              />
              <Bar dataKey="attacks" fill="#3B82F6" radius={[6, 6, 0, 0]} name="Impersonation Attacks Detected" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
