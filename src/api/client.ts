import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { env } from '../config/env';
import { ENDPOINTS } from './endpoints';

interface TokenHooks {
  getAccessToken: () => string | null;
  getRefreshToken: () => string | null;
  onTokensUpdated: (accessToken: string, refreshToken: string) => Promise<void>;
  onUnauthorized: () => Promise<void>;
}

let tokenHooks: TokenHooks | null = null;

export function registerTokenHooks(hooks: TokenHooks): void {
  tokenHooks = hooks;
}

export const api = axios.create({
  baseURL: env.apiUrl,
  timeout: 12000,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = tokenHooks?.getAccessToken();
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let refreshingPromise: Promise<string | null> | null = null;

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined;
    if (error.response?.status === 401 && original && !original._retry && tokenHooks) {
      const url = original.url || '';
      if (url.includes('/auth/login') || url.includes('/auth/refresh')) {
        return Promise.reject(error);
      }

      original._retry = true;
      if (!refreshingPromise) {
        const refreshToken = tokenHooks.getRefreshToken();
        if (!refreshToken) {
          await tokenHooks.onUnauthorized();
          return Promise.reject(error);
        }
        refreshingPromise = axios
          .post<{ accessToken: string; refreshToken: string }>(
            `${env.apiUrl}${ENDPOINTS.auth.refresh}`,
            { refreshToken },
          )
          .then(async (res) => {
            await tokenHooks!.onTokensUpdated(res.data.accessToken, res.data.refreshToken);
            return res.data.accessToken;
          })
          .catch(async () => {
            await tokenHooks!.onUnauthorized();
            return null;
          })
          .finally(() => {
            refreshingPromise = null;
          });
      }

      const nextToken = await refreshingPromise;
      if (nextToken && original.headers) {
        original.headers.Authorization = `Bearer ${nextToken}`;
        return api(original);
      }
    }
    return Promise.reject(error);
  },
);

export function errorMessage(error: unknown): string {
  if (axios.isAxiosError<{ message?: string }>(error)) {
    return (
      error.response?.data?.message ||
      (error.code === 'ECONNABORTED'
        ? 'Request timed out. Check your connection.'
        : 'Cannot reach the GivNpass server. Make sure local server is running.')
    );
  }
  if (error instanceof Error) return error.message;
  return 'Something went wrong. Try again.';
}
