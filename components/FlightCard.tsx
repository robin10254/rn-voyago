import { Ionicons } from '@expo/vector-icons';
import { memo } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import type { Flight } from '@/features/flights/types';
import { useTheme } from '@/hooks/useTheme';
import { formatDuration, formatTimeInZone } from '@/utils/date';
import { formatMoney } from '@/utils/money';

import { AmountText } from './AmountText';
import { AppText } from './AppText';

type Props = { flight: Flight; onPress: (id: string) => void };

/**
 * Row in a long list -> React.memo, so it re-renders only when ITS flight
 * changes. The parent passes a stable onPress (useCallback) and the id comes
 * back as an argument, so no new function is created per row.
 */
export const FlightCard = memo(function FlightCard({ flight, onPress }: Props) {
  const { c, radius, shadow } = useTheme();
  const { t } = useTranslation();
  const dep = formatTimeInZone(flight.departAt, flight.from.tz);
  const arr = formatTimeInZone(flight.arriveAt, flight.to.tz);

  return (
    <Pressable
      onPress={() => onPress(flight.id)}
      accessibilityRole="button"
      accessibilityLabel={t('a11y.flight', { airline: flight.airline, dep, arr, price: formatMoney(flight.price) })}
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: c.card, borderRadius: radius.lg, borderColor: c.border },
        shadow(1),
        pressed && { opacity: 0.85 },
      ]}
    >
      <View style={styles.top}>
        <View style={[styles.logo, { backgroundColor: c.primarySoft }]}>
          <AppText variant="label" tone="primary">
            {flight.airlineCode}
          </AppText>
        </View>
        <View style={styles.flex}>
          <AppText variant="label" numberOfLines={1} ellipsizeMode="tail">
            {flight.airline}
          </AppText>
          <AppText variant="caption" tone="muted">
            {flight.flightNumber} · {t('flights.baggage', { kg: flight.baggageKg })}
          </AppText>
        </View>
        <View style={styles.right}>
          <AmountText amount={flight.price} variant="heading" tone="primary" />
          <AppText variant="caption" tone="muted" style={styles.strike}>
            {formatMoney(flight.originalPrice)}
          </AppText>
        </View>
      </View>

      <View style={styles.route}>
        <View>
          <AppText variant="title">{dep}</AppText>
          <AppText variant="caption" tone="muted">
            {flight.from.code}
          </AppText>
        </View>
        <View style={styles.middle}>
          <AppText variant="caption" tone="muted">
            {formatDuration(flight.durationMin)}
          </AppText>
          <View style={[styles.line, { backgroundColor: c.border }]}>
            <Ionicons name="airplane" size={14} color={c.primary} style={styles.plane} />
          </View>
          <AppText variant="caption" tone={flight.stops === 0 ? 'success' : 'muted'}>
            {flight.stops === 0 ? t('flights.nonstop') : t('flights.stops', { count: flight.stops })}
          </AppText>
        </View>
        <View style={styles.alignEnd}>
          <AppText variant="title">{arr}</AppText>
          <AppText variant="caption" tone="muted">
            {flight.to.code}
          </AppText>
        </View>
      </View>

      <View style={styles.tags}>
        <AppText variant="caption" tone={flight.refundable ? 'success' : 'muted'}>
          {flight.refundable ? t('flights.refundable') : t('flights.nonRefundable')}
        </AppText>
        {flight.seatsLeft <= 5 && (
          <AppText variant="caption" tone="danger">
            {t('flights.seatsLeft', { count: flight.seatsLeft })}
          </AppText>
        )}
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  card: { padding: 16, gap: 14, borderWidth: StyleSheet.hairlineWidth },
  top: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logo: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1 },
  right: { alignItems: 'flex-end' },
  strike: { textDecorationLine: 'line-through' },
  route: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  middle: { flex: 1, alignItems: 'center', gap: 4 },
  line: { height: 1, alignSelf: 'stretch', marginHorizontal: 8, justifyContent: 'center', alignItems: 'center' },
  plane: { position: 'absolute' },
  alignEnd: { alignItems: 'flex-end' },
  tags: { flexDirection: 'row', justifyContent: 'space-between' },
});
