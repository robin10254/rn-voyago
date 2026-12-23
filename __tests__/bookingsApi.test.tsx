/**
 * Mocking the API layer: jest.mock('@/services/api') replaces axios, so the
 * hook is tested without any network or mock server.
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { useBookings } from '@/features/bookings/api';
import { api } from '@/services/api';

jest.mock('@/services/api', () => ({
  api: { get: jest.fn(), post: jest.fn() },
  withIdempotency: (key: string) => ({ headers: { 'Idempotency-Key': key } }),
}));

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    {children}
  </QueryClientProvider>
);

it('useBookings returns the server list', async () => {
  (api.get as jest.Mock).mockResolvedValue({ data: [{ id: 'bk_1', pnr: 'ABC123' }] });
  const { result } = await renderHook(() => useBookings(), { wrapper });
  await waitFor(() => expect(result.current.isSuccess).toBe(true));
  expect(api.get).toHaveBeenCalledWith('/bookings');
  expect(result.current.data?.[0].pnr).toBe('ABC123');
});

it('useBookings exposes errors', async () => {
  (api.get as jest.Mock).mockRejectedValue(new Error('boom'));
  const { result } = await renderHook(() => useBookings(), { wrapper });
  await waitFor(() => expect(result.current.isError).toBe(true));
});
