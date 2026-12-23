import { FlashList } from '@shopify/flash-list';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { HotelCard } from '@/components/HotelCard';
import { Screen } from '@/components/Screen';
import { CardSkeletonList } from '@/components/Skeleton';
import { EmptyView, ErrorView } from '@/components/StateViews';
import { useHotels } from '@/features/hotels/api';
import type { Hotel } from '@/features/hotels/types';

/** "/hotels?city=Cox's Bazar" */
export default function HotelResults() {
  const { city = '' } = useLocalSearchParams<{ city?: string }>();
  const { t } = useTranslation();
  const q = useHotels(city);
  const hotels = useMemo(() => q.data?.pages.flatMap((p) => p.items) ?? [], [q.data]);

  const open = useCallback((id: string) => router.push({ pathname: '/hotel/[id]', params: { id } }), []);
  const renderItem = useCallback(({ item }: { item: Hotel }) => <HotelCard hotel={item} onPress={open} />, [open]);

  return (
    <Screen>
      <Stack.Screen options={{ title: city || t('home.hotels') }} />
      {q.isLoading ? (
        <CardSkeletonList count={3} />
      ) : q.error ? (
        <ErrorView error={q.error} onRetry={() => q.refetch()} />
      ) : (
        <FlashList
          data={hotels}
          keyExtractor={(h) => h.id}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          ItemSeparatorComponent={() => <View style={styles.sep} />}
          onEndReached={() => q.hasNextPage && !q.isFetchingNextPage && q.fetchNextPage()}
          refreshing={q.isRefetching}
          onRefresh={() => q.refetch()}
          ListEmptyComponent={<EmptyView icon="bed-outline" title={t('hotels.noHotels')} />}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({ list: { padding: 16 }, sep: { height: 16 } });
