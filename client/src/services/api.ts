import axios from 'axios';

export const TOKEN_STORAGE_KEY = 'uplift_auth_token';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export function getApiErrorMessage(err: unknown, fallback = 'Something went wrong.'): string {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as
      | { message?: string; details?: Array<{ field?: string; message?: string }> }
      | undefined;
    if (data?.details && data.details.length > 0) {
      return `${data.message || 'Validation failed'}: ${data.details
        .map((d) => d.message)
        .filter(Boolean)
        .join('; ')}`;
    }
    if (data?.message) return data.message;
  }
  if (err instanceof Error) return err.message;
  return fallback;
}
