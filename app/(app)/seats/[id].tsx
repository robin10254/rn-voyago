import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { memo, useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';

import { AmountText } from '@/components/AmountText';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Screen } from '@/components/Screen';
import { ErrorView, LoadingView } from '@/components/StateViews';
import { useFlight, useSeatMap } from '@/features/flights/api';
import { isFrontRow, seatFeeOf, sortSeats, toggleSeat } from '@/features/flights/seats';
import { useTheme } from '@/hooks/useTheme';
import { formatMoney } from '@/utils/money';

type SeatState = 'available' | 'selected' | 'taken';

/**
 * "/seats/<flightId>?quantity=2": pick one seat per passenger, then go to checkout.
 * The map comes from the server (GET /flights/:id/seats). The extra cost shown here
 * is only a preview: the quote (POST /quotes) prices and checks the seats again.
 */
export default function SeatSelection() {
  const { id, quantity } = useLocalSearchParams<{ id: string; quantity: string }>();
  const count = Math.max(1, Number(quantity) || 1);
  const { t } = useTranslation();
  const { c } = useTheme();
  const { width } = useWindowDimensions();
  const flight = useFlight(id);
  const map = useSeatMap(id);
  const [selected, setSelected] = useState<string[]>([]);

  const taken = useMemo(() => new Set(map.data?.taken), [map.data]);
  const freeCount = map.data ? map.data.rows * map.data.columns.filter(Boolean).length - taken.size : 0;

  // Stable callback so memoized seats don't re-render when another seat changes
  const onSeat = useCallback(
    (seat: string) => {
      if (Platform.OS !== 'web') void Haptics.selectionAsync();
      setSelected((s) => toggleSeat(s, seat, count));
    },
    [count],
  );

  if (map.isLoading || flight.isLoading) return <LoadingView />;
  if (map.error || !map.data || !flight.data) return <ErrorView error={map.error ?? flight.error} onRetry={map.refetch} />;

  const m = map.data;
  const fee = seatFeeOf(m, selected);
  const done = selected.length === count;
  const remaining = count - selected.length;

  // Seat size from the screen width: fits 320px phones and stays tappable
  const slots = m.columns.length;
  const cabinWidth = Math.min(width, 520) - 32 - 24;
  const gap = 6;
  const size = Math.max(30, Math.min(44, Math.floor((cabinWidth - gap * (slots - 1)) / slots)));

  const goCheckout = () =>
    router.push({
      pathname: '/checkout',
      params: { kind: 'flight', itemId: id, quantity: String(count), seats: sortSeats(selected).join(',') },
    });

  return (
    <Screen
      scroll
      footer={
        <View style={styles.footer}>
          <View style={styles.flex}>
            <AppText variant="caption" tone="muted">
              {t('flights.yourSeats')}
            </AppText>
            <AppText variant="label" numberOfLines={1}>
              {selected.length ? sortSeats(selected).join(', ') : '—'}
            </AppText>
            {fee > 0 && <AmountText amount={fee} variant="caption" tone="primary" />}
          </View>
          <Button
            title={done ? t('flights.continue') : t('flights.pickMore', { count: remaining })}
            onPress={goCheckout}
            disabled={!done}
            style={styles.flex}
            testID="seats-continue"
          />
        </View>
      }
    >
      <Card style={styles.gap}>
        <AppText variant="heading">
          {flight.data.from.code} → {flight.data.to.code}
        </AppText>
        <AppText tone="muted">{t('flights.pickSeats', { count })}</AppText>
        <View style={styles.legend}>
          <Legend label={t('flights.seatAvailable')} box={{ borderColor: c.border, backgroundColor: c.card }} />
          <Legend label={t('flights.seatSelected')} box={{ borderColor: c.primary, backgroundColor: c.primary }} />
          <Legend label={t('flights.seatTaken')} box={{ borderColor: c.skeleton, backgroundColor: c.skeleton }} />
          <Legend label={t('flights.seatExtra', { fee: formatMoney(m.frontFee) })} box={{ borderColor: c.warning, backgroundColor: c.card }} />
        </View>
      </Card>

      {freeCount < count && (
        <AppText tone="danger" center>
          {t('flights.notEnoughSeats', { count: freeCount })}
        </AppText>
      )}

      {/* The cabin: rounded nose on top, then one row per seat row */}
      <Animated.View
        entering={FadeIn.duration(250)}
        style={[styles.cabin, { borderColor: c.border, backgroundColor: c.card, gap }]}
      >
        <View style={styles.nose}>
          <Ionicons name="airplane" size={18} color={c.textMuted} style={styles.noseIcon} />
          <AppText variant="caption" tone="muted">
            {t('flights.cabinFront')}
          </AppText>
        </View>

        <View style={[styles.row, { gap }]}>
          {m.columns.map((col, i) => (
            <AppText key={i} variant="caption" tone="muted" center style={{ width: size }}>
              {col ?? ''}
            </AppText>
          ))}
        </View>

        {Array.from({ length: m.rows }, (_, r) => r + 1).map((row) => (
          <View key={row} style={[styles.row, { gap }]}>
            {m.columns.map((col, i) => {
              if (!col) {
                return (
                  <AppText key={i} variant="caption" tone="muted" center style={{ width: size }}>
                    {row}
                  </AppText>
                );
              }
              const seat = `${row}${col}`;
              const state: SeatState = taken.has(seat) ? 'taken' : selected.includes(seat) ? 'selected' : 'available';
              return (
                <Seat
                  key={seat}
                  seat={seat}
                  state={state}
                  front={isFrontRow(m, seat)}
                  feeText={formatMoney(m.frontFee)}
                  size={size}
                  onPress={onSeat}
                />
              );
            })}
          </View>
        ))}
      </Animated.View>
    </Screen>
  );
}

