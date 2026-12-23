import { useInfiniteQuery, useQuery } from '@tanstack/react-query';

import { api } from '@/services/api';
import { queryKeys } from '@/services/queryKeys';
import type { Page } from '@/services/types';

import type { Hotel } from './types';

export const hotelsApi = {
  list: (city: string, page: number) =>
    api.get<Page<Hotel>>('/hotels', { params: { city, page } }).then((r) => r.data),
  get: (id: string) => api.get<Hotel>(`/hotels/${id}`).then((r) => r.data),
};

export function useHotels(city: string) {
  return useInfiniteQuery({
    queryKey: queryKeys.hotels(city),
    queryFn: ({ pageParam }) => hotelsApi.list(city, pageParam),
    initialPageParam: 1,
    getNextPageParam: (last) => last.nextPage ?? undefined,
  });
}

export function useHotel(id: string) {
  return useQuery({ queryKey: queryKeys.hotel(id), queryFn: () => hotelsApi.get(id), enabled: !!id });
}
