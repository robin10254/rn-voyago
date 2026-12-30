import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { paymentReturnUrl } from '@/features/payments/gateway';
import { formatMoney } from '@/utils/money';

import { AppText } from './AppText';
import { Button } from './Button';
import { Card } from './Card';

type Props = {
  paymentUrl: string;
  paymentId: string;
  method: string;
  amount: number;
  onReturn: (url: string) => void;
};

/** react-native-webview doesn't run on web: simulate the gateway page with buttons. */
export function GatewayWebView({ paymentId, method, amount, onReturn }: Props) {
  const { t } = useTranslation();
  const ret = (status: string) => onReturn(`${paymentReturnUrl()}?paymentId=${paymentId}&status=${status}`);
  return (
    <View style={styles.wrap}>
      <Card style={styles.card}>
        <AppText variant="heading">{t('payment.sandboxTitle', { method: method === 'bkash' ? 'bKash' : t('payment.cardName') })}</AppText>
        <AppText variant="title">{formatMoney(amount)}</AppText>
        <AppText tone="muted">{t('payment.sandboxHint')}</AppText>
        <Button title={t('payment.sandboxPay')} onPress={() => ret('success')} />
        <Button title={t('payment.sandboxFail')} variant="ghost" onPress={() => ret('failed')} />
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, padding: 16, justifyContent: 'center' },
  card: { gap: 12 },
});
