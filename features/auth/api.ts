import { useMutation } from '@tanstack/react-query';

import { api } from '@/services/api';

import type { RequestOtpResponse, VerifyOtpResponse } from './types';

export const authApi = {
  requestOtp: (phone: string) => api.post<RequestOtpResponse>('/auth/otp/request', { phone }).then((r) => r.data),
  verifyOtp: (phone: string, code: string) =>
    api.post<VerifyOtpResponse>('/auth/otp/verify', { phone, code }).then((r) => r.data),
};

export function useRequestOtp() {
  return useMutation({ mutationFn: authApi.requestOtp });
}

export function useVerifyOtp() {
  return useMutation({
    mutationFn: ({ phone, code }: { phone: string; code: string }) => authApi.verifyOtp(phone, code),
  });
}
