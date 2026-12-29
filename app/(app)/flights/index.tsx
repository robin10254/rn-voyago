import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { FlashList } from '@shopify/flash-list';
import { router, Stack } from 'expo-router';
import { useCallback, useMemo, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useShallow } from 'zustand/react/shallow';

import { AppText } from '@/components/AppText';
import { FlightCard } from '@/components/FlightCard';
import { FlightFilterSheet } from '@/components/FlightFilterSheet';
import { IconButton } from '@/components/IconButton';
import { Screen } from '@/components/Screen';
import { CardSkeletonList } from '@/components/Skeleton';
import { EmptyView, ErrorView } from '@/components/StateViews';
import { useFlightSearch } from '@/features/flights/api';
import type { Flight } from '@/features/flights/types';
import { useTheme } from '@/hooks/useTheme';
import { usePriceAlerts } from '@/store/priceAlerts';
import { selectFlightParams, useSearch } from '@/store/search';

/**
 * "/flights": results for the search in the store.
 * - FlashList (recycles rows) for long lists, rows are React.memo
 * - useInfiniteQuery: onEndReached loads the next page
 * - pull to refresh, skeleton while loading, error with retry, empty state
 */
export default function FlightResults() {
  const { t } = useTranslation();
  const { c } = useTheme();
  const sheet = useRef<BottomSheetModal>(null);
  // useShallow: re-render only if one of these values actually changed
  const params = useSearch(useShallow(selectFlightParams));
  const fromCity = useSearch((s) => s.from.city);
  const toCity = useSearch((s) => s.to.city);
  const resetFilters = useSearch((s) => s.resetFilters);

  const q = useFlightSearch(params);
  const flights = useMemo(() => q.data?.pages.flatMap((p) => p.items) ?? [], [q.data]);
  const total = q.data?.pages[0]?.total ?? 0;

  // Airline filter options from the results (names, not just codes)
  const airlines = useMemo(() => {
    const map = new Map<string, string>();
    flights.forEach((f) => map.set(f.airlineCode, f.airline));
    return [...map].map(([code, name]) => ({ code, name }));
  }, [flights]);

  // Stable callbacks: memo'd rows won't re-render because of a new function
  const openFlight = useCallback((id: string) => router.push({ pathname: '/flight/[id]', params: { id } }), []);
  const renderItem = useCallback(({ item }: { item: Flight }) => <FlightCard flight={item} onPress={openFlight} />, [openFlight]);
  const onEndReached = useCallback(() => {
    if (q.hasNextPage && !q.isFetchingNextPage) void q.fetchNextPage();
  }, [q]);

  // Cheapest fare in the results (for the price alert) and whether this trip already has one
  const cheapest = useMemo(() => (flights.length ? Math.min(...flights.map((f) => f.price)) : null), [flights]);
  const hasAlert = usePriceAlerts((s) =>
    s.alerts.some((a) => a.from.code === params.from && a.to.code === params.to && a.date === params.date && !a.triggeredAt),
  );

  const filtersActive = params.airlines.length > 0 || params.maxStops !== null || params.sort !== 'price';

  return (
    <Screen>
      <Stack.Screen
        options={{
          title: `${fromCity} → ${toCity}`,
          headerRight: () => (
            <View style={styles.headerActions}>
              <IconButton
                icon={hasAlert ? 'notifications' : 'notifications-outline'}
                accessibilityLabel={t('priceAlerts.create')}
                onPress={() =>
                  router.push({ pathname: '/price-alerts/new', params: { lowest: cheapest ? String(cheapest) : '' } })
                }
                color={c.primary}
              />
              <IconButton
                icon={filtersActive ? 'options' : 'options-outline'}
                accessibilityLabel={t('flights.filters')}
                onPress={() => sheet.current?.present()}
                color={c.primary}
              />
            </View>
          ),
        }}
      />

      {q.isLoading ? (
        <CardSkeletonList />
      ) : q.error ? (
        <ErrorView error={q.error} onRetry={() => q.refetch()} />
      ) : (
        <FlashList
          data={flights}
          keyExtractor={(f) => f.id}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          ItemSeparatorComponent={Separator}
          ListHeaderComponent={
            <AppText variant="caption" tone="muted" style={styles.header}>
              {t('flights.resultsCount', { count: total })} · {t('flights.localTime')}
            </AppText>
          }
          onEndReached={onEndReached}
          onEndReachedThreshold={0.5}
          refreshing={q.isRefetching && !q.isFetchingNextPage}
          onRefresh={() => q.refetch()}
          ListFooterComponent={q.isFetchingNextPage ? <ActivityIndicator style={styles.footer} color={c.primary} /> : undefined}
          ListEmptyComponent={
            <EmptyView
              icon="airplane-outline"
              title={t('flights.noFlights')}
              hint={t('flights.noFlightsHint')}
              action={filtersActive ? { title: t('common.reset'), onPress: resetFilters } : undefined}
            />
          }
        />
      )}

      <FlightFilterSheet ref={sheet} airlines={airlines} />
    </Screen>
  );
}

function Separator() {
  return <View style={styles.sep} />;
}

const styles = StyleSheet.create({
  headerActions: { flexDirection: 'row' },
  list: { padding: 16 },
  header: { marginBottom: 12 },
  sep: { height: 12 },
  footer: { marginVertical: 16 },
});