type SeatProps = {
  seat: string;
  state: SeatState;
  front: boolean;
  feeText: string;
  size: number;
  onPress: (seat: string) => void;
};

/** One seat. memo: tapping a seat re-renders only the seats whose props changed. */
const Seat = memo(function Seat({ seat, state, front, feeText, size, onPress }: SeatProps) {
  const { t } = useTranslation();
  const { c } = useTheme();
  const taken = state === 'taken';
  const selected = state === 'selected';

  const label = taken
    ? t('flights.seatTakenLabel', { seat })
    : front
      ? t('flights.seatExtraLabel', { seat, fee: feeText })
      : t('flights.seatLabel', { seat });

  return (
    <Pressable
      onPress={() => onPress(seat)}
      disabled={taken}
      // A toggle: screen readers announce "checked" / "not checked"
      role="checkbox"
      accessibilityLabel={label}
      aria-checked={selected}
      aria-disabled={taken}
      hitSlop={2}
      style={({ pressed }) => [
        styles.seat,
        {
          width: size,
          height: size,
          borderColor: selected ? c.primary : taken ? c.skeleton : front ? c.warning : c.border,
          backgroundColor: selected ? c.primary : taken ? c.skeleton : c.card,
          transform: [{ scale: pressed ? 0.9 : 1 }],
        },
      ]}
    >
      {selected ? (
        <Animated.View entering={ZoomIn.duration(160)}>
          <Ionicons name="checkmark" size={size * 0.5} color={c.onPrimary} />
        </Animated.View>
      ) : taken ? (
        <Ionicons name="close" size={size * 0.4} color={c.textMuted} />
      ) : null}
    </Pressable>
  );
});

function Legend({ label, box }: { label: string; box: { borderColor: string; backgroundColor: string } }) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.legendBox, box]} />
      <AppText variant="caption">{label}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  gap: { gap: 8 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 4 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendBox: { width: 16, height: 16, borderRadius: 5, borderWidth: 2 },
  cabin: {
    alignSelf: 'center',
    alignItems: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    borderTopLeftRadius: 120,
    borderTopRightRadius: 120,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    paddingHorizontal: 12,
    paddingTop: 36,
    paddingBottom: 20,
  },
  nose: { alignItems: 'center', gap: 2, marginBottom: 8 },
  noseIcon: { transform: [{ rotate: '-90deg' }] },
  row: { flexDirection: 'row', alignItems: 'center' },
  seat: {
    borderWidth: 2,
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
    borderBottomLeftRadius: 5,
    borderBottomRightRadius: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: { flexDirection: 'row', alignItems: 'center', gap: 12 },
});
