import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { memo } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import type { Hotel } from '@/features/hotels/types';
import { useTheme } from '@/hooks/useTheme';

import { AmountText } from './AmountText';
import { AppText } from './AppText';

type Props = { hotel: Hotel; onPress: (id: string) => void };

export const HotelCard = memo(function HotelCard({ hotel, onPress }: Props) {
  const { c, radius, shadow } = useTheme();
  const { t } = useTranslation();
  return (
    <Pressable
      onPress={() => onPress(hotel.id)}
      accessibilityRole="button"
      accessibilityLabel={t('a11y.hotel', { name: hotel.name, rating: hotel.rating })}
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: c.card, borderRadius: radius.lg },
        shadow(1),
        pressed && { opacity: 0.85 },
      ]}
    >
      {/* expo-image: disk + memory cache, blurhash placeholder, fade-in. Size is required. */}
      <Image
        source={{ uri: hotel.imageUrl }}
        placeholder={{ blurhash: hotel.blurhash }}
        contentFit="cover"
        transition={250}
        cachePolicy="memory-disk"
        style={styles.image}
        accessibilityIgnoresInvertColors
      />
      <View style={styles.body}>
        <View style={styles.row}>
          <AppText variant="heading" numberOfLines={1} style={styles.flex}>
            {hotel.name}
          </AppText>
          <View style={styles.rating}>
            <Ionicons name="star" size={14} color={c.warning} />
            <AppText variant="label">{hotel.rating.toFixed(1)}</AppText>
          </View>
        </View>
        <AppText variant="caption" tone="muted" numberOfLines={1}>
          {hotel.address}, {hotel.city} · {t('hotels.reviews', { count: hotel.reviews })}
        </AppText>
        <View style={styles.row}>
          <AppText variant="caption" tone="muted" numberOfLines={1} style={styles.flex}>
            {hotel.amenities.slice(0, 3).join(' · ')}
          </AppText>
          <AmountText amount={hotel.pricePerNight} variant="heading" tone="primary" />
          <AppText variant="caption" tone="muted">
            {t('common.perNight')}
          </AppText>
        </View>
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  card: { overflow: 'hidden' },
  image: { width: '100%', height: 160 },
  body: { padding: 14, gap: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  flex: { flex: 1 },
  rating: { flexDirection: 'row', alignItems: 'center', gap: 2 },
});
