import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as Location from 'expo-location';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Linking, Platform, StyleSheet, View } from 'react-native';
import Toast from 'react-native-toast-message';

import { AmountText } from '@/components/AmountText';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { HotelMap } from '@/components/HotelMap';
import { Screen } from '@/components/Screen';
import { ErrorView, LoadingView } from '@/components/StateViews';
import { useHotel } from '@/features/hotels/api';
import { useTheme } from '@/hooks/useTheme';
import { useSearch } from '@/store/search';

/** Haversine distance in km (straight line). */
function distanceKm(a: { latitude: number; longitude: number }, b: { latitude: number; longitude: number }) {
  const R = 6371;
  const dLat = ((b.latitude - a.latitude) * Math.PI) / 180;
  const dLon = ((b.longitude - a.longitude) * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((a.latitude * Math.PI) / 180) * Math.cos((b.latitude * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** "/hotel/ht-001": photo, map, distance from me, call / website / directions. */
export default function HotelDetails() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useTranslation();
  const { c, radius } = useTheme();
  const nights = useSearch((s) => s.hotelNights);
  const { data: hotel, isLoading, error, refetch } = useHotel(id);
  const [me, setMe] = useState<{ latitude: number; longitude: number } | null>(null);
  const [locating, setLocating] = useState(false);

  if (isLoading) return <LoadingView />;
  if (error || !hotel) return <ErrorView error={error} onRetry={refetch} />;

  // Ask permission only when the user taps the button, and handle "no" nicely.
  const findMe = async () => {
    setLocating(true);
    try {
      const { granted } = await Location.requestForegroundPermissionsAsync();
      if (!granted) {
        Toast.show({ type: 'error', text1: t('hotels.locationDenied'), text2: 'Settings > Voyago > Location' });
        return;
      }
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      setMe({ latitude: pos.coords.latitude, longitude: pos.coords.longitude });
    } catch {
      Toast.show({ type: 'error', text1: t('common.somethingWrong') });
    } finally {
      setLocating(false);
    }
  };

  const directions = () => {
    const { latitude: lat, longitude: lng } = hotel;
    const url = Platform.select({
      ios: `maps://?daddr=${lat},${lng}`,
      android: `geo:${lat},${lng}?q=${lat},${lng}(${encodeURIComponent(hotel.name)})`,
      default: `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`,
    });
    void Linking.openURL(url);
  };

  return (
    <Screen
      scroll
      contentStyle={styles.noTopPad}
      footer={
        <View style={styles.footer}>
          <View style={styles.flex}>
            <AmountText amount={hotel.pricePerNight} variant="title" tone="primary" />
            <AppText variant="caption" tone="muted">
              {t('common.perNight')} · {t('common.nights', { count: nights })}
            </AppText>
          </View>
          <Button
            title={t('hotels.book')}
            onPress={() => router.push({ pathname: '/checkout', params: { kind: 'hotel', itemId: hotel.id, quantity: String(nights) } })}
            style={styles.flex}
          />
        </View>
      }
    >
      <Stack.Screen options={{ title: hotel.name }} />
      <Image
        source={{ uri: hotel.imageUrl }}
        placeholder={{ blurhash: hotel.blurhash }}
        contentFit="cover"
        transition={300}
        style={[styles.image, { borderRadius: radius.lg }]}
      />
      <View style={styles.gap}>
        <AppText variant="title">{hotel.name}</AppText>
        <View style={styles.row}>
          <Ionicons name="star" size={16} color={c.warning} />
          <AppText variant="label">{hotel.rating.toFixed(1)}</AppText>
          <AppText tone="muted">· {t('hotels.reviews', { count: hotel.reviews })}</AppText>
        </View>
        <AppText tone="muted">{hotel.roomType}</AppText>
      </View>

      <Card style={styles.gap}>
        <AppText variant="heading">{t('hotels.amenities')}</AppText>
        <View style={styles.wrap}>
          {hotel.amenities.map((a) => (
            <View key={a} style={[styles.pill, { backgroundColor: c.primarySoft, borderRadius: radius.pill }]}>
              <AppText variant="caption" tone="primary">{a}</AppText>
            </View>
          ))}
        </View>
      </Card>

      <Card style={styles.gap}>
        <AppText variant="heading">{t('hotels.location')}</AppText>
        <AppText tone="muted">{hotel.address}, {hotel.city}</AppText>
        <HotelMap latitude={hotel.latitude} longitude={hotel.longitude} title={hotel.name} user={me} />
        {me ? (
          <AppText variant="label" tone="primary">
            {t('hotels.distance', { km: distanceKm(me, hotel).toFixed(1) })}
          </AppText>
        ) : (
          <Button title={t('hotels.nearMe')} icon="locate" variant="secondary" onPress={findMe} loading={locating} />
        )}
        <Button title={t('hotels.directions')} icon="navigate" variant="ghost" onPress={directions} />
      </Card>

      <View style={styles.actions}>
        <Button title={t('common.call')} icon="call" variant="secondary" onPress={() => Linking.openURL(`tel:${hotel.phone}`)} style={styles.flex} />
        <Button title={t('common.website')} icon="globe-outline" variant="secondary" onPress={() => Linking.openURL(hotel.website)} style={styles.flex} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  noTopPad: { paddingTop: 16 },
  image: { width: '100%', height: 220 },
  gap: { gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pill: { paddingHorizontal: 10, paddingVertical: 4 },
  footer: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  actions: { flexDirection: 'row', gap: 12 },
});
