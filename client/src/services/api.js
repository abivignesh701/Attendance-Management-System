import axios from 'axios';
import { handleLocalRequest } from './dataService';
import { storageService } from './storageService';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const USE_REMOTE_API = import.meta.env.VITE_API_MODE === 'server';

const axiosClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

axiosClient.interceptors.request.use((config) => {
  const token = storageService.getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

axiosClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && storageService.getToken()) {
      const isAuthEndpoint = error.config?.url?.includes('/auth/login');
      if (!isAuthEndpoint) {
        storageService.clearSession();
        if (window.location.pathname !== '/login') {
          window.location.href = '/login';
        }
      }
    }
    return Promise.reject(error);
  }
);

const api = {
  get: (url, config = {}) =>
    USE_REMOTE_API ? axiosClient.get(url, config) : handleLocalRequest('GET', url, {}, config),
  post: (url, data = {}, config = {}) =>
    USE_REMOTE_API ? axiosClient.post(url, data, config) : handleLocalRequest('POST', url, data, config),
  put: (url, data = {}, config = {}) =>
    USE_REMOTE_API ? axiosClient.put(url, data, config) : handleLocalRequest('PUT', url, data, config),
  delete: (url, config = {}) =>
    USE_REMOTE_API ? axiosClient.delete(url, config) : handleLocalRequest('DELETE', url, {}, config),
};

export const extractErrorMessage = (error, fallback = 'Something went wrong. Please try again.') =>
  error?.response?.data?.message || error?.message || fallback;

export default api;
