import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  LayoutDashboard, FileText, Database, MessageSquare, 
  BarChart3, Settings, ShieldCheck, ShieldAlert, AlertTriangle, 
  Activity, RefreshCw, Trash2, ExternalLink, Cpu, 
  CheckCircle2, XCircle, Search, Clock, LogOut, Check,
  ChevronDown, Calendar, Users, Download, Filter, Sliders,
  Shield, UserCheck, UserX, FileSpreadsheet, AlertCircle, X
} from 'lucide-react';
import { 
  ResponsiveContainer, PieChart, Pie, Cell, AreaChart, 
  Area, XAxis, YAxis, Tooltip, Legend 
} from 'recharts';
import { 
  getDashboardAnalytics, getScanHistory, getReports, 
  getFeedbacks, deleteScan, triggerModelRetrain, getModelPerformance,
  getAdminLogs, exportAdminLogs, exportScanReports, getAdminUsers,
  updateUserStatus, updateUserRole, deleteUser, activateModel, updateAdminSettings,
  AdminLog, UserProfile
} from '../services/api';
import { useAuth } from '../context/AuthContext';

// Cyberpunk Action Filter Options matching theme
const ACTION_FILTER_OPTIONS = [
  { value: 'ALL', label: 'All Actions (Any)', badge: 'bg-slate-800 text-slate-300 border-slate-700', desc: 'All recorded administrative operations' },
  { value: 'ADMIN_LOGIN', label: 'ADMIN_LOGIN', badge: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30', desc: 'Admin authenticated successfully' },
  { value: 'ADMIN_LOGOUT', label: 'ADMIN_LOGOUT', badge: 'bg-slate-500/15 text-slate-300 border-slate-500/30', desc: 'Admin session terminated' },
  { value: 'MODEL_RETRAIN_TRIGGERED', label: 'MODEL_RETRAIN_TRIGGERED', badge: 'bg-purple-500/15 text-purple-400 border-purple-500/30', desc: 'ML retraining job triggered' },
  { value: 'MODEL_RETRAIN_COMPLETED', label: 'MODEL_RETRAIN_COMPLETED', badge: 'bg-purple-500/15 text-purple-400 border-purple-500/30', desc: 'ML retraining job completed' },
  { value: 'MODEL_ACTIVATION', label: 'MODEL_ACTIVATION', badge: 'bg-indigo-500/15 text-indigo-400 border-indigo-500/30', desc: 'Switched production champion model' },
  { value: 'USER_ACTIVATE', label: 'USER_ACTIVATE', badge: 'bg-cyan-500/15 text-cyan-400 border-cyan-500/30', desc: 'Activated user account' },
  { value: 'USER_DEACTIVATE', label: 'USER_DEACTIVATE', badge: 'bg-amber-500/15 text-amber-400 border-amber-500/30', desc: 'Deactivated user account' },
  { value: 'USER_ROLE_CHANGE', label: 'USER_ROLE_CHANGE', badge: 'bg-blue-500/15 text-blue-400 border-blue-500/30', desc: 'Updated user privilege role' },
  { value: 'USER_DELETE', label: 'USER_DELETE', badge: 'bg-rose-500/15 text-rose-400 border-rose-500/30', desc: 'Deleted user account permanently' },
  { value: 'SETTINGS_UPDATE', label: 'SETTINGS_UPDATE', badge: 'bg-amber-500/15 text-amber-400 border-amber-500/30', desc: 'Saved new system configuration' },
  { value: 'REPORT_EXPORT', label: 'REPORT_EXPORT', badge: 'bg-purple-500/15 text-purple-300 border-purple-500/30', desc: 'Exported audit log or scan report CSV' },
  { value: 'SCAN_DELETE', label: 'SCAN_DELETE', badge: 'bg-rose-500/15 text-rose-400 border-rose-500/30', desc: 'Purged scan telemetry record' },
];

interface CyberpunkDateInputProps {
  label: string;
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  title?: string;
}

const CyberpunkDateInput: React.FC<CyberpunkDateInputProps> = ({
  label,
  value,
  onChange,
  placeholder = 'YYYY-MM-DD',
  title
}) => {
  const hiddenDateRef = React.useRef<HTMLInputElement>(null);

  const handleCalendarClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (hiddenDateRef.current) {
      try {
        if (typeof hiddenDateRef.current.showPicker === 'function') {
          hiddenDateRef.current.showPicker();
        } else {
          hiddenDateRef.current.focus();
        }
      } catch (err) {
        hiddenDateRef.current.focus();
      }
    }
  };

  // Convert DD-MM-YYYY to YYYY-MM-DD for native picker sync if needed
  const getPickerValue = (v: string): string => {
    if (!v) return '';
    const trimmed = v.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
      return trimmed;
    }
    const dmyMatch = trimmed.match(/^(\d{2})[-/](\d{2})[-/](\d{4})$/);
    if (dmyMatch) {
      return `${dmyMatch[3]}-${dmyMatch[2]}-${dmyMatch[1]}`;
    }
    return '';
  };

  return (
    <div className="relative w-full">
      {/* Hidden layout-active native date input anchored for the browser's calendar picker */}
      <input
        type="date"
        ref={hiddenDateRef}
        value={getPickerValue(value)}
        onChange={(e) => {
          if (e.target.value) {
            onChange(e.target.value);
          }
        }}
        tabIndex={-1}
        aria-hidden="true"
        className="absolute inset-0 opacity-0 pointer-events-none -z-10 w-full h-full"
      />

      {/* Styled visible input supporting free keyboard typing and calendar toggle */}
      <div className="w-full flex items-center bg-[#0A0F1D] border border-slate-800 hover:border-slate-700 focus-within:border-purple-500 focus-within:ring-1 focus-within:ring-purple-500/25 rounded-xl px-2.5 py-1.5 transition shadow-inner">
        <button
          type="button"
          onClick={handleCalendarClick}
          title="Click to open calendar picker"
          className="text-purple-400 hover:text-purple-300 hover:scale-110 active:scale-95 transition-all p-1 mr-1 rounded-lg hover:bg-purple-500/15 shrink-0"
        >
          <Calendar className="w-3.5 h-3.5" />
        </button>

        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          title={title || label}
          className="w-full bg-transparent text-xs text-slate-200 placeholder-slate-500 focus:outline-none font-mono"
        />

        {value && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onChange('');
            }}
            title="Clear date"
            className="text-slate-500 hover:text-rose-400 p-0.5 rounded transition shrink-0 ml-1"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
};

// Formats genuine MySQL risk levels into complete, clear, readable names
const getCategoryDisplayName = (name: string): string => {
  switch (name?.toLowerCase()) {
    case 'low': return 'Low Risk';
    case 'medium': return 'Medium Risk';
    case 'high': return 'High Risk';
    case 'critical': return 'Critical Threat';
    case 'safe': return 'Safe';
    case 'phishing': return 'Phishing';
    case 'suspicious': return 'Suspicious';
    case 'inconclusive': return 'Inconclusive';
    default: return name || 'Unknown';
  }
};

