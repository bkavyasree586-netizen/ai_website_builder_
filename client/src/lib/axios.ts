import axios, { type InternalAxiosRequestConfig } from 'axios';

export const API_BASE_URL =
  import.meta.env.VITE_API_URL?.trim().replace(/\/+$/, '') || 'http://localhost:3000';

export const USER_ID_STORAGE_KEY = 'userId';

export function getStoredUserId(): string | null {
  try {
    const value = localStorage.getItem(USER_ID_STORAGE_KEY)?.trim();
    return value ? value : null;
  } catch {
    return null;
  }
}

export const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  timeout: 120000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const userId = getStoredUserId();
    if (userId) {
      config.headers.set('x-user-id', userId);
    }
    return config;
  },
  (error) => Promise.reject(error)
);

interface ApiErrorPayload {
  message?: string;
  error?: string;
}

export function isAuthError(error: unknown): boolean {
  return axios.isAxiosError(error) && error.response?.status === 401;
}

export function isNotFoundError(error: unknown): boolean {
  return axios.isAxiosError(error) && error.response?.status === 404;
}

export function getApiErrorMessage(
  error: unknown,
  fallback = 'Something went wrong. Please try again.'
): string {
  if (axios.isAxiosError<ApiErrorPayload>(error)) {
    if (!error.response) {
      if (error.code === 'ECONNABORTED') {
        return 'Request timed out. The server took too long to respond.';
      }
      return 'Unable to reach the server. Make sure the backend is running and VITE_API_URL is set correctly.';
    }

    const { status, data, statusText } = error.response;
    const serverMessage = data?.message || data?.error;

    if (status === 401) {
      return serverMessage && /auth|log\s*in/i.test(serverMessage)
        ? `Authentication required: ${serverMessage.replace(/^unauthorized:\s*/i, '')}`
        : 'Authentication required. Please log in first.';
    }

    if (serverMessage) {
      return serverMessage;
    }

    if (status === 400) return 'Invalid request. Please check your input.';
    if (status === 403) return 'You do not have permission to perform this action.';
    if (status === 404) return 'Requested resource was not found.';
    if (status >= 500) return 'Server error. Please try again later.';

    return statusText || fallback;
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallback;
}

export default api;
