import { zodResolver } from '@hookform/resolvers/zod';
import { isAxiosError } from 'axios';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useRef } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View, type TextInputInstance } from 'react-native';
import Toast from 'react-native-toast-message';
import { Ionicons } from '@expo/vector-icons';

import { AmountText } from '@/components/AmountText';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { InfoRow } from '@/components/InfoRow';
import { Screen } from '@/components/Screen';
import { Skeleton } from '@/components/Skeleton';
import { ErrorView } from '@/components/StateViews';
import { TextField } from '@/components/TextField';
import { useCreateBooking, useQuote } from '@/features/bookings/api';
import { checkoutSchema, type CheckoutForm } from '@/features/bookings/schemas';
import type { BookingKind, PaymentMethod } from '@/features/bookings/types';
import { notifyLocal } from '@/features/notifications/notifications';
import { useWallet } from '@/features/wallet/api';
import { useAuthorize } from '@/hooks/useAuthorize';
import { useRefreshOnFocus } from '@/hooks/useRefreshOnFocus';
import { useTheme } from '@/hooks/useTheme';
import { useAuth } from '@/store/auth';
import { getErrorMessage } from '@/utils/errors';
import { newIdempotencyKey } from '@/utils/idempotency';
import { formatMoney } from '@/utils/money';

const METHODS: { value: PaymentMethod; icon: keyof typeof Ionicons.glyphMap; labelKey: string }[] = [
  { value: 'wallet', icon: 'wallet', labelKey: 'checkout.payWallet' },
  { value: 'bkash', icon: 'phone-portrait', labelKey: 'checkout.payBkash' },
  { value: 'card', icon: 'card', labelKey: 'checkout.payCard' },
];

/**
 * "/checkout?kind=flight&itemId=..&quantity=2&seats=3A,3B" (seats: flights only)
 * Money rules in action:
 *  - the PRICE comes from the server (POST /quotes); we send only ids
 *  - one idempotency key per attempt, Pay disabled while sending
 *  - wallet payments need Face ID / PIN first
 */