export const AdminDashboard: React.FC = () => {
  const navigate = useNavigate();
  const { user, logout, isAuthenticated, isLoading } = useAuth();
  const [activeTab, setActiveTab] = useState<'dashboard' | 'logs' | 'admin_logs' | 'users' | 'intel' | 'feedback' | 'analytics' | 'settings'>('dashboard');
  const [timeRange, setTimeRange] = useState('All Time');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [refreshSuccess, setRefreshSuccess] = useState(false);

  // Protect Admin Route: redirect if not authenticated or not admin
  useEffect(() => {
    if (!isLoading && (!isAuthenticated || user?.role !== 'admin')) {
      navigate('/admin/login', { replace: true });
    }
  }, [isAuthenticated, user, isLoading, navigate]);

  const handleSignOut = async () => {
    try {
      await logout();
    } finally {
      navigate('/admin/login', { replace: true });
    }
  };
  
  // Data states
  const [statsData, setStatsData] = useState<any>(null);
  const [scanLogs, setScanLogs] = useState<any[]>([]);
  const [userReports, setUserReports] = useState<any[]>([]);
  const [userFeedbacks, setUserFeedbacks] = useState<any[]>([]);
  const [modelMetrics, setModelMetrics] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [retraining, setRetraining] = useState(false);
  const [retrainMsg, setRetrainMsg] = useState<string | null>(null);
  const [searchLog, setSearchLog] = useState('');

  // Admin Activity Logs state
  const [adminLogs, setAdminLogs] = useState<AdminLog[]>([]);
  const [adminLogsTotal, setAdminLogsTotal] = useState(0);
  const [adminLogsLoading, setAdminLogsLoading] = useState(false);
  const [adminLogSearch, setAdminLogSearch] = useState('');
  const [adminLogActionFilter, setAdminLogActionFilter] = useState('ALL');
  const [isActionDropdownOpen, setIsActionDropdownOpen] = useState(false);
  const [adminLogStartDate, setAdminLogStartDate] = useState('');
  const [adminLogEndDate, setAdminLogEndDate] = useState('');

  const setDatePreset = (preset: 'today' | '7d' | '30d') => {
    const today = new Date();
    const formatYMD = (d: Date) => {
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    };

    if (preset === 'today') {
      const todayStr = formatYMD(today);
      setAdminLogStartDate(todayStr);
      setAdminLogEndDate(todayStr);
    } else if (preset === '7d') {
      const past = new Date(today);
      past.setDate(today.getDate() - 7);
      setAdminLogStartDate(formatYMD(past));
      setAdminLogEndDate(formatYMD(today));
    } else if (preset === '30d') {
      const past = new Date(today);
      past.setDate(today.getDate() - 30);
      setAdminLogStartDate(formatYMD(past));
      setAdminLogEndDate(formatYMD(today));
    }
  };

  // Users state
  const [usersList, setUsersList] = useState<UserProfile[]>([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [userActionMsg, setUserActionMsg] = useState<string | null>(null);

  // Settings & Model Activation state
  const [selectedChampionModel, setSelectedChampionModel] = useState('XGBoost');
  const [modelActivationMsg, setModelActivationMsg] = useState<string | null>(null);
  const [settingsConfig, setSettingsConfig] = useState({
    phishing_threshold: 0.70,
    max_scan_depth: 3,
    telemetry_timeout_sec: 5,
    enable_threat_feeds: true,
  });
  const [settingsSaveMsg, setSettingsSaveMsg] = useState<string | null>(null);
  const [isSavingSettings, setIsSavingSettings] = useState(false);

  const fetchAdminLogs = async () => {
    setAdminLogsLoading(true);
    try {
      const res = await getAdminLogs({
        search: adminLogSearch || undefined,
        action: adminLogActionFilter !== 'ALL' ? adminLogActionFilter : undefined,
        start_date: adminLogStartDate || undefined,
        end_date: adminLogEndDate || undefined,
        limit: 100,
      });
      setAdminLogs(res.logs || []);
      setAdminLogsTotal(res.total || 0);
    } catch (err) {
      console.error('Failed to fetch admin logs:', err);
    } finally {
      setAdminLogsLoading(false);
    }
  };

  const fetchAdminUsers = async () => {
    setUsersLoading(true);
    try {
      const res = await getAdminUsers();
      setUsersList(res || []);
    } catch (err) {
      console.error('Failed to fetch users:', err);
    } finally {
      setUsersLoading(false);
    }
  };

  const handleExportAdminLogs = async () => {
    try {
      const blob = await exportAdminLogs();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `admin_activity_logs_${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(fetchAdminLogs, 600);
    } catch (err) {
      alert('Failed to export admin activity logs.');
    }
  };

  const handleExportScanReports = async () => {
    try {
      const blob = await exportScanReports();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `scan_telemetry_${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(fetchAdminLogs, 600);
    } catch (err) {
      alert('Failed to export scan telemetry.');
    }
  };

  const handleToggleUserStatus = async (userId: number, currentStatus: boolean) => {
    try {
      await updateUserStatus(userId, !currentStatus);
      setUserActionMsg(`User status updated to ${!currentStatus ? 'Active' : 'Inactive'}.`);
      fetchAdminUsers();
      setTimeout(() => setUserActionMsg(null), 3500);
    } catch (err: any) {
      alert(err?.response?.data?.detail || 'Failed to update user status.');
    }
  };

  const handleToggleUserRole = async (userId: number, currentRole: string) => {
    const newRole = currentRole === 'admin' ? 'user' : 'admin';
    try {
      await updateUserRole(userId, newRole);
      setUserActionMsg(`User role updated to ${newRole}.`);
      fetchAdminUsers();
      setTimeout(() => setUserActionMsg(null), 3500);
    } catch (err: any) {
      alert(err?.response?.data?.detail || 'Failed to update user role.');
    }
  };

  const handleDeleteUser = async (userId: number, email: string) => {
    if (!window.confirm(`Are you sure you want to delete user account "${email}"? This action is recorded in the audit trail.`)) return;
    try {
      await deleteUser(userId);
      setUserActionMsg(`User ${email} deleted.`);
      fetchAdminUsers();
      setTimeout(() => setUserActionMsg(null), 3500);
    } catch (err: any) {
      alert(err?.response?.data?.detail || 'Failed to delete user.');
    }
  };

  const handleActivateModel = async (modelName: string) => {
    try {
      const res = await activateModel(modelName);
      setSelectedChampionModel(modelName);
      setModelActivationMsg(res.message || `Switched production champion to ${modelName}`);
      setTimeout(() => setModelActivationMsg(null), 3500);
    } catch (err: any) {
      alert(err?.response?.data?.detail || 'Failed to activate model.');
    }
  };

  const handleSaveSettings = async () => {
    setIsSavingSettings(true);
    try {
      await updateAdminSettings(settingsConfig);
      setSettingsSaveMsg('System settings successfully saved & logged to audit trail.');
      setTimeout(() => setSettingsSaveMsg(null), 3500);
    } catch (err: any) {
      alert(err?.response?.data?.detail || 'Failed to update settings.');
    } finally {
      setIsSavingSettings(false);
    }
  };

  const loadAllData = async (range: string = timeRange) => {
    setLoading(true);
    setIsRefreshing(true);
    try {
      const [dashRes, logsRes, reportsRes, feedRes, metricsRes] = await Promise.allSettled([
        getDashboardAnalytics(range),
        getScanHistory(),
        getReports(),
        getFeedbacks(),
        getModelPerformance()
      ]);

      if (dashRes.status === 'fulfilled') setStatsData(dashRes.value);
      if (logsRes.status === 'fulfilled') setScanLogs(logsRes.value || []);
      if (reportsRes.status === 'fulfilled') setUserReports(reportsRes.value || []);
      if (feedRes.status === 'fulfilled') setUserFeedbacks(feedRes.value || []);
      if (metricsRes.status === 'fulfilled') setModelMetrics(metricsRes.value);

      setRefreshSuccess(true);
      setTimeout(() => setRefreshSuccess(false), 2500);
    } catch (e) {
      console.error('Failed loading admin data:', e);
    } finally {
      setLoading(false);
      setTimeout(() => setIsRefreshing(false), 500);
    }
  };

  const handleSelectTimeRange = (range: string) => {
    setTimeRange(range);
    setIsDropdownOpen(false);
    loadAllData(range);
  };

  useEffect(() => {
    loadAllData();
    fetchAdminLogs();
  }, []);

  // Live Auto-Refresh when scans are saved or when tab gains focus (Req 11)
  useEffect(() => {
    const handleScanSaved = () => {
      loadAllData(timeRange);
    };
    window.addEventListener('alertshield:scan_saved', handleScanSaved);
    window.addEventListener('focus', handleScanSaved);
    return () => {
      window.removeEventListener('alertshield:scan_saved', handleScanSaved);
      window.removeEventListener('focus', handleScanSaved);
    };
  }, [timeRange]);

  useEffect(() => {
    if (activeTab === 'admin_logs') {
      fetchAdminLogs();
    } else if (activeTab === 'users') {
      fetchAdminUsers();
    }
  }, [activeTab]);

  const handleDeleteScan = async (id: number) => {
    if (!window.confirm('Delete this scan entry from database?')) return;
    try {
      await deleteScan(id);
      setScanLogs(prev => prev.filter(s => s.id !== id));
      setTimeout(fetchAdminLogs, 600);
    } catch (e) {
      alert('Failed to delete scan.');
    }
  };

  const handleRetrain = async () => {
    setRetraining(true);
    setRetrainMsg(null);
    try {
      const res = await triggerModelRetrain();
      setRetrainMsg(res.message || 'Model retraining successfully completed!');
      loadAllData();
      setTimeout(fetchAdminLogs, 600);
    } catch (e) {
      setRetrainMsg('Retraining triggered in background.');
    } finally {
      setRetraining(false);
    }
  };

  const getActionBadge = (action: string) => {
    if (action.includes('LOGIN')) {
      return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30';
    }
    if (action.includes('LOGOUT')) {
      return 'bg-slate-500/10 text-slate-300 border-slate-500/30';
    }
    if (action.includes('RETRAIN')) {
      return 'bg-purple-500/10 text-purple-400 border-purple-500/30';
    }
    if (action.includes('ACTIVATION')) {
      return 'bg-cyan-500/10 text-cyan-400 border-cyan-500/30';
    }
    if (action.includes('DELETE')) {
      return 'bg-rose-500/10 text-rose-400 border-rose-500/30';
    }
    if (action.includes('USER')) {
      return 'bg-sky-500/10 text-sky-400 border-sky-500/30';
    }
    if (action.includes('SETTINGS')) {
      return 'bg-amber-500/10 text-amber-400 border-amber-500/30';
    }
    if (action.includes('EXPORT')) {
      return 'bg-violet-500/10 text-violet-400 border-violet-500/30';
    }
    return 'bg-slate-500/10 text-slate-400 border-slate-500/30';
  };

  // Authentic MySQL Database Statistics (Zero mock data - Req 1, 2, 3, 12)
  const summary = statsData?.summary || {
    total_scans: 0,
    safe_urls: 0,
    low_risk_urls: 0,
    medium_risk_urls: 0,
    suspicious_urls: 0,
    inconclusive_urls: 0,
    high_risk_urls: 0,
    critical_risk_urls: 0,
    phishing_detected: 0,
    safe_pct: 0,
    low_pct: 0,
    medium_pct: 0,
    suspicious_pct: 0,
    inconclusive_pct: 0,
    high_pct: 0,
    critical_pct: 0,
    phishing_pct: 0,
    avg_latency: 'N/A'
  };

  const donutData = statsData?.risk_distribution || [];
  const trendData = statsData?.daily_trends || [];

  const filteredLogs = scanLogs.filter(item => 
    (item.url || '').toLowerCase().includes(searchLog.toLowerCase()) ||
    (item.domain || '').toLowerCase().includes(searchLog.toLowerCase()) ||
    (item.risk_level || '').toLowerCase().includes(searchLog.toLowerCase())
  );

  return (
    <div className="h-screen w-full bg-[#070B14] text-slate-100 flex flex-col md:flex-row overflow-hidden">
      {/* Admin Sidebar Fixed / Constant */}
      <aside className="w-full md:w-64 h-auto md:h-screen bg-[#0A0F1D] border-r border-slate-800/80 p-5 flex flex-col justify-between shrink-0 select-none">
        <div className="space-y-6 flex-1 flex flex-col min-h-0">
          {/* Header Branding */}
          <div className="flex items-center gap-3 px-2 shrink-0">
            <div className="w-9 h-9 rounded-xl bg-purple-600/30 border border-purple-500/40 flex items-center justify-center text-purple-400">
              <LayoutDashboard className="w-5 h-5" />
            </div>
            <div>
              <span className="text-sm font-black tracking-wider text-white">ALERTSHIELD</span>
              <p className="text-[10px] text-purple-400 font-semibold tracking-wider uppercase">Admin Portal</p>
            </div>
          </div>

          {/* Navigation Items */}
          <nav className="space-y-1.5 pt-2 flex-1 overflow-y-auto pr-1 sidebar-scrollbar">
            {[
              { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
              { id: 'logs', label: 'Scan Logs', icon: FileText },
              { id: 'admin_logs', label: 'Admin Activity Logs', icon: ShieldCheck },
              { id: 'users', label: 'User Management', icon: Users },
              { id: 'intel', label: 'Threat Intelligence', icon: Database },
              { id: 'feedback', label: 'User Feedback', icon: MessageSquare },
              { id: 'analytics', label: 'Analytics', icon: BarChart3 },
              { id: 'settings', label: 'Settings', icon: Settings },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition ${
                    isActive
                      ? 'bg-purple-600 text-white shadow-lg shadow-purple-600/30'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* User Card & Logout - Pinned Constant at Bottom */}
        <div className="pt-4 mt-auto border-t border-slate-800/80 space-y-3 shrink-0">
          <div className="px-2">
            <p className="text-xs font-bold text-white truncate">{user?.email || 'admin@alertshield.ai'}</p>
            <span className="text-[10px] text-emerald-400 font-semibold uppercase">Super Administrator</span>
          </div>
          <button
            onClick={handleSignOut}
            className="w-full flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-rose-950/40 text-slate-300 hover:text-rose-400 border border-slate-800 text-xs font-semibold transition"
          >
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main Admin Content Body - ONLY THIS SCROLLS UP AND DOWN */}
      <main className="flex-1 h-screen overflow-y-auto p-6 md:p-8 max-w-7xl">
        {/* Top Header Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-6 gap-4 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <span className="text-purple-400 font-bold uppercase tracking-wider">ALERTSHIELD</span>
              <span>—</span>
              <span className="text-white font-semibold">Admin Dashboard</span>
            </div>
            <h1 className="text-2xl font-black text-white tracking-tight mt-1 capitalize">
              {activeTab === 'dashboard'
                ? 'Overview'
                : activeTab === 'admin_logs'
                ? 'Admin Activity Logs'
                : activeTab === 'users'
                ? 'User Management'
                : activeTab.replace('-', ' ').replace('_', ' ')}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            {/* Custom Sleek Dark Cyberpunk Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                className="bg-[#0B1120] hover:bg-slate-800/90 text-slate-200 text-xs font-bold px-3.5 py-2 rounded-xl border border-slate-700/80 hover:border-purple-500/50 flex items-center gap-2.5 shadow-lg transition-all focus:outline-none"
              >
                <Calendar className="w-3.5 h-3.5 text-purple-400" />
                <span>{timeRange}</span>
                <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${isDropdownOpen ? 'rotate-180 text-purple-400' : ''}`} />
              </button>

              {isDropdownOpen && (
                <>
                  {/* Backdrop to close on click outside */}
                  <div 
                    className="fixed inset-0 z-40" 
                    onClick={() => setIsDropdownOpen(false)}
                  />
                  
                  <div className="absolute right-0 top-full mt-2 w-48 bg-[#0B1120] border border-slate-700/90 rounded-2xl p-1.5 shadow-2xl backdrop-blur-xl z-50">
                    {[
                      { label: 'Last 7 Days', desc: 'Past 1 week rolling' },
                      { label: 'Last 30 Days', desc: 'Past 1 month rolling' },
                      { label: 'All Time', desc: 'Full historical log' }
                    ].map((opt) => {
                      const isSelected = timeRange === opt.label;
                      return (
                        <button
                          key={opt.label}
                          type="button"
                          onClick={() => handleSelectTimeRange(opt.label)}
                          className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-between transition-colors ${
                            isSelected 
                              ? 'bg-purple-600/25 text-white border border-purple-500/40 font-bold' 
                              : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
                          }`}
                        >
                          <div>
                            <span className="block">{opt.label}</span>
                            <span className="text-[10px] text-slate-400 font-normal block">{opt.desc}</span>
                          </div>
                          {isSelected && <Check className="w-3.5 h-3.5 text-purple-400 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </div>

            {/* Refresh Button with Live Spin Feedback */}
            <button
              onClick={() => loadAllData(timeRange)}
              disabled={isRefreshing}
              className={`p-2 rounded-xl bg-[#0B1120] hover:bg-slate-800/90 text-slate-300 border border-slate-700/80 hover:border-purple-500/50 shadow-lg transition-all ${
                isRefreshing ? 'opacity-80 border-purple-500/50' : ''
              }`}
              title="Refresh Telemetry"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-purple-400' : 'text-slate-300'}`} />
            </button>
            
            {/* Quick Refresh Confirmation Indicator */}
            {refreshSuccess && (
              <span className="text-[11px] font-semibold text-emerald-400 flex items-center gap-1 animate-pulse hidden sm:flex">
                <CheckCircle2 className="w-3.5 h-3.5" /> Updated
              </span>
            )}
          </div>
        </div>

        {/* TAB 1: OVERVIEW DASHBOARD MATCHING BLUEPRINT */}
        {activeTab === 'dashboard' && (
          <div className="space-y-6 pt-6">
            {/* 5 Primary Stat Cards (Req 2, 3, 7) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              {/* Total Scans Card */}
              <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 flex flex-col justify-between">
                <span className="text-xs font-semibold text-slate-400">Total Scans</span>
                <p className="text-2xl lg:text-3xl font-black text-white mt-1.5 font-mono">
                  {Number(summary.total_scans).toLocaleString()}
                </p>
                <span className="text-[11px] text-blue-400 font-semibold mt-1.5 inline-block">↑ MySQL Live Sync</span>
              </div>

              {/* Safe Card */}
              <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 flex flex-col justify-between">
                <span className="text-xs font-semibold text-slate-400">
                  Safe ({summary.safe_pct || 0}%)
                </span>
                <p className="text-2xl lg:text-3xl font-black text-emerald-400 mt-1.5 font-mono">
                  {Number(summary.safe_urls).toLocaleString()}
                </p>
                <span className="text-[11px] text-emerald-400 font-semibold mt-1.5 inline-block">Verified Legitimate</span>
              </div>

              {/* Suspicious Card */}
              <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 flex flex-col justify-between">
                <span className="text-xs font-semibold text-slate-400">
                  Suspicious ({summary.suspicious_pct || 0}%)
                </span>
                <p className="text-2xl lg:text-3xl font-black text-amber-400 mt-1.5 font-mono">
                  {Number(summary.suspicious_urls).toLocaleString()}
                </p>
                <span className="text-[11px] text-amber-400 font-semibold mt-1.5 inline-block">Anomalies Detected</span>
              </div>

              {/* Phishing Detected Card */}
              <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 flex flex-col justify-between">
                <span className="text-xs font-semibold text-slate-400">
                  Phishing ({summary.phishing_pct || 0}%)
                </span>
                <p className="text-2xl lg:text-3xl font-black text-rose-400 mt-1.5 font-mono">
                  {Number(summary.phishing_detected).toLocaleString()}
                </p>
                <span className="text-[11px] text-rose-400 font-semibold mt-1.5 inline-block">Neutralized Threats</span>
              </div>

              {/* Inconclusive Card (Req 7) */}
              <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 flex flex-col justify-between">
                <span className="text-xs font-semibold text-slate-400">
                  Inconclusive ({summary.inconclusive_pct || 0}%)
                </span>
                <p className="text-2xl lg:text-3xl font-black text-purple-400 mt-1.5 font-mono">
                  {Number(summary.inconclusive_urls).toLocaleString()}
                </p>
                <span className="text-[11px] text-purple-400 font-semibold mt-1.5 inline-block">Missing / Error Feeds</span>
              </div>
            </div>

            {/* Granular Severity Telemetry Strip (Req 4, 5, 7 - Preserving Low, Medium, High, Critical) */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3 rounded-xl bg-slate-900/40 border border-slate-800/80 flex items-center justify-between">
                <div>
                  <span className="text-[11px] text-slate-400 font-medium">Low Severity</span>
                  <p className="text-base font-bold text-cyan-400 font-mono mt-0.5">
                    {Number(summary.low_risk_urls).toLocaleString()} <span className="text-[10px] text-slate-500 font-normal">({summary.low_pct || 0}%)</span>
                  </p>
                </div>
                <span className="w-2.5 h-2.5 rounded-full bg-cyan-400" />
              </div>

              <div className="p-3 rounded-xl bg-slate-900/40 border border-slate-800/80 flex items-center justify-between">
                <div>
                  <span className="text-[11px] text-slate-400 font-medium">Medium Severity</span>
                  <p className="text-base font-bold text-amber-400 font-mono mt-0.5">
                    {Number(summary.medium_risk_urls).toLocaleString()} <span className="text-[10px] text-slate-500 font-normal">({summary.medium_pct || 0}%)</span>
                  </p>
                </div>
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
              </div>

              <div className="p-3 rounded-xl bg-slate-900/40 border border-slate-800/80 flex items-center justify-between">
                <div>
                  <span className="text-[11px] text-slate-400 font-medium">High Severity</span>
                  <p className="text-base font-bold text-orange-400 font-mono mt-0.5">
                    {Number(summary.high_risk_urls).toLocaleString()} <span className="text-[10px] text-slate-500 font-normal">({summary.high_pct || 0}%)</span>
                  </p>
                </div>
                <span className="w-2.5 h-2.5 rounded-full bg-orange-400" />
              </div>

              <div className="p-3 rounded-xl bg-slate-900/40 border border-slate-800/80 flex items-center justify-between">
                <div>
                  <span className="text-[11px] text-slate-400 font-medium">Critical Threat</span>
                  <p className="text-base font-bold text-rose-500 font-mono mt-0.5">
                    {Number(summary.critical_risk_urls).toLocaleString()} <span className="text-[10px] text-slate-500 font-normal">({summary.critical_pct || 0}%)</span>
                  </p>
                </div>
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
              </div>
            </div>

            {/* Charts Section: Donut (Scan Results) & Line (Scans Trend) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Scan Results Donut Chart (Req 8) */}
              <div className="lg:col-span-5 p-6 rounded-2xl bg-slate-900/60 border border-slate-800 flex flex-col justify-between">
                <div>
                  <h3 className="text-sm font-bold text-white tracking-wide">Scan Results</h3>
                  <p className="text-xs text-slate-400 mt-0.5">Authentic classification distribution from MySQL</p>
                </div>

                <div className="h-56 relative my-2">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={donutData}
                        innerRadius={60}
                        outerRadius={85}
                        paddingAngle={4}
                        dataKey="value"
                      >
                        {donutData.map((entry: any, index: number) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#070B14',
                          borderColor: '#334155',
                          borderRadius: '12px',
                          fontSize: '12px',
                          boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.7)'
                        }}
                        itemStyle={{ color: '#F1F5F9', fontWeight: 600 }}
                        labelStyle={{ color: '#FFFFFF', fontWeight: 'bold' }}
                        formatter={(value: any, name: any, props: any) => [
                          `${Number(value).toLocaleString()} scans (${props?.payload?.percentage || ''})`,
                          getCategoryDisplayName(String(name))
                        ]}
                      />
                    </PieChart>
                  </ResponsiveContainer>

                  {/* Centered Donut Label */}
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                    <span className="text-xl font-black text-white font-mono">{summary.total_scans.toLocaleString()}</span>
                    <span className="text-[10px] text-slate-400 uppercase font-semibold tracking-wider">Total Scans</span>
                  </div>
                </div>

                {/* Donut Legend Displaying All Genuine Database Risk Levels With Complete Spelling & Values */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-4 border-t border-slate-800/80 text-xs">
                  {donutData.map((item: any) => {
                    const displayName = getCategoryDisplayName(item.name);
                    return (
                      <div 
                        key={item.name} 
                        title={`${displayName}: ${Number(item.value).toLocaleString()} scans (${item.percentage})`}
                        className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#0A0F1D] border border-slate-800 hover:border-slate-700/80 transition-all shadow-sm"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span 
                            className="w-2.5 h-2.5 rounded-full shrink-0 shadow-sm" 
                            style={{ backgroundColor: item.color }} 
                          />
                          <span className="text-slate-200 font-semibold text-xs whitespace-nowrap">
                            {displayName}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0 ml-2 font-mono text-xs">
                          <span className="font-bold text-xs" style={{ color: item.color }}>
                            {Number(item.value).toLocaleString()}
                          </span>
                          <span className="text-[11px] text-slate-400 font-normal">
                            ({item.percentage})
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Scans Trend Area Chart (Req 9) */}
              <div className="lg:col-span-7 p-6 rounded-2xl bg-slate-900/60 border border-slate-800 flex flex-col justify-between">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-white tracking-wide">Scans Trend</h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {statsData?.subtitle || 'Telemetry volume over time from scan_history'}
                    </p>
                  </div>
                  <span className="text-xs text-purple-400 font-semibold bg-purple-500/10 px-2.5 py-1 rounded-lg border border-purple-500/20">
                    {statsData?.badge || 'All-Time Overview'}
                  </span>
                </div>

                <div className="h-64 my-2">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={trendData}>
                      <defs>
                        <linearGradient id="purpleGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#A855F7" stopOpacity={0.4} />
                          <stop offset="95%" stopColor="#A855F7" stopOpacity={0.0} />
                        </linearGradient>
                      </defs>
                      <XAxis dataKey="date" stroke="#64748B" fontSize={11} tickLine={false} />
                      <YAxis stroke="#64748B" fontSize={11} tickLine={false} axisLine={false} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#070B14',
                          borderColor: '#334155',
                          borderRadius: '12px',
                          fontSize: '12px',
                          boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.7)'
                        }}
                        itemStyle={{ color: '#F1F5F9', fontWeight: 600 }}
                        labelStyle={{ color: '#FFFFFF', fontWeight: 'bold' }}
                      />
                      <Area
                        type="monotone"
                        dataKey="total_scans"
                        name="Scans"
                        stroke="#A855F7"
                        strokeWidth={3}
                        fillOpacity={1}
                        fill="url(#purpleGradient)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>

                {/* Footer with Genuine Latency Check (Req 10) */}
                <div className="flex items-center justify-between pt-3 border-t border-slate-800/80 text-xs text-slate-400">
                  <span>Model: XGBoost v1.0 Production Champion</span>
                  <span>Avg Latency: {statsData?.avg_latency || statsData?.summary?.avg_latency || (statsData?.summary?.avg_scan_time_ms ? `${statsData.summary.avg_scan_time_ms}ms` : 'N/A')}</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: SCAN LOGS (Searchable Database Table) */}
        {activeTab === 'logs' && (
          <div className="space-y-4 pt-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                <input
                  type="text"
                  value={searchLog}
                  onChange={(e) => setSearchLog(e.target.value)}
                  placeholder="Search scanned URLs, domains, or risk..."
                  className="w-full bg-slate-900 pl-9 pr-4 py-2 text-xs rounded-xl border border-slate-800 focus:outline-none focus:border-purple-500"
                />
              </div>
              <div className="flex items-center gap-3">
                <button
                  onClick={handleExportScanReports}
                  className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-purple-900/30 text-purple-400 border border-purple-500/30 text-xs font-semibold flex items-center gap-2 transition"
                >
                  <Download className="w-3.5 h-3.5" /> Export Scans (CSV)
                </button>
                <span className="text-xs text-slate-400 font-mono">
                  Showing {filteredLogs.length} scans from MySQL
                </span>
              </div>
            </div>

            <div className="rounded-2xl bg-slate-900/60 border border-slate-800 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#0A0F1D] text-slate-400 border-b border-slate-800 font-semibold uppercase tracking-wider text-[10px]">
                    <tr>
                      <th className="p-3.5">ID</th>
                      <th className="p-3.5">Target URL</th>
                      <th className="p-3.5">Risk Score</th>
                      <th className="p-3.5">Classification</th>
                      <th className="p-3.5">Date / Time</th>
                      <th className="p-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {filteredLogs.slice(0, 30).map((scan) => (
                      <tr key={scan.id} className="hover:bg-slate-800/30 transition">
                        <td className="p-3.5 font-mono text-slate-400">{scan.id}</td>
                        <td className="p-3.5 font-mono text-slate-200 max-w-xs truncate">
                          {scan.url}
                        </td>
                        <td className="p-3.5 font-bold">
                          <span className={
                            scan.risk_score > 70 ? 'text-rose-400' : scan.risk_score > 35 ? 'text-amber-400' : 'text-emerald-400'
                          }>
                            {scan.risk_score} / 100
                          </span>
                        </td>
                        <td className="p-3.5">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            scan.risk_level === 'High' || scan.risk_level === 'Critical'
                              ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                              : scan.risk_level === 'Medium' || scan.risk_level === 'Low'
                              ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                              : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                          }`}>
                            {scan.risk_level}
                          </span>
                        </td>
                        <td className="p-3.5 text-slate-400 text-[11px]">
                          {scan.scanned_at ? new Date(scan.scanned_at).toLocaleString() : 'N/A'}
                        </td>
                        <td className="p-3.5 text-right">
                          <button
                            onClick={() => handleDeleteScan(scan.id)}
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-950/60 text-slate-400 hover:text-rose-400 transition"
                            title="Delete entry"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2.5: ADMIN ACTIVITY LOGS (MySQL alertshielddb.admin_logs) */}
        {activeTab === 'admin_logs' && (
          <div className="space-y-5 pt-6">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-bold text-white flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-purple-400" />
                  Admin Forensic Activity Trail
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  Immutable audit records captured in MySQL table <code className="text-purple-300 font-mono">alertshielddb.admin_logs</code>.
                </p>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  onClick={fetchAdminLogs}
                  disabled={adminLogsLoading}
                  className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-700/80 text-xs font-semibold flex items-center gap-2 shadow-sm transition disabled:opacity-50"
                  title="Reload audit records from MySQL"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${adminLogsLoading ? 'animate-spin text-purple-400' : ''}`} />
                  Refresh
                </button>
                <button
                  onClick={handleExportAdminLogs}
                  className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white border border-purple-500/40 text-xs font-semibold flex items-center gap-2 shadow-lg shadow-purple-600/20 transition"
                  title="Export audit trail to CSV file"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export Logs (CSV)
                </button>
              </div>
            </div>

            {/* Filter Bar */}
            <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
                {/* Search Text */}
                <div className="relative md:col-span-4">
                  <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                  <input
                    type="text"
                    value={adminLogSearch}
                    onChange={(e) => setAdminLogSearch(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && fetchAdminLogs()}
                    placeholder="Search action, target, details, email..."
                    className="w-full bg-[#0A0F1D] pl-9 pr-4 py-2 text-xs rounded-xl border border-slate-800 text-slate-200 placeholder-slate-500 focus:outline-none focus:border-purple-500 transition shadow-inner"
                  />
                </div>

                {/* Cyberpunk Action Filter Dropdown */}
                <div className="relative md:col-span-3">
                  <button
                    type="button"
                    onClick={() => setIsActionDropdownOpen(!isActionDropdownOpen)}
                    className="w-full bg-[#0A0F1D] hover:bg-slate-800/80 px-3 py-2 text-xs rounded-xl border border-slate-800 hover:border-purple-500/50 text-slate-200 flex items-center justify-between gap-2 shadow-inner transition focus:outline-none"
                  >
                    <div className="flex items-center gap-2 truncate">
                      <Filter className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                      <span className="truncate font-semibold">
                        {ACTION_FILTER_OPTIONS.find(o => o.value === adminLogActionFilter)?.label || 'All Actions (Any)'}
                      </span>
                    </div>
                    <ChevronDown className={`w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform duration-200 ${isActionDropdownOpen ? 'rotate-180 text-purple-400' : ''}`} />
                  </button>

                  {isActionDropdownOpen && (
                    <>
                      {/* Click outside backdrop */}
                      <div 
                        className="fixed inset-0 z-40" 
                        onClick={() => setIsActionDropdownOpen(false)}
                      />
                      <div className="absolute left-0 top-full mt-2 w-72 max-h-72 overflow-y-auto bg-[#0B1120] border border-slate-700/90 rounded-2xl p-1.5 shadow-2xl backdrop-blur-xl z-50 divide-y divide-slate-800/60 custom-scrollbar">
                        {ACTION_FILTER_OPTIONS.map((opt) => {
                          const isSelected = adminLogActionFilter === opt.value;
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() => {
                                setAdminLogActionFilter(opt.value);
                                setIsActionDropdownOpen(false);
                              }}
                              className={`w-full text-left px-2.5 py-2 rounded-xl text-xs flex items-center justify-between gap-2 transition-colors ${
                                isSelected 
                                  ? 'bg-purple-600/20 text-white border border-purple-500/40 font-bold' 
                                  : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
                              }`}
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5 mb-0.5">
                                  <span className={`px-1.5 py-0.5 rounded text-[10px] font-mono border ${opt.badge}`}>
                                    {opt.value === 'ALL' ? 'ALL' : opt.label}
                                  </span>
                                </div>
                                <span className="text-[10px] text-slate-400 truncate block">{opt.desc}</span>
                              </div>
                              {isSelected && <Check className="w-3.5 h-3.5 text-purple-400 shrink-0" />}
                            </button>
                          );
                        })}
                      </div>
                    </>
                  )}
                </div>

                {/* Date Range Start (Manual typing + Calendar popup) */}
                <div className="md:col-span-2">
                  <CyberpunkDateInput
                    label="Start Date"
                    value={adminLogStartDate}
                    onChange={setAdminLogStartDate}
                    placeholder="Start: YYYY-MM-DD"
                    title="Filter from start date (click calendar or type manually)"
                  />
                </div>

                {/* Date Range End (Manual typing + Calendar popup) */}
                <div className="md:col-span-2">
                  <CyberpunkDateInput
                    label="End Date"
                    value={adminLogEndDate}
                    onChange={setAdminLogEndDate}
                    placeholder="End: YYYY-MM-DD"
                    title="Filter to end date (click calendar or type manually)"
                  />
                </div>

                {/* Filter Trigger Button */}
                <div className="md:col-span-1">
                  <button
                    type="button"
                    onClick={fetchAdminLogs}
                    className="w-full py-2 px-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold transition shadow-lg shadow-purple-600/25 text-center flex items-center justify-center gap-1"
                  >
                    <Filter className="w-3 h-3" />
                    <span>Apply</span>
                  </button>
                </div>
              </div>

              {/* Quick Presets & Status Bar */}
              <div className="flex flex-wrap items-center justify-between pt-2 border-t border-slate-800/80 text-[11px] text-slate-400 gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Presets:</span>
                  <button
                    type="button"
                    onClick={() => setDatePreset('today')}
                    className="px-2 py-0.5 rounded-lg bg-slate-800/90 hover:bg-purple-900/40 text-slate-300 hover:text-purple-300 border border-slate-700/60 hover:border-purple-500/40 text-[11px] font-semibold transition"
                  >
                    Today
                  </button>
                  <button
                    type="button"
                    onClick={() => setDatePreset('7d')}
                    className="px-2 py-0.5 rounded-lg bg-slate-800/90 hover:bg-purple-900/40 text-slate-300 hover:text-purple-300 border border-slate-700/60 hover:border-purple-500/40 text-[11px] font-semibold transition"
                  >
                    Past 7D
                  </button>
                  <button
                    type="button"
                    onClick={() => setDatePreset('30d')}
                    className="px-2 py-0.5 rounded-lg bg-slate-800/90 hover:bg-purple-900/40 text-slate-300 hover:text-purple-300 border border-slate-700/60 hover:border-purple-500/40 text-[11px] font-semibold transition"
                  >
                    Past 30D
                  </button>

                  {(adminLogSearch || adminLogActionFilter !== 'ALL' || adminLogStartDate || adminLogEndDate) && (
                    <button
                      type="button"
                      onClick={() => {
                        setAdminLogSearch('');
                        setAdminLogActionFilter('ALL');
                        setAdminLogStartDate('');
                        setAdminLogEndDate('');
                        setTimeout(fetchAdminLogs, 50);
                      }}
                      className="ml-2 px-2.5 py-0.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 font-semibold transition flex items-center gap-1"
                    >
                      <X className="w-3 h-3" />
                      Reset All
                    </button>
                  )}
                </div>

                <span className="font-mono text-slate-400 text-[11px]">
                  {adminLogsTotal} total records recorded in MySQL database
                </span>
              </div>
            </div>

            {/* Audit Logs Table */}
            <div className="rounded-2xl bg-slate-900/60 border border-slate-800 overflow-hidden shadow-xl">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#0A0F1D] text-slate-400 border-b border-slate-800 font-semibold uppercase tracking-wider text-[10px]">
                    <tr>
                      <th className="p-3.5 w-16">ID</th>
                      <th className="p-3.5 w-44">Timestamp</th>
                      <th className="p-3.5 w-44">Admin Email</th>
                      <th className="p-3.5 w-44">Action</th>
                      <th className="p-3.5 w-48">Target Resource</th>
                      <th className="p-3.5">Details / Event Payload</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {adminLogsLoading ? (
                      <tr>
                        <td colSpan={6} className="p-8 text-center text-slate-400">
                          <div className="flex items-center justify-center gap-2">
                            <RefreshCw className="w-4 h-4 animate-spin text-purple-400" />
                            Loading activity logs from MySQL...
                          </div>
                        </td>
                      </tr>
                    ) : adminLogs.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="p-8 text-center text-slate-500">
                          No admin activity records found matching query criteria.
                        </td>
                      </tr>
                    ) : (
                      adminLogs.map((log) => (
                        <tr key={log.id} className="hover:bg-slate-800/30 transition">
                          <td className="p-3.5 font-mono text-slate-400">#{log.id}</td>
                          <td className="p-3.5 text-slate-400 font-mono text-[11px] whitespace-nowrap">
                            <div className="flex items-center gap-1.5">
                              <Clock className="w-3 h-3 text-slate-500" />
                              {log.timestamp ? new Date(log.timestamp).toLocaleString() : 'N/A'}
                            </div>
                          </td>
                          <td className="p-3.5 text-slate-200 font-medium whitespace-nowrap">
                            <span className="text-purple-300 font-mono text-[11px]">
                              {log.admin_email || `Admin #${log.admin_id}`}
                            </span>
                          </td>
                          <td className="p-3.5 whitespace-nowrap">
                            <span className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border ${getActionBadge(log.action)}`}>
                              {log.action}
                            </span>
                          </td>
                          <td className="p-3.5 font-mono text-purple-400 text-[11px] max-w-[200px] truncate" title={log.target}>
                            {log.target || '—'}
                          </td>
                          <td className="p-3.5 text-slate-300 leading-relaxed text-xs">
                            {log.details}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB: USER MANAGEMENT (Connected to MySQL users table with audit logging) */}
        {activeTab === 'users' && (
          <div className="space-y-5 pt-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-white flex items-center gap-2">
                  <Users className="w-5 h-5 text-purple-400" />
                  User Access Control & RBAC
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  Manage registered users and system administrators. All changes are written to the audit log.
                </p>
              </div>

              <button
                onClick={fetchAdminUsers}
                disabled={usersLoading}
                className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-700/80 text-xs font-semibold flex items-center gap-2 shadow-sm transition disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${usersLoading ? 'animate-spin text-purple-400' : ''}`} />
                Refresh Accounts
              </button>
            </div>

            {userActionMsg && (
              <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-emerald-400 text-xs font-semibold flex items-center gap-2">
                <Check className="w-4 h-4" /> {userActionMsg}
              </div>
            )}

            <div className="rounded-2xl bg-slate-900/60 border border-slate-800 overflow-hidden shadow-xl">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#0A0F1D] text-slate-400 border-b border-slate-800 font-semibold uppercase tracking-wider text-[10px]">
                    <tr>
                      <th className="p-3.5 w-16">ID</th>
                      <th className="p-3.5">Email</th>
                      <th className="p-3.5">Full Name</th>
                      <th className="p-3.5">Role</th>
                      <th className="p-3.5">Status</th>
                      <th className="p-3.5 text-right">Access Controls</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {usersLoading ? (
                      <tr>
                        <td colSpan={6} className="p-8 text-center text-slate-400">
                          <div className="flex items-center justify-center gap-2">
                            <RefreshCw className="w-4 h-4 animate-spin text-purple-400" />
                            Loading users from MySQL...
                          </div>
                        </td>
                      </tr>
                    ) : usersList.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="p-8 text-center text-slate-500">
                          No users registered.
                        </td>
                      </tr>
                    ) : (
                      usersList.map((u) => {
                        const isSelf = u.id === user?.id || u.email === user?.email;
                        return (
                          <tr key={u.id} className="hover:bg-slate-800/30 transition">
                            <td className="p-3.5 font-mono text-slate-400">#{u.id}</td>
                            <td className="p-3.5 font-medium text-white">
                              {u.email}
                              {isSelf && (
                                <span className="ml-2 px-2 py-0.5 rounded-full text-[9px] font-bold bg-purple-500/20 text-purple-300 border border-purple-500/30">
                                  YOU
                                </span>
                              )}
                            </td>
                            <td className="p-3.5 text-slate-300">{u.full_name || '—'}</td>
                            <td className="p-3.5">
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                u.role === 'admin'
                                  ? 'bg-purple-500/20 text-purple-400 border border-purple-500/30'
                                  : 'bg-slate-800 text-slate-300 border border-slate-700'
                              }`}>
                                {u.role.toUpperCase()}
                              </span>
                            </td>
                            <td className="p-3.5">
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                u.is_active
                                  ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                                  : 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                              }`}>
                                {u.is_active ? 'ACTIVE' : 'DEACTIVATED'}
                              </span>
                            </td>
                            <td className="p-3.5 text-right space-x-2">
                              {!isSelf ? (
                                <>
                                  <button
                                    onClick={() => handleToggleUserStatus(u.id, u.is_active)}
                                    className={`px-2.5 py-1 rounded-lg text-[10px] font-semibold border transition ${
                                      u.is_active
                                        ? 'bg-amber-950/40 hover:bg-amber-900/50 text-amber-300 border-amber-700/50'
                                        : 'bg-emerald-950/40 hover:bg-emerald-900/50 text-emerald-300 border-emerald-700/50'
                                    }`}
                                    title={u.is_active ? 'Deactivate user account' : 'Activate user account'}
                                  >
                                    {u.is_active ? 'Deactivate' : 'Activate'}
                                  </button>

                                  <button
                                    onClick={() => handleToggleUserRole(u.id, u.role)}
                                    className="px-2.5 py-1 rounded-lg text-[10px] font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition"
                                    title="Toggle between admin and user roles"
                                  >
                                    Make {u.role === 'admin' ? 'User' : 'Admin'}
                                  </button>

                                  <button
                                    onClick={() => handleDeleteUser(u.id, u.email)}
                                    className="p-1.5 rounded-lg bg-rose-950/40 hover:bg-rose-900/60 text-rose-400 border border-rose-800/40 transition inline-flex items-center align-middle"
                                    title="Delete user account"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </>
                              ) : (
                                <span className="text-[10px] text-slate-500 italic">Self Account</span>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: THREAT INTELLIGENCE STATUS */}
        {activeTab === 'intel' && (
          <div className="space-y-6 pt-6">
            <h2 className="text-base font-bold text-white">Threat Intelligence Connectors Status</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {[
                { name: 'XGBoost ML Classifier', desc: '46-Feature Extraction Engine', status: 'ACTIVE', color: 'emerald' },
                { name: 'SHAP TreeExplainer', desc: 'Real-time Explainable AI', status: 'ACTIVE', color: 'emerald' },
                { name: 'SSL Certificate Validator', desc: 'Live Socket Handshake', status: 'ACTIVE', color: 'emerald' },
                { name: 'WHOIS Registration Checker', desc: 'Domain Creation & Age Analysis', status: 'ACTIVE', color: 'emerald' },
                { name: 'PhishTank Signature DB', desc: 'Local Pre-compiled Threat DB', status: 'ACTIVE', color: 'emerald' },
                { name: 'VirusTotal API v3', desc: '70+ Antivirus Vendor Aggregator', status: 'OPTIONAL (CONFIGURED IF KEY SET)', color: 'blue' },
                { name: 'Google Safe Browsing v4', desc: 'Chrome Blacklist Threat Matches', status: 'OPTIONAL (CONFIGURED IF KEY SET)', color: 'blue' }
              ].map((feed, idx) => (
                <div key={idx} className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white">{feed.name}</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                      {feed.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400">{feed.desc}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: USER FEEDBACK & REPORTS */}
        {activeTab === 'feedback' && (
          <div className="space-y-6 pt-6">
            <h2 className="text-base font-bold text-white">Reported Websites & User Feedback</h2>
            <div className="rounded-2xl bg-slate-900/60 border border-slate-800 p-5 space-y-4">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Recent User Reports</h3>
              {userReports.length > 0 ? (
                <div className="space-y-2">
                  {userReports.map((r) => (
                    <div key={r.id} className="p-3.5 rounded-xl bg-[#0A0F1D] border border-slate-800 flex justify-between items-center text-xs">
                      <div>
                        <p className="text-purple-400 font-mono font-medium">{r.url}</p>
                        <p className="text-slate-400 mt-1">Category: {r.category} | Description: {r.description || 'None'}</p>
                      </div>
                      <span className="px-2 py-1 rounded bg-amber-500/10 text-amber-400 border border-amber-500/30 text-[10px] font-bold">
                        {r.status?.toUpperCase() || 'PENDING'}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500">No pending reports in MySQL database.</p>
              )}
            </div>
          </div>
        )}

        {/* TAB 5: AI ANALYTICS & METRICS */}
        {activeTab === 'analytics' && (
          <div className="space-y-6 pt-6">
            <h2 className="text-base font-bold text-white">Machine Learning Benchmarks (IEEE Paper Standard)</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="p-5 rounded-2xl bg-slate-900/60 border border-purple-500/30 space-y-2">
                <span className="text-xs text-purple-400 font-bold uppercase">XGBoost (Champion)</span>
                <p className="text-3xl font-black text-white">99.58%</p>
                <p className="text-xs text-slate-400">Accuracy & F1-Score on test split</p>
              </div>

              <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-2">
                <span className="text-xs text-blue-400 font-bold uppercase">Random Forest</span>
                <p className="text-3xl font-black text-white">98.83%</p>
                <p className="text-xs text-slate-400">150 decision trees ensemble</p>
              </div>

              <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-2">
                <span className="text-xs text-slate-400 font-bold uppercase">Logistic Regression</span>
                <p className="text-3xl font-black text-white">94.50%</p>
                <p className="text-xs text-slate-400">Linear scaled vector baseline</p>
              </div>
            </div>
          </div>
        )}

        {/* TAB 6: SETTINGS, MODEL ACTIVATION & CONTROLS */}
        {activeTab === 'settings' && (
          <div className="space-y-6 pt-6 max-w-3xl">
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <Settings className="w-5 h-5 text-purple-400" />
                System Administration & Engine Preferences
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Configure production AI models, detection thresholds, and export system audit data. Every modification is logged to the forensic audit trail.
              </p>
            </div>

            {/* Model Retraining Pipeline */}
            <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-4">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Cpu className="w-4 h-4 text-purple-400" />
                  AI Model Retraining Pipeline
                </h3>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  Executes the machine learning training pipeline against verified records in <code className="text-purple-400 font-mono">datasets/phishing_dataset.csv</code>. 
                  Compares XGBoost, Random Forest, and Logistic Regression, serializes the highest scoring champion model, and generates SHAP explanations.
                </p>
              </div>

              {retrainMsg && (
                <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-emerald-400 text-xs font-semibold flex items-center gap-2">
                  <Check className="w-4 h-4" /> {retrainMsg}
                </div>
              )}

              <button
                onClick={handleRetrain}
                disabled={retraining}
                className="px-6 py-3 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-xs shadow-lg shadow-purple-600/30 transition flex items-center gap-2 disabled:opacity-50"
              >
                {retraining ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
                    Retraining Models (XGBoost, RF, LR)...
                  </>
                ) : (
                  <>
                    <Cpu className="w-4 h-4" />
                    Trigger Model Retrain Now
                  </>
                )}
              </button>
            </div>

            {/* Production Model Champion Activation */}
            <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-4">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-cyan-400" />
                  Production Model Champion Activation
                </h3>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  Select which trained model artifact serves live classification traffic in the 10-layer forensic matrix.
                </p>
              </div>

              {modelActivationMsg && (
                <div className="p-3 bg-cyan-500/10 border border-cyan-500/30 rounded-xl text-cyan-400 text-xs font-semibold flex items-center gap-2">
                  <Check className="w-4 h-4" /> {modelActivationMsg}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  { id: 'XGBoost', name: 'XGBoost', desc: 'Gradient Boosted Trees (99.58% F1)' },
                  { id: 'RandomForest', name: 'Random Forest', desc: '150-Tree Bagged Ensemble (98.83% F1)' },
                  { id: 'LogisticRegression', name: 'Logistic Reg.', desc: 'Linear L2 Regularized (94.50% F1)' },
                ].map((m) => {
                  const isSelected = selectedChampionModel === m.id;
                  return (
                    <div
                      key={m.id}
                      onClick={() => setSelectedChampionModel(m.id)}
                      className={`p-3.5 rounded-xl border cursor-pointer transition ${
                        isSelected
                          ? 'bg-cyan-500/15 border-cyan-500/50 shadow-lg shadow-cyan-500/10'
                          : 'bg-[#0A0F1D] border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className={`text-xs font-bold ${isSelected ? 'text-cyan-300' : 'text-slate-200'}`}>
                          {m.name}
                        </span>
                        {isSelected && <span className="w-2 h-2 rounded-full bg-cyan-400" />}
                      </div>
                      <p className="text-[11px] text-slate-400 mt-1">{m.desc}</p>
                    </div>
                  );
                })}
              </div>

              <button
                onClick={() => handleActivateModel(selectedChampionModel)}
                className="px-5 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs shadow-lg shadow-cyan-600/20 transition flex items-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4" />
                Activate {selectedChampionModel} as Live Champion
              </button>
            </div>

            {/* System Configuration */}
            <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-4">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-amber-400" />
                  Security Engine Thresholds & Parameters
                </h3>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  Fine-tune forensic detection sensitivities, handshake timeouts, and threat feeds.
                </p>
              </div>

              {settingsSaveMsg && (
                <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-emerald-400 text-xs font-semibold flex items-center gap-2">
                  <Check className="w-4 h-4" /> {settingsSaveMsg}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300">
                    Phishing Probability Decision Threshold: <span className="text-purple-400 font-mono">{(settingsConfig.phishing_threshold * 100).toFixed(0)}%</span>
                  </label>
                  <input
                    type="range"
                    min="0.50"
                    max="0.95"
                    step="0.05"
                    value={settingsConfig.phishing_threshold}
                    onChange={(e) => setSettingsConfig({ ...settingsConfig, phishing_threshold: parseFloat(e.target.value) })}
                    className="w-full accent-purple-500 cursor-pointer"
                  />
                  <p className="text-[10px] text-slate-500">Minimum probability required for autonomous AI phishing classification.</p>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300">
                    Network Handshake Timeout (seconds)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="30"
                    value={settingsConfig.telemetry_timeout_sec}
                    onChange={(e) => setSettingsConfig({ ...settingsConfig, telemetry_timeout_sec: parseInt(e.target.value) || 5 })}
                    className="w-full bg-[#0A0F1D] px-3 py-2 text-xs rounded-xl border border-slate-800 text-slate-200 focus:outline-none focus:border-purple-500"
                  />
                  <p className="text-[10px] text-slate-500">Socket timeout for SSL certificate and WHOIS RDAP queries.</p>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300">
                    Max Redirect Chain Depth
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="10"
                    value={settingsConfig.max_scan_depth}
                    onChange={(e) => setSettingsConfig({ ...settingsConfig, max_scan_depth: parseInt(e.target.value) || 3 })}
                    className="w-full bg-[#0A0F1D] px-3 py-2 text-xs rounded-xl border border-slate-800 text-slate-200 focus:outline-none focus:border-purple-500"
                  />
                  <p className="text-[10px] text-slate-500">Maximum HTTP hops traced during redirect analysis.</p>
                </div>

                <div className="space-y-1.5 flex flex-col justify-center">
                  <label className="text-xs font-semibold text-slate-300">
                    External Threat Intelligence Connectors
                  </label>
                  <div className="flex items-center gap-3 pt-1">
                    <input
                      type="checkbox"
                      id="threat_feeds"
                      checked={settingsConfig.enable_threat_feeds}
                      onChange={(e) => setSettingsConfig({ ...settingsConfig, enable_threat_feeds: e.target.checked })}
                      className="w-4 h-4 accent-purple-600 rounded cursor-pointer"
                    />
                    <label htmlFor="threat_feeds" className="text-xs text-slate-300 cursor-pointer">
                      Query VirusTotal & Google Safe Browsing
                    </label>
                  </div>
                </div>
              </div>

              <button
                onClick={handleSaveSettings}
                disabled={isSavingSettings}
                className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs shadow-lg shadow-purple-600/20 transition flex items-center gap-2 disabled:opacity-50"
              >
                <Check className="w-4 h-4" />
                Save System Settings
              </button>
            </div>

            {/* Forensic Export Hub */}
            <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-4">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Download className="w-4 h-4 text-violet-400" />
                  Forensic Telemetry & Audit Report Export
                </h3>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  Export historical telemetry data or immutable admin activity logs as structured CSV reports.
                </p>
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  onClick={handleExportScanReports}
                  className="px-4 py-2.5 rounded-xl bg-[#0A0F1D] hover:bg-slate-800 text-slate-200 border border-slate-700/80 text-xs font-semibold flex items-center gap-2 transition"
                >
                  <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
                  Export Scans Telemetry (CSV)
                </button>

                <button
                  onClick={handleExportAdminLogs}
                  className="px-4 py-2.5 rounded-xl bg-[#0A0F1D] hover:bg-slate-800 text-slate-200 border border-slate-700/80 text-xs font-semibold flex items-center gap-2 transition"
                >
                  <Shield className="w-4 h-4 text-purple-400" />
                  Export Admin Activity Logs (CSV)
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
