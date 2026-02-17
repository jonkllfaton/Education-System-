import axios, { AxiosResponse } from 'axios';
import type { Student, StudentFormData, StudentFilters, PaginatedResponse, ImportResult, DashboardStats, Department, Program } from '../types';

const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || '/api',
  timeout: 15000,
});

// Attach token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('edu_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Handle 401
api.interceptors.response.use(
  (res) => res,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('edu_token');
      localStorage.removeItem('edu_user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export const authAPI = {
  login: (email: string, password: string) =>
    api.post<{ token: string; user: any }>('/auth/login', { email, password }),
  me: () => api.get('/auth/me'),
  changePassword: (data: { currentPassword: string; newPassword: string }) =>
    api.put('/auth/password', data),
};

export const studentsAPI = {
  list: (filters: StudentFilters = {}): Promise<AxiosResponse<PaginatedResponse<Student>>> =>
    api.get('/students', { params: filters }),
  getById: (id: string) => api.get<Student>(`/students/${id}`),
  create: (data: StudentFormData) => api.post<Student>('/students', data),
  update: (id: string, data: Partial<StudentFormData>) => api.put<Student>(`/students/${id}`, data),
  delete: (id: string) => api.delete(`/students/${id}`),
  bulkImport: (records: any[]) => api.post<ImportResult>('/students/bulk-import', { records }),
  stats: () => api.get<DashboardStats>('/students/stats'),
};

export const departmentsAPI = {
  list: () => api.get<Department[]>('/departments'),
};

export const programsAPI = {
  list: () => api.get<Program[]>('/programs'),
};

export const auditAPI = {
  getLogs: (params?: { page?: number; limit?: number }) =>
    api.get('/audit-logs', { params }),
  getImportLogs: () => api.get('/import-logs'),
};

export default api;
