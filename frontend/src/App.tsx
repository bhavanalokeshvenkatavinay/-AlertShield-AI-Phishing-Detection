import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { HomePage } from './pages/Home';
import { ScanSandbox } from './pages/ScanSandbox';
import { ThreatIntelPage } from './pages/ThreatIntel';
import { ScanHistoryPage } from './pages/ScanHistory';
import { ThreatReportsPage } from './pages/ThreatReports';
import { AboutPage } from './pages/About';
import { AdminLoginPage } from './pages/AdminLogin';
import { AdminDashboard } from './pages/AdminDashboard';
import { AnalyticsPage } from './pages/Analytics';

// Layout wrapper to conditionally show public Navbar & Footer
const AppLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const location = useLocation();
  const isAdminDashboard = location.pathname.startsWith('/admin/dashboard');

  if (isAdminDashboard) {
    return <div className="h-screen w-screen overflow-hidden bg-[#070B14]">{children}</div>;
  }

  return (
    <div className="min-h-screen bg-[#070B14] text-slate-100 flex flex-col justify-between selection:bg-purple-500/30 overflow-x-hidden">
      <div className="flex-1 flex flex-col">
        <Navbar />
        <main className="w-full flex-1">
          {children}
        </main>
      </div>
      <Footer />
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <Router>
        <AppLayout>
          <Routes>
            {/* Public Pages matching blueprint */}
            <Route path="/" element={<HomePage />} />
            <Route path="/scan" element={<ScanSandbox />} />
            <Route path="/threat-intel" element={<ThreatIntelPage />} />
            <Route path="/history" element={<ScanHistoryPage />} />
            <Route path="/reports" element={<ThreatReportsPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/analytics" element={<AnalyticsPage />} />

            {/* Admin Management Routes */}
            <Route path="/admin/login" element={<AdminLoginPage />} />
            <Route path="/admin/dashboard" element={<AdminDashboard />} />

            {/* Catch-all redirect */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AppLayout>
      </Router>
    </AuthProvider>
  );
};

export default App;
