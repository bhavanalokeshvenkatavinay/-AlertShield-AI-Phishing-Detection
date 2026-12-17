import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { 
  ShieldAlert, LayoutDashboard, Search, History, 
  BarChart3, AlertTriangle, Cpu, LogOut, LogIn, UserCheck 
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const Sidebar: React.FC = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  const coreNavItems = [
    { to: '/', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/scan', label: 'Scan URL Sandbox', icon: Search },
    { to: '/history', label: 'Scan History', icon: History },
    { to: '/analytics', label: 'AI Analytics & Models', icon: BarChart3 },
    { to: '/reports', label: 'Threat Reports', icon: AlertTriangle },
  ];

  return (
    <aside className="w-64 glass-panel border-r border-slate-800 flex flex-col justify-between p-4 h-screen sticky top-0 shrink-0 overflow-y-auto sidebar-scrollbar">
      <div>
        <div className="flex items-center gap-3 px-3 py-4 border-b border-slate-800 mb-6">
          <div className="p-2 bg-cyan-500/10 rounded-xl border border-cyan-500/30 text-cyan-400">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <div>
            <h1 className="font-extrabold text-lg tracking-wider text-slate-100">ALERTSHIELD</h1>
            <p className="text-[10px] text-cyan-400 font-semibold tracking-widest uppercase">IEEE AI Protection</p>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <p className="px-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">
              Threat Telemetry
            </p>
            <nav className="space-y-1">
              {coreNavItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-all ${
                        isActive
                          ? 'bg-gradient-to-r from-cyan-500/20 to-blue-500/10 text-cyan-400 border border-cyan-500/30 shadow-lg shadow-cyan-500/10 font-semibold'
                          : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                      }`
                    }
                  >
                    <Icon className="w-4 h-4" />
                    {item.label}
                  </NavLink>
                );
              })}
            </nav>
          </div>

          <div>
            <p className="px-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">
              Account & Security
            </p>
            <nav className="space-y-1">
              <NavLink
                to="/login"
                className={({ isActive }) =>
                  `flex items-center justify-between px-4 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-gradient-to-r from-cyan-500/20 to-blue-500/10 text-cyan-400 border border-cyan-500/30 shadow-lg shadow-cyan-500/10 font-semibold'
                      : isAuthenticated
                        ? 'text-slate-300 hover:text-white hover:bg-slate-800/50'
                        : 'text-cyan-400 hover:text-cyan-300 bg-cyan-500/10 border border-cyan-500/20 hover:bg-cyan-500/20'
                  }`
                }
              >
                <div className="flex items-center gap-3">
                  {isAuthenticated ? <UserCheck className="w-4 h-4 text-cyan-400" /> : <LogIn className="w-4 h-4 text-cyan-400" />}
                  <span>{isAuthenticated ? 'User Profile' : 'Sign In / Register'}</span>
                </div>
                {!isAuthenticated && (
                  <span className="text-[10px] uppercase font-bold px-1.5 py-0.5 rounded bg-cyan-400 text-slate-950">
                    Auth
                  </span>
                )}
              </NavLink>
            </nav>
          </div>
        </div>
      </div>

      <div className="space-y-3 pt-4 border-t border-slate-800/80">
        {/* Model Status Card */}
        <div className="p-3 bg-slate-900/80 rounded-xl border border-slate-800 flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-cyan-500/20 text-cyan-400 flex items-center justify-center font-bold text-xs">
            AI
          </div>
          <div className="text-xs overflow-hidden">
            <p className="font-semibold text-slate-200 truncate">XGBoost & SHAP</p>
            <p className="text-slate-400 text-[10px]">Model v1.0 Active</p>
          </div>
        </div>

        {/* User Account / Auth Section */}
        {isAuthenticated && user ? (
          <div className="p-3 bg-slate-900/90 rounded-2xl border border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2.5 overflow-hidden">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-cyan-500/30 to-blue-600/30 border border-cyan-500/30 flex items-center justify-center font-bold text-xs text-cyan-300 shrink-0">
                {(user.full_name || user.email).charAt(0).toUpperCase()}
              </div>
              <div className="overflow-hidden">
                <p className="text-xs font-bold text-slate-200 truncate">
                  {user.full_name || user.email.split('@')[0]}
                </p>
                <div className="flex items-center gap-1">
                  <span className={`text-[9px] uppercase font-bold px-1.5 py-0.2 rounded ${
                    user.role === 'admin' 
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' 
                      : 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
                  }`}>
                    {user.role}
                  </span>
                </div>
              </div>
            </div>
            <button
              onClick={() => {
                logout();
                navigate('/login');
              }}
              title="Sign Out"
              className="p-2 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-xl transition"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <NavLink
            to="/login"
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-gradient-to-r from-cyan-500/20 to-blue-600/20 hover:from-cyan-500/30 hover:to-blue-600/30 text-cyan-300 font-bold text-xs rounded-xl border border-cyan-500/30 shadow-md shadow-cyan-500/10 transition"
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>Sign In / Register</span>
          </NavLink>
        )}
      </div>
    </aside>
  );
};
