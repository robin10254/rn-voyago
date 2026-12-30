import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useLocalSearchParams, type ErrorBoundaryProps } from 'expo-router';
import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Linking, Pressable, StyleSheet, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import Toast from 'react-native-toast-message';

import { AmountText } from '@/components/AmountText';
import { AppText } from '@/components/AppText';
import { BudgetBar } from '@/components/BudgetBar';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { IconButton } from '@/components/IconButton';
import { InfoRow } from '@/components/InfoRow';
import { Screen } from '@/components/Screen';
import { ScreenErrorBoundary } from '@/components/ScreenErrorBoundary';
import { ErrorView, LoadingView } from '@/components/StateViews';
import { StatusBadge } from '@/components/StatusBadge';
import { SuccessAnimation } from '@/components/SuccessAnimation';
import { config } from '@/constants/config';
import { useBooking, useCancelBooking } from '@/features/bookings/api';
import { addTripToCalendar, copyPnr, shareTicketPdf, shareTripText } from '@/features/bookings/ticket';
import { useTheme } from '@/hooks/useTheme';
import { summarizeBudget, useTripBudget } from '@/store/tripBudgets';
import { confirm } from '@/utils/confirm';
import { dayjs, formatDateInZone, formatTimeInZone } from '@/utils/date';
import { getErrorMessage } from '@/utils/errors';
import { newIdempotencyKey } from '@/utils/idempotency';
import { formatMoney } from '@/utils/money';

export function ErrorBoundary(props: ErrorBoundaryProps) {
  return <ScreenErrorBoundary {...props} />;
}

/** "/booking/55" - also opened by deep link voyago://booking/55 and by tapping a push notification. */
export default function BookingDetails() {
  const { id, justBooked } = useLocalSearchParams<{ id: string; justBooked?: string }>();
  const { t } = useTranslation();
  const { c } = useTheme();
  const { data: b, isLoading, error, refetch } = useBooking(id);
  const cancel = useCancelBooking();
  const cancelKey = useRef(newIdempotencyKey());
  const budget = useTripBudget(id);

  if (isLoading) return <LoadingView />;
  if (!b) return <ErrorView error={error} onRetry={refetch} />;

  const canCancel = b.status === 'confirmed' && dayjs(b.startAt).isAfter(dayjs());

  const confirmCancel = async () => {
    const ok = await confirm({
      title: t('bookings.cancelTitle'),
      message: t('bookings.cancelBody'),
      icon: 'close-circle-outline',
      confirmText: t('common.yes'),
      cancelText: t('common.no'),
      destructive: true,
    });
    if (!ok) return;
    cancel.mutate(
      { id: b.id, idempotencyKey: cancelKey.current },
      {
        onSuccess: () => Toast.show({ type: 'success', text1: t('bookings.cancelled') }),
        onError: (e) => Toast.show({ type: 'error', text1: getErrorMessage(e) }),
      },
    );
  };

  return (
    <Screen scroll>
      <Stack.Screen
        options={{
          title: b.pnr,
          // Button in the header
          headerRight: () => (
            <IconButton icon="share-outline" accessibilityLabel={t('bookings.shareTrip')} onPress={() => shareTripText(b)} color={c.primary} />
          ),
        }}
      />

      {justBooked && <SuccessAnimation size={110} />}

      <Card style={styles.ticket}>
        <View style={styles.row}>
          <View style={styles.flex}>
            <AppText variant="title">{b.title}</AppText>
            <AppText tone="muted">{b.subtitle}</AppText>
          </View>
          <StatusBadge status={b.status} />
        </View>
        <View style={[styles.dash, { borderColor: c.border }]} />
        <View style={styles.row}>
          <View style={styles.flex}>
            <AppText variant="caption" tone="muted">{formatDateInZone(b.startAt, b.tz)}</AppText>
            <AppText variant="display">{formatTimeInZone(b.startAt, b.tz)}</AppText>
            <AppText variant="caption" tone="muted" numberOfLines={2}>{b.location}</AppText>
          </View>
          {/* Boarding QR: the gate scans the PNR. Rendered locally, works offline. */}
          <View style={styles.qr} accessibilityLabel={t('a11y.ticketQr', { pnr: b.pnr })}>
            <QRCode value={`VOYAGO:${b.pnr}:${b.id}`} size={110} backgroundColor="#fff" color="#000" />
          </View>
        </View>
        <InfoRow label={t('bookings.pnr')} value={b.pnr} />
        <InfoRow label={t('bookings.passenger')} value={b.passenger.name} />
        <InfoRow label={t('checkout.passport')} value={b.passenger.passport} />
      </Card>

      <Card style={styles.gap}>
        <AppText variant="heading">{t('bookings.paymentInfo')}</AppText>
        <InfoRow label={t('checkout.base')} value={<AmountText amount={b.base} variant="label" />} />
        <InfoRow label={t('checkout.tax')} value={<AmountText amount={b.tax} variant="label" />} />
        <InfoRow label={t('checkout.fee')} value={<AmountText amount={b.fee} variant="label" />} />
        {!!b.seatFee && <InfoRow label={t('flights.seatFee')} value={<AmountText amount={b.seatFee} variant="label" />} />}
        <InfoRow bold label={t('checkout.total')} value={<AmountText amount={b.total} variant="heading" />} />
        <InfoRow label={t('checkout.payment')} value={<StatusBadge status={b.payment.status} />} />
        <InfoRow label={t('payment.transactionId')} value={b.payment.transactionId ?? '-'} />
      </Card>

      <View style={styles.grid}>
        <Action icon="calendar" label={t('bookings.addCalendar')} onPress={() => addTripToCalendar(b)} />
        <Action icon="document-text" label={t('bookings.sharePdf')} onPress={() => shareTicketPdf(b)} />
        <Action icon="copy" label={`${t('common.copy')} ${t('bookings.pnr')}`} onPress={() => copyPnr(b)} />
        <Action icon="call" label={t('bookings.contact')} onPress={() => Linking.openURL(`tel:${b.contactPhone || config.supportPhone}`)} />
      </View>

      {b.status === 'confirmed' && (
        <TripBudgetCard bookingId={b.id} total={b.total} budget={budget} />
      )}

      {canCancel && (
        <Button title={t('bookings.cancel')} variant="danger" icon="close-circle" onPress={confirmCancel} loading={cancel.isPending} />
      )}
    </Screen>
  );
}

