import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { config } from '@/constants/config';
import { api } from '@/services/api';
import { queryKeys } from '@/services/queryKeys';

import type { Payment } from './types';

export const paymentsApi = {
  get: (id: string) => api.get<Payment>(`/payments/${id}`).then((r) => r.data),
};

/**
 * Ask the SERVER for the real payment status. The app never marks a payment
 * "paid" by itself (the gateway redirect could be faked or lost).
 * Polls every few seconds while the status is "pending", then stops.
 */
export function usePaymentStatus(paymentId: string, enabled: boolean) {
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: queryKeys.payment(paymentId),
    queryFn: () => paymentsApi.get(paymentId),
    enabled,
    refetchInterval: (q) => (q.state.data?.status === 'pending' ? config.paymentPollMs : false),
  });

  const status = query.data?.status;
  useEffect(() => {
    if (status && status !== 'pending') {
      void qc.invalidateQueries({ queryKey: queryKeys.bookings });
      void qc.invalidateQueries({ queryKey: queryKeys.wallet });
    }
  }, [status, qc]);

  return query;
}
