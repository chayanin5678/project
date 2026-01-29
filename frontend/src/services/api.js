import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Equipment APIs
export const equipmentAPI = {
  getAll: (params) => api.get('/equipment', { params }),
  getById: (id) => api.get(`/equipment/${id}`),
  create: (data) => api.post('/equipment', data),
  update: (id, data) => api.put(`/equipment/${id}`, data),
  delete: (id) => api.delete(`/equipment/${id}`),
  getHistory: (id) => api.get(`/equipment/${id}/history`),
  updateAllValues: () => api.post('/equipment/update-values'),
};

// Transfer APIs
export const transferAPI = {
  transferUser: (data) => api.post('/transfer/user', data),
  transferLocation: (data) => api.post('/transfer/location', data),
};

// Inspection APIs
export const inspectionAPI = {
  getAll: (params) => api.get('/inspection', { params }),
  getById: (id) => api.get(`/inspection/${id}`),
  create: (data) => api.post('/inspection', data),
  getItems: (id, params) => api.get(`/inspection/${id}/items`, { params }),
  updateItem: (id, data) => api.put(`/inspection/${id}/items`, data),
  batchUpdateItems: (id, data) => api.put(`/inspection/${id}/items/batch`, data),
  updateStatus: (id, data) => api.put(`/inspection/${id}/status`, data),
  generateReport: (id) => api.get(`/inspection/${id}/report`),
};

// AI APIs
export const aiAPI = {
  analyze: (params) => api.post('/ai/analyze', {}, { params }),
  getRecommendations: (params) => api.get('/ai/recommendations', { params }),
};

// Dashboard APIs
export const dashboardAPI = {
  getStatistics: (params) => api.get('/dashboard/statistics', { params }),
  getDepartments: () => api.get('/dashboard/departments'),
  getUsers: () => api.get('/dashboard/users'),
  getLocations: (params) => api.get('/dashboard/locations', { params }),
};

export default api;
