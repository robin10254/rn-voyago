/**
 * axios adapter that sends requests to the in-app mock server instead of the
 * network. Swapping the adapter means the rest of the app (interceptors,
 * React Query, error handling) runs exactly as it would against a real API.
 */
import { onlineManager } from '@tanstack/react-query';
import { AxiosError, AxiosHeaders, type AxiosAdapter, type AxiosResponse } from 'axios';

import { handleMockRequest } from './server';

const LATENCY_MS = 450;

function parseQuery(url: string, params: unknown): Record<string, unknown> {
  const query: Record<string, unknown> = {};
  const qs = url.split('?')[1];
  if (qs) {
    for (const pair of qs.split('&')) {
      const [k, v = ''] = pair.split('=');
      query[decodeURIComponent(k)] = decodeURIComponent(v);
    }
  }
  if (params && typeof params === 'object') {
    for (const [k, v] of Object.entries(params)) {
      if (v === undefined || v === null) continue;
      query[k] = Array.isArray(v) ? v.join(',') : v;
    }
  }
  return query;
}

export const mockAdapter: AxiosAdapter = async (config) => {
  await new Promise((r) => setTimeout(r, LATENCY_MS));

  // Behave like the real network: no internet -> request fails.
  if (!onlineManager.isOnline()) {
    throw new AxiosError('Network Error', AxiosError.ERR_NETWORK, config);
  }

  const headers = Object.fromEntries(
    Object.entries(AxiosHeaders.from(config.headers).toJSON()).map(([k, v]) => [k.toLowerCase(), String(v)]),
  );
  const rawUrl = config.url ?? '/';
  const body = typeof config.data === 'string' && config.data ? JSON.parse(config.data) : config.data;

  const result = await handleMockRequest({
    method: (config.method ?? 'get').toUpperCase(),
    path: rawUrl.split('?')[0].replace(/\/+$/, '') || '/',
    query: parseQuery(rawUrl, config.params),
    body,
    headers,
  });

  const response: AxiosResponse = {
    data: result.body,
    status: result.status,
    statusText: String(result.status),
    headers: {},
    config,
    request: {},
  };

  if (result.status >= 400) {
    const message = (result.body as { message?: string })?.message ?? 'Request failed';
    throw new AxiosError(
      message,
      result.status >= 500 ? AxiosError.ERR_BAD_RESPONSE : AxiosError.ERR_BAD_REQUEST,
      config,
      {},
      response,
    );
  }
  return response;
};
