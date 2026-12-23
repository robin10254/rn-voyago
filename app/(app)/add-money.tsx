import { zodResolver } from '@hookform/resolvers/zod';
import { isAxiosError } from 'axios';
import { router } from 'expo-router';
import { useRef } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import Toast from 'react-native-toast-message';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Screen } from '@/components/Screen';
import { TextField } from '@/components/TextField';
import { useTopUp } from '@/features/wallet/api';
import { topUpSchema, type TopUpForm } from '@/features/wallet/schemas';
import { useTheme } from '@/hooks/useTheme';
import { getErrorMessage } from '@/utils/errors';
import { newIdempotencyKey } from '@/utils/idempotency';
import { formatMoney, parseAmountToPoisha } from '@/utils/money';

const QUICK = ['500', '1000', '2000', '5000'];

/** "/add-money" (modal): top up the wallet. Same idempotency pattern as payments. */
export default function AddMoney() {
  const { t } = useTranslation();
  const { c, radius } = useTheme();
  const topUp = useTopUp();
  const idemKey = useRef<string | null>(null);
  const { control, handleSubmit, setValue, formState: { errors, isSubmitting } } = useForm<TopUpForm>({
    resolver: zodResolver(topUpSchema),
    defaultValues: { amount: '' },
  });

  const onSubmit = async ({ amount }: TopUpForm) => {
    const poisha = parseAmountToPoisha(amount);
    if (poisha === null) return;
    idemKey.current ??= newIdempotencyKey();
    try {
      await topUp.mutateAsync({ body: { amount: poisha }, idempotencyKey: idemKey.current });
      idemKey.current = null;
      Toast.show({ type: 'success', text1: t('wallet.added'), text2: formatMoney(poisha) });
      router.back();
    } catch (e) {
      if (isAxiosError(e) && e.response) idemKey.current = null;
      Toast.show({ type: 'error', text1: getErrorMessage(e) });
    }
  };

  return (
    <Screen
      scroll
      keyboard
      footer={<Button title={t('wallet.addMoney')} onPress={handleSubmit(onSubmit)} loading={isSubmitting} />}
    >
      <Controller
        control={control}
        name="amount"
        render={({ field }) => (
          <TextField
            label={t('wallet.amount')}
            value={field.value}
            onChangeText={field.onChange}
            keyboardType="decimal-pad"
            autoFocus
            error={errors.amount?.message}
          />
        )}
      />
      <View style={styles.row}>
        {QUICK.map((q) => (
          <Pressable
            key={q}
            onPress={() => setValue('amount', q, { shouldValidate: true })}
            accessibilityRole="button"
            style={[styles.chip, { borderColor: c.primary, borderRadius: radius.pill }]}
          >
            <AppText variant="label" tone="primary">
              ৳{q}
            </AppText>
          </Pressable>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  chip: { borderWidth: 1, paddingHorizontal: 14, paddingVertical: 8, minHeight: 40, justifyContent: 'center' },
});
