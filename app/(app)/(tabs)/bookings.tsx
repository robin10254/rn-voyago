import { router } from 'expo-router';
import { useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { RefreshControl, SectionList, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { BookingCard } from '@/components/BookingCard';
import { PhotoHero, heroText } from '@/components/PhotoHero';
import { Screen } from '@/components/Screen';
import { CardSkeletonList } from '@/components/Skeleton';
import { EmptyView, ErrorView } from '@/components/StateViews';
import { useTabBarSpace } from '@/components/TabBar';
import { useBookings } from '@/features/bookings/api';
import { shareTripText } from '@/features/bookings/ticket';
import type { Booking } from '@/features/bookings/types';
import { useRefreshOnFocus } from '@/hooks/useRefreshOnFocus';
import { useTheme } from '@/hooks/useTheme';
import { dayjs } from '@/utils/date';

/**
 * "/bookings": My trips. Works OFFLINE: the bookings query is persisted to
 * AsyncStorage (services/queryClient.ts), so tickets show at the airport
 * even without internet.
 */
export default function Bookings() {
  const tabSpace = useTabBarSpace();
  const { t } = useTranslation();
  const { c } = useTheme();
  const { data, isLoading, error, refetch, isRefetching, dataUpdatedAt } = useBookings();
  useRefreshOnFocus(refetch);

  const sections = useMemo(() => {
    const now = dayjs();
    const upcoming: Booking[] = [];
    const past: Booking[] = [];
    (data ?? []).forEach((b) =>
      b.status !== 'cancelled' && dayjs(b.startAt).isAfter(now) ? upcoming.push(b) : past.push(b),
    );
    upcoming.sort((a, b) => a.startAt.localeCompare(b.startAt));
    return [
      { title: t('bookings.upcoming'), data: upcoming },
      { title: t('bookings.past'), data: past },
    ].filter((s) => s.data.length > 0);
  }, [data, t]);

  const open = useCallback((id: string) => router.push({ pathname: '/booking/[id]', params: { id } }), []);
  const share = useCallback(
    (id: string) => {
      const b = data?.find((x) => x.id === id);
      if (b) void shareTripText(b);
    },
    [data],
  );

  // Loading / error / empty: the three states every data screen handles
  if (isLoading) return <CardSkeletonList />;
  if (error && !data) return <ErrorView error={error} onRetry={refetch} />;

  return (
    <Screen edges={[]}>
      <SectionList
        sections={sections}
        keyExtractor={(b) => b.id}
        renderItem={({ item }) => <BookingCard booking={item} onPress={open} onShare={share} />}
        renderSectionHeader={({ section }) => (
          <AppText variant="label" tone="muted" style={[styles.header, { backgroundColor: c.bg }]}>
            {section.title}
          </AppText>
        )}
        ItemSeparatorComponent={() => <View style={styles.sep} />}
        ListHeaderComponent={
          <PhotoHero photo="trips" extraTop={40} style={styles.hero}>
            <AppText variant="title" style={heroText.title}>
              {t('bookings.title')}
            </AppText>
            <AppText style={heroText.soft}>{t('bookings.heroHint')}</AppText>
          </PhotoHero>
        }
        contentContainerStyle={[styles.list, { paddingBottom: tabSpace }]}
        stickySectionHeadersEnabled
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} tintColor={c.primary} />}
        ListEmptyComponent={
          <EmptyView
            icon="airplane-outline"
            title={t('bookings.empty')}
            hint={t('bookings.emptyHint')}
            action={{ title: t('bookings.bookNow'), onPress: () => router.navigate('/home') }}
          />
        }
        ListFooterComponent={
          data?.length ? (
            <AppText variant="caption" tone="muted" center style={styles.footer}>
              {t('bookings.savedOffline')} · {dayjs(dataUpdatedAt).fromNow()}
            </AppText>
          ) : undefined
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { padding: 16, paddingTop: 0, flexGrow: 1 },
  // Full width: cancel the list's side padding
  hero: { marginHorizontal: -16, marginBottom: 8 },
  header: { paddingVertical: 8 },
  sep: { height: 12 },
  footer: { marginTop: 16 },
});
