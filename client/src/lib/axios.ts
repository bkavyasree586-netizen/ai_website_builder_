import axios, { type InternalAxiosRequestConfig } from 'axios';

export const API_BASE_URL =
  import.meta.env.VITE_API_URL?.trim().replace(/\/+$/, '') || 'http://localhost:5000';

export const AUTH_TOKEN_STORAGE_KEY = 'authToken';
export const AUTH_EXPIRED_EVENT = 'auth-expired';

export function getStoredToken(): string | null {
  try {
    const value = localStorage.getItem(AUTH_TOKEN_STORAGE_KEY)?.trim();
    return value ? value : null;
  } catch {
    return null;
  }
}

export function storeAuthToken(token: string): void {
  localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, token);
}

export function clearAuthSession(): void {
  try {
    localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
  } catch {
    return;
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
    const token = getStoredToken();
    if (token) {
      config.headers.set('Authorization', `Bearer ${token}`);
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      const requestUrl = error.config?.url ?? '';
      const isAuthSubmission = /\/api\/auth\/(login|register)\/?$/.test(requestUrl);
      if (!isAuthSubmission) {
        const sessionExpired = Boolean(getStoredToken());
        let intent: { prompt?: string; checkoutPlan?: string } = {};
        try {
          const body =
            typeof error.config?.data === 'string'
              ? (JSON.parse(error.config.data) as Record<string, unknown>)
              : undefined;
          if (requestUrl.endsWith('/api/project/create') && typeof body?.prompt === 'string') {
            intent.prompt = body.prompt;
          }
          if (
            requestUrl.endsWith('/api/user/checkout') &&
            typeof body?.planId === 'string'
          ) {
            intent.checkoutPlan = body.planId;
          }
        } catch {
          intent = {};
        }
        clearAuthSession();
        if (typeof window !== 'undefined') {
          window.dispatchEvent(
            new CustomEvent(AUTH_EXPIRED_EVENT, {
              detail: { sessionExpired, ...intent },
            })
          );
        }
      }
    }
    return Promise.reject(error);
  }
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
        return 'This is taking longer than expected. Please try again.';
      }
      return 'We could not connect to the service. Check your connection and try again.';
    }

    const { status, data, statusText } = error.response;
    const rawMessage = data?.message || data?.error;
    const containsTechnicalDetails =
      typeof rawMessage === 'string' &&
      /(JWT_SECRET|Mongo(?:DB|ose)?|stack trace|OpenRouter|Stripe API|AxiosError|ECONNREFUSED)/i.test(
        rawMessage
      );
    const serverMessage = containsTechnicalDetails ? undefined : rawMessage;

    if (status === 401) {
      return serverMessage || 'Authentication required. Please sign in to continue.';
    }

    if (serverMessage) {
      return serverMessage;
    }

    if (status === 402) return 'Payment is required to continue.';
    if (status === 429) return 'Too many requests. Please wait a moment and try again.';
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
