import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { STORAGE_KEYS } from '@/constants';

const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

/**
 * Production-ready Axios instance configured with sensible defaults,
 * authorization token interceptors, and standardized error handling.
 */
export const apiClient = axios.create({
  baseURL: BASE_URL,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
  timeout: 15000,
});

// Request Interceptor: Attach JWT Token if present in local storage
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN);
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error: AxiosError) => {
    return Promise.reject(error);
  }
);

// Response Interceptor: Uniform error formatting & 401 Unauthorized handling
apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<{ message?: string }>) => {
    const errorMessage =
      error.response?.data?.message ||
      error.message ||
      'An unexpected network error occurred.';

    if (error.response?.status === 401) {
      // Clear token on 401 Unauthorized for future authentication handling
      localStorage.removeItem(STORAGE_KEYS.AUTH_TOKEN);
    }

    return Promise.reject(new Error(errorMessage));
  }
);

export default apiClient;