/** Small summary on the ticket; tap to open the full budget screen. */
function TripBudgetCard({ bookingId, total, budget }: { bookingId: string; total: number; budget: ReturnType<typeof useTripBudget> }) {
  const { t } = useTranslation();
  const { c } = useTheme();
  const s = summarizeBudget(total, budget);
  const line =
    s.remaining === null
      ? t('budget.summaryNoBudget', { spent: formatMoney(s.spent) })
      : s.remaining >= 0
        ? t('budget.summary', { spent: formatMoney(s.spent), left: formatMoney(s.remaining) })
        : t('budget.summaryOver', { spent: formatMoney(s.spent), over: formatMoney(-s.remaining) });
  return (
    <Pressable
      onPress={() => router.push(`/budget/${bookingId}`)}
      accessibilityRole="button"
      accessibilityLabel={`${t('budget.open')}. ${line}`}
      style={({ pressed }) => pressed && { opacity: 0.7 }}
      testID="open-budget"
    >
      <Card style={styles.gap}>
        <View style={styles.row}>
          <Ionicons name="pie-chart" size={20} color={c.primary} />
          <AppText variant="heading" style={styles.flex}>
            {t('budget.title')}
          </AppText>
          <Ionicons name="chevron-forward" size={18} color={c.textMuted} />
        </View>
        <BudgetBar summary={s} budget={budget.budget} c={c} height={8} />
        <AppText variant="caption" tone={s.status === 'over' ? 'danger' : 'muted'}>
          {line}
        </AppText>
      </Card>
    </Pressable>
  );
}

function Action({ icon, label, onPress }: { icon: keyof typeof Ionicons.glyphMap; label: string; onPress: () => void }) {
  return (
    <Button
      title={label}
      icon={icon}
      variant="secondary"
      onPress={onPress}
      style={styles.half}
    />
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  gap: { gap: 10 },
  ticket: { gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  dash: { borderTopWidth: 1, borderStyle: 'dashed' },
  qr: { padding: 6, backgroundColor: '#fff', borderRadius: 8 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  half: { flexGrow: 1, flexBasis: '45%' },
});
