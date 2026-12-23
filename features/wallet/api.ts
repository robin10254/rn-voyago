import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api, withIdempotency } from '@/services/api';
import { queryKeys } from '@/services/queryKeys';
import type { Page } from '@/services/types';

import type { TopUpRequest, Transaction, TransferRequest, Wallet } from './types';

export const walletApi = {
  get: () => api.get<Wallet>('/wallet').then((r) => r.data),
  transactions: (page: number) =>
    api.get<Page<Transaction>>('/wallet/transactions', { params: { page } }).then((r) => r.data),
  transaction: (id: string) => api.get<Transaction>(`/wallet/transactions/${id}`).then((r) => r.data),
  lookup: (phone: string) =>
    api.get<{ phone: string; name: string }>('/users/lookup', { params: { phone } }).then((r) => r.data),
  transfer: (body: TransferRequest, key: string) =>
    api.post<Transaction>('/wallet/transfer', body, withIdempotency(key)).then((r) => r.data),
  topUp: (body: TopUpRequest, key: string) =>
    api.post<Transaction>('/wallet/topup', body, withIdempotency(key)).then((r) => r.data),
};

export function useWallet() {
  // Balance must be fresh: always refetch when a screen using it mounts.
  return useQuery({ queryKey: queryKeys.wallet, queryFn: walletApi.get, staleTime: 0 });
}

export function useTransactions() {
  return useInfiniteQuery({
    queryKey: queryKeys.transactions,
    queryFn: ({ pageParam }) => walletApi.transactions(pageParam),
    initialPageParam: 1,
    getNextPageParam: (last) => last.nextPage ?? undefined,
  });
}

export function useTransaction(id: string) {
  return useQuery({ queryKey: queryKeys.transaction(id), queryFn: () => walletApi.transaction(id) });
}

export function useRecipient(phone: string) {
  return useQuery({
    queryKey: queryKeys.recipient(phone),
    queryFn: () => walletApi.lookup(phone),
    enabled: /^01\d{9}$/.test(phone),
    staleTime: 10 * 60 * 1000,
  });
}

function useWalletMutation<TBody>(fn: (body: TBody, key: string) => Promise<Transaction>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ body, idempotencyKey }: { body: TBody; idempotencyKey: string }) => fn(body, idempotencyKey),
    // Balance + history changed: refetch everything under ['wallet'].
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.wallet }),
  });
}

export const useTransfer = () => useWalletMutation(walletApi.transfer);
export const useTopUp = () => useWalletMutation(walletApi.topUp);