export default function Checkout() {
  const { kind, itemId, quantity, seats } = useLocalSearchParams<{ kind: BookingKind; itemId: string; quantity: string; seats?: string }>();
  const { t } = useTranslation();
  const { c, radius } = useTheme();
  const user = useAuth((s) => s.user);
  const authorize = useAuthorize();

  const quoteReq = useMemo(
    () => ({ kind, itemId, quantity: Number(quantity) || 1, seats: seats ? seats.split(',') : undefined }),
    [kind, itemId, quantity, seats],
  );
  const quote = useQuote(quoteReq);
  const wallet = useWallet();
  const createBooking = useCreateBooking();
  useRefreshOnFocus(quote.refetch); // a quote is single-use; get a fresh one when we come back

  // Kept across re-renders. Reused ONLY when the last try got no answer
  // (timeout / network): then the server may or may not have charged.
  const idemKey = useRef<string | null>(null);

  // Refs to move focus to the next field with the keyboard's "next" key
  const phoneRef = useRef<TextInputInstance>(null);
  const emailRef = useRef<TextInputInstance>(null);
  const passportRef = useRef<TextInputInstance>(null);

  const { control, handleSubmit, watch, setValue, formState: { errors, isSubmitting } } = useForm<CheckoutForm>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: { name: user?.name ?? '', phone: user?.phone ?? '', email: '', passport: '', method: 'wallet' },
  });
  const method = watch('method');

  const onPay = async ({ method: paymentMethod, ...passenger }: CheckoutForm) => {
    const q = quote.data;
    if (!q) return;
    if (paymentMethod === 'wallet' && !(await authorize(t('checkout.authorize', { amount: formatMoney(q.total) })))) return;

    idemKey.current ??= newIdempotencyKey();
    try {
      const res = await createBooking.mutateAsync({
        body: { quoteId: q.id, passenger, paymentMethod },
        idempotencyKey: idemKey.current,
      });
      idemKey.current = null;

      if (res.paymentUrl) {
        // Gateway payment: open bKash / card page
        router.push({
          pathname: '/payment/[id]',
          params: { id: res.booking.payment.id, url: res.paymentUrl, method: paymentMethod, amount: String(q.total) },
        });
        return;
      }
      void notifyLocal(t('bookings.confirmedTitle'), `${res.booking.title} · PNR ${res.booking.pnr}`, `/booking/${res.booking.id}`);
      // Remove search/details/checkout from history, then open the ticket.
      router.dismissAll();
      router.push({ pathname: '/booking/[id]', params: { id: res.booking.id, justBooked: '1' } });
    } catch (e) {
      // Server answered (4xx/5xx) -> outcome is known -> next try is a new attempt.
      if (isAxiosError(e) && e.response) idemKey.current = null;
      if (isAxiosError(e) && e.response?.status === 410) {
        Toast.show({ type: 'info', text1: t('checkout.priceExpired') });
        void quote.refetch();
        return;
      }
      Toast.show({ type: 'error', text1: getErrorMessage(e) });
    }
  };

  if (quote.error) return <ErrorView error={quote.error} onRetry={() => quote.refetch()} />;

  const busy = isSubmitting || createBooking.isPending;
  const q = quote.data;

  return (
    <Screen
      scroll
      keyboard
      footer={
        <Button
          title={q ? t('checkout.payNow', { amount: formatMoney(q.total) }) : t('common.loading')}
          onPress={handleSubmit(onPay)}
          loading={busy}
          disabled={!q || quote.isFetching}
          testID="checkout-pay"
        />
      }
    >
      <Card style={styles.gap}>
        {q ? (
          <>
            <AppText variant="heading">{q.title}</AppText>
            <AppText tone="muted">{q.subtitle}</AppText>
          </>
        ) : (
          <Skeleton height={40} />
        )}
      </Card>

      <Card style={styles.gap}>
        <AppText variant="heading">{t('checkout.passenger')}</AppText>
        <Controller
          control={control}
          name="name"
          render={({ field }) => (
            <TextField
              label={t('checkout.name')}
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              autoCapitalize="words"
              textContentType="name"
              returnKeyType="next"
              onSubmitEditing={() => phoneRef.current?.focus()}
              error={errors.name?.message}
            />
          )}
        />
        <Controller
          control={control}
          name="phone"
          render={({ field }) => (
            <TextField
              ref={phoneRef}
              label={t('checkout.phone')}
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              keyboardType="phone-pad"
              maxLength={11}
              returnKeyType="next"
              onSubmitEditing={() => emailRef.current?.focus()}
              error={errors.phone?.message}
            />
          )}
        />
        <Controller
          control={control}
          name="email"
          render={({ field }) => (
            <TextField
              ref={emailRef}
              label={t('checkout.email')}
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              returnKeyType="next"
              onSubmitEditing={() => passportRef.current?.focus()}
              error={errors.email?.message}
            />
          )}
        />
        <Controller
          control={control}
          name="passport"
          render={({ field }) => (
            <TextField
              ref={passportRef}
              label={t('checkout.passport')}
              value={field.value}
              onChangeText={(v) => field.onChange(v.toUpperCase())}
              onBlur={field.onBlur}
              autoCapitalize="characters"
              autoCorrect={false}
              returnKeyType="done"
              error={errors.passport?.message}
            />
          )}
        />
      </Card>

      <Card style={styles.gap}>
        <AppText variant="heading">{t('checkout.payment')}</AppText>
        {METHODS.map((m) => {
          const active = method === m.value;
          return (
            <Pressable
              key={m.value}
              onPress={() => setValue('method', m.value)}
              accessibilityRole="radio"
              accessibilityState={{ checked: active }}
              style={[
                styles.method,
                { borderColor: active ? c.primary : c.border, borderRadius: radius.md },
                active && { backgroundColor: c.primarySoft },
              ]}
            >
              <Ionicons name={m.icon} size={22} color={c.primary} />
              <View style={styles.flex}>
                <AppText variant="label">{t(m.labelKey)}</AppText>
                {m.value === 'wallet' && wallet.data && (
                  <AppText variant="caption" tone={q && wallet.data.balance < q.total ? 'danger' : 'muted'}>
                    {t('checkout.balance', { amount: formatMoney(wallet.data.balance) })}
                  </AppText>
                )}
              </View>
              <Ionicons name={active ? 'radio-button-on' : 'radio-button-off'} size={22} color={active ? c.primary : c.textMuted} />
            </Pressable>
          );
        })}
      </Card>

      <Card style={styles.gap}>
        <AppText variant="heading">{t('checkout.breakdown')}</AppText>
        {q ? (
          <>
            <InfoRow label={t('checkout.base')} value={<AmountText amount={q.base} variant="label" />} />
            <InfoRow label={t('checkout.tax')} value={<AmountText amount={q.tax} variant="label" />} />
            <InfoRow label={t('checkout.fee')} value={<AmountText amount={q.fee} variant="label" />} />
            {!!q.seatFee && (
              <InfoRow label={t('flights.seatFee')} value={<AmountText amount={q.seatFee} variant="label" />} />
            )}
            <View style={[styles.divider, { backgroundColor: c.border }]} />
            <InfoRow bold label={t('checkout.total')} value={<AmountText amount={q.total} variant="heading" tone="primary" />} />
          </>
        ) : (
          <Skeleton height={90} />
        )}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  gap: { gap: 12 },
  method: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, padding: 12, minHeight: 56 },
  divider: { height: StyleSheet.hairlineWidth },
});
