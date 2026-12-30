import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useLocalSearchParams, type ErrorBoundaryProps } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Linking, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { AmountText } from '@/components/AmountText';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { InfoRow } from '@/components/InfoRow';
import { Screen } from '@/components/Screen';
import { ScreenErrorBoundary } from '@/components/ScreenErrorBoundary';
import { ErrorView, LoadingView } from '@/components/StateViews';
import { useFlight } from '@/features/flights/api';
import { useTheme } from '@/hooks/useTheme';
import { useSearch } from '@/store/search';
import { formatDateInZone, formatDuration, formatTimeInZone } from '@/utils/date';

export function ErrorBoundary(props: ErrorBoundaryProps) {
  return <ScreenErrorBoundary {...props} />;
}

/** "/flight/123" (also a deep link: voyago://flight/123) */
export default function FlightDetails() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useTranslation();
  const { c } = useTheme();
  const passengers = useSearch((s) => s.passengers);
  const { data: flight, isLoading, error, refetch } = useFlight(id);

  if (isLoading) return <LoadingView />;
  if (error || !flight) return <ErrorView error={error} onRetry={refetch} />;

  return (
    <Screen
      scroll
      footer={
        <View style={styles.footer}>
          <View style={styles.flex}>
            <AmountText amount={flight.price} variant="title" tone="primary" />
            <AppText variant="caption" tone="muted">
              × {passengers}
            </AppText>
          </View>
          <Button
            title={t('flights.book')}
            onPress={() =>
              // Flights: pick seats first, then checkout
              router.push({ pathname: '/seats/[id]', params: { id: flight.id, quantity: String(passengers) } })
            }
            style={styles.flex}
          />
        </View>
      }
    >
      {/* Change the header title from inside the screen */}
      <Stack.Screen options={{ title: `${flight.airline} ${flight.flightNumber}` }} />

      <Animated.View entering={FadeInDown.duration(300)}>
        <Card style={styles.gap}>
          <AppText variant="caption" tone="muted">
            {formatDateInZone(flight.departAt, flight.from.tz)}
          </AppText>
          <View style={styles.route}>
            <Endpoint time={formatTimeInZone(flight.departAt, flight.from.tz)} code={flight.from.code} name={flight.from.name} />
            <View style={styles.center}>
              <Ionicons name="airplane" size={22} color={c.primary} />
              <AppText variant="caption" tone="muted">
                {formatDuration(flight.durationMin)}
              </AppText>
            </View>
            <Endpoint time={formatTimeInZone(flight.arriveAt, flight.to.tz)} code={flight.to.code} name={flight.to.name} end />
          </View>
          <AppText variant="caption" tone="muted">
            {t('flights.localTime')}
          </AppText>
        </Card>
      </Animated.View>

      <Card style={styles.gap}>
        <InfoRow label={t('flights.duration')} value={formatDuration(flight.durationMin)} />
        <InfoRow label={t('flights.maxStops')} value={flight.stops === 0 ? t('flights.nonstop') : t('flights.stops', { count: flight.stops })} />
        <InfoRow label={t('flights.baggageLabel')} value={t('flights.baggage', { kg: flight.baggageKg })} />
        <InfoRow label={t('flights.fareLabel')} value={flight.refundable ? t('flights.refundable') : t('flights.nonRefundable')} />
        <InfoRow label={t('flights.seatsLabel')} value={t('flights.seatsLeft', { count: flight.seatsLeft })} />
      </Card>

      <View style={styles.actions}>
        <Button
          title={t('flights.callAirline')}
          icon="call"
          variant="secondary"
          onPress={() => Linking.openURL(`tel:${flight.airlinePhone}`)}
          style={styles.flex}
        />
        <Button
          title={t('common.website')}
          icon="globe-outline"
          variant="secondary"
          onPress={() => Linking.openURL(flight.airlineWebsite)}
          style={styles.flex}
        />
      </View>
    </Screen>
  );
}

function Endpoint({ time, code, name, end }: { time: string; code: string; name: string; end?: boolean }) {
  return (
    <View style={[styles.flex, end && { alignItems: 'flex-end' }]}>
      <AppText variant="display">{time}</AppText>
      <AppText variant="heading">{code}</AppText>
      <AppText variant="caption" tone="muted" numberOfLines={2} style={end && { textAlign: 'right' }}>
        {name}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  gap: { gap: 12 },
  route: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  center: { alignItems: 'center', gap: 4 },
  footer: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  actions: { flexDirection: 'row', gap: 12 },
});
