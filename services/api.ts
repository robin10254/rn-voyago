/**
 * The ONE axios instance the app uses.
 *  - request interceptor: adds "Authorization: Bearer <token>" from SecureStore
 *  - response interceptor: on 401, refresh the token ONCE, then retry.
 *    Many requests can 401 at the same time; they all wait for a single
 *    refresh call (single-flight) instead of each refreshing on its own.
 *    If refresh fails -> logout.
 */
import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';

import { config } from '@/constants/config';
import type { RefreshResponse } from '@/features/auth/types';
import { tokenStorage } from '@/services/secureStorage';
import { useAuth } from '@/store/auth';

import { mockAdapter } from './mock/adapter';

const baseConfig = {
  baseURL: config.apiUrl,
  timeout: config.requestTimeoutMs,
  headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
  adapter: config.useMockApi ? mockAdapter : undefined,
};

export const api = axios.create(baseConfig);

/** Separate client for /auth/refresh: no interceptors, so it can't loop. */
const authClient = axios.create(baseConfig);

api.interceptors.request.use(async (req) => {
  const token = await tokenStorage.getAccessToken();
  if (token) req.headers.Authorization = `Bearer ${token}`;
  return req;
});

let refreshInFlight: Promise<string> | null = null;

function refreshAccessToken(): Promise<string> {
  refreshInFlight ??= (async () => {
    const refresh = await tokenStorage.getRefreshToken();
    if (!refresh) throw new Error('No refresh token');
    const { data } = await authClient.post<RefreshResponse>('/auth/refresh', { refresh });
    await tokenStorage.setAccessToken(data.token);
    return data.token;
  })().finally(() => {
    refreshInFlight = null;
  });
  return refreshInFlight;
}

type RetriableConfig = InternalAxiosRequestConfig & { _retry?: boolean };

api.interceptors.response.use(
  (res) => res,
  async (error: AxiosError) => {
    const original = error.config as RetriableConfig | undefined;
    if (error.response?.status === 401 && original && !original._retry) {
      original._retry = true;
      try {
        const token = await refreshAccessToken();
        original.headers.Authorization = `Bearer ${token}`;
        return api(original);
      } catch {
        await useAuth.getState().logout();
        return Promise.reject(error);
      }
    }
    if (error.response?.status === 401) await useAuth.getState().logout();
    return Promise.reject(error);
  },
);

/** Header helper for payment endpoints. */
export const withIdempotency = (key: string) => ({ headers: { 'Idempotency-Key': key } });
