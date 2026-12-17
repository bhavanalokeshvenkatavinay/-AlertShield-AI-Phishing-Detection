import axios from 'axios';

const API_BASE_URL = (import.meta as any).env?.VITE_API_URL || 'http://localhost:8000/api/v1';

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor to attach JWT token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export interface ScanResult {
  id?: number;
  url: string;
  domain: string;
  risk_score: number;
  risk_level: 'Safe' | 'Low' | 'Medium' | 'High' | 'Critical' | 'Suspicious' | 'Phishing' | 'Inconclusive' | string;
  is_inconclusive?: boolean;
  confidence: number;
  ai_score: number;
  threat_intel_score: number;
  reasons: string[];
  positive_factors?: string[];
  recommendations?: string;
  shap_contributions: Array<{ feature: string; shap_value: number; feature_value: number }>;
  global_feature_importance?: Array<{ rank: number; feature: string; mean_abs_shap: number; importance_pct: number }>;
  threat_details: any;
  layers?: any;
  scanned_at?: string;
}

export interface UserProfile {
  id: number;
  email: string;
  full_name?: string | null;
  role: string;
  is_active: boolean;
  created_at?: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user_id: number;
  email: string;
  full_name?: string | null;
  role: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  email: string;
  password: string;
  full_name?: string;
}

export const loginUser = async (payload: LoginPayload): Promise<AuthResponse> => {
  const res = await api.post('/auth/login', payload);
  if (res.data?.access_token) {
    localStorage.setItem('token', res.data.access_token);
    localStorage.setItem('user', JSON.stringify({
      id: res.data.user_id,
      email: res.data.email,
      full_name: res.data.full_name,
      role: res.data.role
    }));
  }
  return res.data;
};

export const registerUser = async (payload: RegisterPayload): Promise<AuthResponse> => {
  const res = await api.post('/auth/register', payload);
  if (res.data?.access_token) {
    localStorage.setItem('token', res.data.access_token);
    localStorage.setItem('user', JSON.stringify({
      id: res.data.user_id,
      email: res.data.email,
      full_name: res.data.full_name,
      role: res.data.role
    }));
  }
  return res.data;
};

export const getCurrentUser = async (): Promise<UserProfile> => {
  const res = await api.get('/auth/me');
  return res.data;
};

export const logoutUser = async (): Promise<void> => {
  try {
    await api.post('/auth/logout');
  } catch (err) {
    console.warn('Backend logout failed or offline:', err);
  } finally {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  }
};

export const scanUrl = async (url: string): Promise<ScanResult> => {
  const res = await api.post('/scan/', { url });
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('alertshield:scan_saved', { detail: res.data }));
  }
  return res.data;
};

export const getScanHistory = async () => {
  const res = await api.get('/history/');
  return res.data;
};

export const getDashboardAnalytics = async (timeRange: string = 'All Time') => {
  const res = await api.get(`/analytics/dashboard?time_range=${encodeURIComponent(timeRange)}`);
  return res.data;
};

export const getModelPerformance = async () => {
  const res = await api.get('/analytics/model-performance');
  return res.data;
};

export const submitReport = async (url: string, category: string, description: string) => {
  const res = await api.post('/reports/', { url, category, description });
  return res.data;
};

export const getReports = async () => {
  const res = await api.get('/reports/');
  return res.data;
};

export const getFeedbacks = async () => {
  const res = await api.get('/reports/feedback');
  return res.data;
};

export const deleteScan = async (scanId: number) => {
  await api.delete(`/history/${scanId}`);
};

export const triggerModelRetrain = async () => {
  const res = await api.post('/admin/retrain');
  return res.data;
};

export interface AdminLog {
  id: number;
  admin_id: number;
  admin_email: string;
  action: string;
  target: string;
  details: string;
  timestamp: string;
}

export interface AdminLogsResponse {
  total: number;
  limit: number;
  offset: number;
  logs: AdminLog[];
}

export interface AdminLogQueryParams {
  search?: string;
  action?: string;
  start_date?: string;
  end_date?: string;
  limit?: number;
  offset?: number;
}

export const getAdminLogs = async (params: AdminLogQueryParams = {}): Promise<AdminLogsResponse> => {
  const res = await api.get('/admin/logs', { params });
  return res.data;
};

export const exportAdminLogs = async (): Promise<Blob> => {
  const res = await api.get('/admin/export/logs', { responseType: 'blob' });
  return res.data;
};

export const exportScanReports = async (): Promise<Blob> => {
  const res = await api.get('/admin/export/scans', { responseType: 'blob' });
  return res.data;
};

export const getAdminUsers = async (): Promise<UserProfile[]> => {
  const res = await api.get('/admin/users');
  return res.data;
};

export const updateUserStatus = async (userId: number, isActive: boolean) => {
  const res = await api.put(`/admin/users/${userId}/status`, { is_active: isActive });
  return res.data;
};

export const updateUserRole = async (userId: number, role: string) => {
  const res = await api.put(`/admin/users/${userId}/role`, { role });
  return res.data;
};

export const deleteUser = async (userId: number) => {
  const res = await api.delete(`/admin/users/${userId}`);
  return res.data;
};

export const activateModel = async (modelName: string) => {
  const res = await api.post('/admin/models/activate', { model_name: modelName });
  return res.data;
};

export const updateAdminSettings = async (settings: {
  max_scan_depth?: number;
  phishing_threshold?: number;
  telemetry_timeout_sec?: number;
  enable_threat_feeds?: boolean;
}) => {
  const res = await api.put('/admin/settings', settings);
  return res.data;
};

