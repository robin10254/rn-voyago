import { zodResolver } from '@hookform/resolvers/zod';
import { isAxiosError } from 'axios';
import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View, type TextInputInstance } from 'react-native';
import Toast from 'react-native-toast-message';

import { AmountText } from '@/components/AmountText';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { InfoRow } from '@/components/InfoRow';
import { Screen } from '@/components/Screen';
import { SuccessAnimation } from '@/components/SuccessAnimation';
import { TextField } from '@/components/TextField';
import { useRecipient, useTransfer, useWallet } from '@/features/wallet/api';
import { sendMoneySchema, type SendMoneyForm } from '@/features/wallet/schemas';
import type { Transaction } from '@/features/wallet/types';
import { config } from '@/constants/config';
import { useAuthorize } from '@/hooks/useAuthorize';
import { useDebounce } from '@/hooks/useDebounce';
import { useSecureScreen } from '@/hooks/useSecureScreen';
import { getErrorMessage } from '@/utils/errors';
import { newIdempotencyKey } from '@/utils/idempotency';
import { formatMoney, parseAmountToPoisha } from '@/utils/money';

/**
 * "/send-money" (modal). Optional params from a scanned QR: ?to=01…&name=…
 * Amount stays TEXT in the form; converted to integer poisha only on send.
 */
export default function SendMoney() {
  useSecureScreen('send-money');
  const params = useLocalSearchParams<{ to?: string }>();
  const { t } = useTranslation();
  const authorize = useAuthorize();
  const transfer = useTransfer();
  const wallet = useWallet();
  const idemKey = useRef<string | null>(null);
  const amountRef = useRef<TextInputInstance>(null);
  const noteRef = useRef<TextInputInstance>(null);
  const [done, setDone] = useState<Transaction | null>(null);

  const { control, handleSubmit, watch, formState: { errors, isSubmitting } } = useForm<SendMoneyForm>({
    resolver: zodResolver(sendMoneySchema),
    defaultValues: { toPhone: params.to ?? '', amount: '', note: '' },
  });
  const phone = useDebounce(watch('toPhone').trim(), config.searchDebounceMs);
  const recipient = useRecipient(phone);

  const onSubmit = async (form: SendMoneyForm) => {
    const amount = parseAmountToPoisha(form.amount);
    if (amount === null) return;
    const name = recipient.data?.name ?? form.toPhone;
    if (!(await authorize(t('wallet.authorizeSend', { amount: formatMoney(amount), name })))) return;

    idemKey.current ??= newIdempotencyKey();
    try {
      const tx = await transfer.mutateAsync({
        body: { toPhone: form.toPhone, amount, note: form.note || undefined },
        idempotencyKey: idemKey.current,
      });
      idemKey.current = null;
      setDone(tx);
    } catch (e) {
      if (isAxiosError(e) && e.response) idemKey.current = null; // definite answer -> new key next time
      Toast.show({ type: 'error', text1: getErrorMessage(e) });
    }
  };

  if (done) {
    return (
      <Screen scroll contentStyle={styles.center}>
        <SuccessAnimation />
        <AppText variant="title" center>
          {t('wallet.sent')}
        </AppText>
        <AmountText amount={done.amount} variant="display" center />
        <Card style={styles.gap}>
          <InfoRow label={t('wallet.to')} value={done.counterparty ?? '-'} />
          <InfoRow label={t('wallet.reference')} value={done.reference} />
        </Card>
        <Button title={t('common.done')} onPress={() => router.back()} />
      </Screen>
    );
  }

  return (
    <Screen
      scroll
      keyboard
      footer={
        <Button
          title={t('wallet.sendMoney')}
          icon="paper-plane"
          onPress={handleSubmit(onSubmit)}
          loading={isSubmitting || transfer.isPending}
          testID="send-submit"
        />
      }
    >
      {wallet.data && (
        <AppText tone="muted">{t('checkout.balance', { amount: formatMoney(wallet.data.balance) })}</AppText>
      )}
      <Controller
        control={control}
        name="toPhone"
        render={({ field }) => (
          <TextField
            label={t('wallet.to')}
            placeholder="01XXXXXXXXX"
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            keyboardType="phone-pad"
            maxLength={11}
            icon="person-outline"
            returnKeyType="next"
            onSubmitEditing={() => amountRef.current?.focus()}
            error={errors.toPhone?.message ?? (recipient.error ? getErrorMessage(recipient.error) : undefined)}
          />
        )}
      />
      {recipient.data && (
        <AppText variant="label" tone="success">
          {t('wallet.sendingTo', { name: recipient.data.name })}
        </AppText>
      )}
      <Controller
        control={control}
        name="amount"
        render={({ field }) => (
          <TextField
            ref={amountRef}
            label={t('wallet.amount')}
            placeholder="0.00"
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            keyboardType="decimal-pad"
            icon="cash-outline"
            returnKeyType="next"
            onSubmitEditing={() => noteRef.current?.focus()}
            error={errors.amount?.message}
          />
        )}
      />
      <Controller
        control={control}
        name="note"
        render={({ field }) => (
          <TextField
            ref={noteRef}
            label={t('wallet.note')}
            value={field.value}
            onChangeText={field.onChange}
            maxLength={50}
            returnKeyType="done"
            error={errors.note?.message}
          />
        )}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flexGrow: 1, justifyContent: 'center' },
  gap: { gap: 10 },
});
