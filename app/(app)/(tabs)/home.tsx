import { router } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, Pressable, RefreshControl, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useShallow } from 'zustand/react/shallow';

import { AirportPicker } from '@/components/AirportPicker';
import { AppText } from '@/components/AppText';
import { BookingCard } from '@/components/BookingCard';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { DateField } from '@/components/DateField';
import { IconButton } from '@/components/IconButton';
import { PackageCard } from '@/components/PackageCard';
import { PhotoHero, heroText } from '@/components/PhotoHero';
import { RecentSearchChips } from '@/components/RecentSearchChips';
import { Segmented } from '@/components/Segmented';
import { Skeleton } from '@/components/Skeleton';
import { useTabBarSpace } from '@/components/TabBar';
import { TextField } from '@/components/TextField';
import { useBookings } from '@/features/bookings/api';
import { shareTripText } from '@/features/bookings/ticket';
import { usePackages } from '@/features/packages/api';
import { useTheme } from '@/hooks/useTheme';
import { useAuth } from '@/store/auth';
import { useRecentSearches, type RecentRoute } from '@/store/recentSearches';
import { useSearch } from '@/store/search';
import { dayjs } from '@/utils/date';

type Mode = 'flight' | 'hotel';

/** "/home": search flights or hotels, next trip, holiday packages. */
export default function Home() {
  const tabSpace = useTabBarSpace();
  const { t } = useTranslation();
  const { c, space, radius } = useTheme();
  const { width } = useWindowDimensions(); // updates on rotation / split screen
  const user = useAuth((s) => s.user);
  const [mode, setMode] = useState<Mode>('flight');
  const [picker, setPicker] = useState<'from' | 'to' | null>(null);

  // Select only the fields this screen shows (useShallow = re-render only if one changed).
  // Actions never change, so read them once with getState().
  const { setFrom, setTo, swap, setDate, setPassengers, setHotelCity, setHotelNights } = useSearch.getState();
  const values = useSearch(
    useShallow((s) => ({ from: s.from, to: s.to, date: s.date, passengers: s.passengers, hotelCity: s.hotelCity, hotelNights: s.hotelNights })),
  );
  const search = { ...values, setFrom, setTo, swap, setDate, setPassengers, setHotelCity, setHotelNights };
  const packages = usePackages();
  const bookings = useBookings();

  const nextTrip = useMemo(
    () =>
      bookings.data
        ?.filter((b) => b.status === 'confirmed' && dayjs(b.startAt).isAfter(dayjs()))
        .sort((a, b) => a.startAt.localeCompare(b.startAt))[0],
    [bookings.data],
  );

  // Search = remember the route (for the "Recent" chips), then open results
  const searchFlights = () => {
    const { from, to } = useSearch.getState();
    useRecentSearches.getState().add({ from, to });
    router.push('/flights');
  };
  const searchRecent = (r: RecentRoute) => {
    search.setFrom(r.from);
    search.setTo(r.to);
    searchFlights();
  };

  const openPackage = useCallback((id: string) => router.push(`/package/${id}`), []);
  const openBooking = useCallback((id: string) => router.push(`/booking/${id}`), []);
  const shareBooking = useCallback(
    (id: string) => {
      const b = bookings.data?.find((x) => x.id === id);
      if (b) void shareTripText(b);
    },
    [bookings.data],
  );

  const refreshing = packages.isRefetching || bookings.isRefetching;
  const onRefresh = () => {
    void packages.refetch();
    void bookings.refetch();
  };

  return (
    <View style={[styles.flex, { backgroundColor: c.bg }]}>
      <Animated.ScrollView
        contentContainerStyle={{ paddingBottom: tabSpace }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={c.primary} />}
      >
        <PhotoHero photo="home" extraTop={16} contentStyle={styles.hero}>
          <AppText style={heroText.soft}>{t('home.greeting', { name: user?.name ?? '' })}</AppText>
          <AppText variant="display" style={heroText.title}>
            {t('home.title')}
          </AppText>
        </PhotoHero>

        <Card style={[styles.searchCard, { marginHorizontal: space.md, gap: space.md }]}>
          <Segmented<Mode>
            value={mode}
            onChange={setMode}
            options={[
              { value: 'flight', label: t('home.flights') },
              { value: 'hotel', label: t('home.hotels') },
            ]}
          />

          {mode === 'flight' ? (
            <>
              <View style={styles.routeRow}>
                <Pressable
                  style={[styles.airport, { borderColor: c.border, borderRadius: radius.md }]}
                  onPress={() => setPicker('from')}
                  accessibilityRole="button"
                  accessibilityLabel={`${t('home.from')}: ${search.from.city}`}
                >
                  <AppText variant="caption" tone="muted">{t('home.from')}</AppText>
                  <AppText variant="title">{search.from.code}</AppText>
                  <AppText variant="caption" numberOfLines={1}>{search.from.city}</AppText>
                </Pressable>
                <IconButton
                  icon="swap-horizontal"
                  accessibilityLabel={t('home.swap')}
                  onPress={search.swap}
                  color={c.primary}
                  style={[styles.swap, { backgroundColor: c.primarySoft }]}
                />
                <Pressable
                  style={[styles.airport, { borderColor: c.border, borderRadius: radius.md }]}
                  onPress={() => setPicker('to')}
                  accessibilityRole="button"
                  accessibilityLabel={`${t('home.to')}: ${search.to.city}`}
                >
                  <AppText variant="caption" tone="muted">{t('home.to')}</AppText>
                  <AppText variant="title">{search.to.code}</AppText>
                  <AppText variant="caption" numberOfLines={1}>{search.to.city}</AppText>
                </Pressable>
              </View>
              <DateField label={t('home.date')} value={search.date} onChange={search.setDate} />
              <Stepper label={t('home.passengers')} value={search.passengers} onChange={search.setPassengers} />
              <Button
                title={t('home.searchFlights')}
                icon="search"
                onPress={searchFlights}
                testID="search-flights"
              />
              <RecentSearchChips onPick={searchRecent} />
            </>
          ) : (
            <>
              <TextField
                label={t('home.city')}
                value={search.hotelCity}
                onChangeText={search.setHotelCity}
                icon="location-outline"
                returnKeyType="search"
                onSubmitEditing={() => router.push({ pathname: '/hotels', params: { city: search.hotelCity } })}
              />
              <Stepper label={t('home.nights')} value={search.hotelNights} onChange={search.setHotelNights} />
              <Button
                title={t('home.searchHotels')}
                icon="search"
                onPress={() => router.push({ pathname: '/hotels', params: { city: search.hotelCity } })}
              />
            </>
          )}
        </Card>

        {nextTrip && (
          <Animated.View entering={FadeIn.duration(300)} style={[styles.section, { paddingHorizontal: space.md }]}>
            <AppText variant="heading">{t('home.nextTrip')}</AppText>
            <BookingCard booking={nextTrip} onPress={openBooking} onShare={shareBooking} />
          </Animated.View>
        )}

        <View style={styles.section}>
          <AppText variant="heading" style={{ paddingHorizontal: space.md }}>
            {t('home.packages')}
          </AppText>
          {packages.isLoading ? (
            <View style={{ paddingHorizontal: space.md }}>
              <Skeleton height={200} radius={16} />
            </View>
          ) : (
            <FlatList
              horizontal
              data={packages.data}
              keyExtractor={(p) => p.id}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal: space.md, gap: space.sm + 4 }}
              snapToInterval={width * 0.72 + 12}
              decelerationRate="fast"
              renderItem={({ item }) => <PackageCard pkg={item} onPress={openPackage} width={width * 0.72} />}
            />
          )}
        </View>
      </Animated.ScrollView>

      <AirportPicker
        visible={picker !== null}
        onClose={() => setPicker(null)}
        onSelect={(a) => (picker === 'from' ? search.setFrom(a) : search.setTo(a))}
      />
    </View>
  );
}

function Stepper({ label, value, onChange }: { label: string; value: number; onChange: (n: number) => void }) {
  const { c } = useTheme();
  return (
    <View style={styles.stepper}>
      <AppText variant="label" style={styles.flex}>
        {label}
      </AppText>
      <IconButton icon="remove-circle-outline" accessibilityLabel={`${label} -1`} onPress={() => onChange(value - 1)} color={c.primary} />
      <AppText variant="heading" accessibilityLiveRegion="polite" style={styles.count}>
        {value}
      </AppText>
      <IconButton icon="add-circle-outline" accessibilityLabel={`${label} +1`} onPress={() => onChange(value + 1)} color={c.primary} />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  white: { color: '#fff' },
  hero: { paddingBottom: 76 },
  searchCard: { marginTop: -44 },
  routeRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  airport: { flex: 1, borderWidth: 1, padding: 10 },
  swap: { borderRadius: 22 },
  stepper: { flexDirection: 'row', alignItems: 'center' },
  count: { minWidth: 28, textAlign: 'center' },
  section: { marginTop: 24, gap: 10 },
});
