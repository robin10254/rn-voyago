import { Ionicons } from '@expo/vector-icons';
import { memo } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import ReanimatedSwipeable from 'react-native-gesture-handler/ReanimatedSwipeable';

import type { Booking } from '@/features/bookings/types';
import { useTheme } from '@/hooks/useTheme';
import { formatDateInZone, formatTimeInZone } from '@/utils/date';

import { AmountText } from './AmountText';
import { AppText } from './AppText';
import { StatusBadge } from './StatusBadge';

type Props = { booking: Booking; onPress: (id: string) => void; onShare: (id: string) => void };

const KIND_ICON = { flight: 'airplane', hotel: 'bed', package: 'sunny' } as const;

/** Swipe left (react-native-gesture-handler) to reveal a quick Share action. */
export const BookingCard = memo(function BookingCard({ booking, onPress, onShare }: Props) {
  const { c, radius } = useTheme();
  const { t } = useTranslation();

  return (
    <ReanimatedSwipeable
      friction={2}
      rightThreshold={40}
      containerStyle={{ borderRadius: radius.lg }}
      renderRightActions={() => (
        <Pressable
          onPress={() => onShare(booking.id)}
          accessibilityRole="button"
          accessibilityLabel={t('bookings.shareTrip')}
          style={[styles.action, { backgroundColor: c.primary }]}
        >
          <Ionicons name="share-social" size={22} color={c.onPrimary} />
          <AppText variant="caption" tone="onPrimary">
            {t('common.share')}
          </AppText>
        </Pressable>
      )}
    >
      <Pressable
        onPress={() => onPress(booking.id)}
        accessibilityRole="button"
        accessibilityHint={t('a11y.opensTicket')}
        style={({ pressed }) => [
          styles.card,
          { backgroundColor: c.card, borderRadius: radius.lg, borderColor: c.border },
          pressed && { opacity: 0.85 },
        ]}
      >
        <View style={[styles.icon, { backgroundColor: c.primarySoft }]}>
          <Ionicons name={KIND_ICON[booking.kind]} size={20} color={c.primary} />
        </View>
        <View style={styles.flex}>
          <AppText variant="heading" numberOfLines={1}>
            {booking.title}
          </AppText>
          <AppText variant="caption" tone="muted" numberOfLines={1}>
            {formatDateInZone(booking.startAt, booking.tz)} · {formatTimeInZone(booking.startAt, booking.tz)} ·{' '}
            {t('bookings.pnr')} {booking.pnr}
          </AppText>
          <View style={styles.row}>
            <StatusBadge status={booking.status} />
            <AmountText amount={booking.total} variant="label" />
          </View>
        </View>
      </Pressable>
    </ReanimatedSwipeable>
  );
});

const styles = StyleSheet.create({
  card: { flexDirection: 'row', gap: 12, padding: 14, borderWidth: StyleSheet.hairlineWidth },
  icon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1, gap: 4 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  action: { width: 88, alignItems: 'center', justifyContent: 'center', gap: 4, borderRadius: 16, marginLeft: 8 },
});
