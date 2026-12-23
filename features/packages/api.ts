import { useQuery } from '@tanstack/react-query';

import { api } from '@/services/api';
import { queryKeys } from '@/services/queryKeys';

import type { HolidayPackage } from './types';

export const packagesApi = {
  list: () => api.get<HolidayPackage[]>('/packages').then((r) => r.data),
  get: (id: string) => api.get<HolidayPackage>(`/packages/${id}`).then((r) => r.data),
};

export function usePackages() {
  return useQuery({ queryKey: queryKeys.packages, queryFn: packagesApi.list, staleTime: 10 * 60 * 1000 });
}

export function usePackage(id: string) {
  return useQuery({ queryKey: queryKeys.package(id), queryFn: () => packagesApi.get(id), enabled: !!id });
}
