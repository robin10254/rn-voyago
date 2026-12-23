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
  const ret = (status: string) => onReturn(`${paymentReturnUrl()}?paymentId=${paymentId}&status=${status}`);
  return (
    <View style={styles.wrap}>
      <Card style={styles.card}>
        <AppText variant="heading">{method === 'bkash' ? 'bKash' : 'Card'} sandbox</AppText>
        <AppText variant="title">{formatMoney(amount)}</AppText>
        <AppText tone="muted">Web preview of the payment gateway. No real money moves.</AppText>
        <Button title="Pay now" onPress={() => ret('success')} />
        <Button title="Simulate failure" variant="ghost" onPress={() => ret('failed')} />
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, padding: 16, justifyContent: 'center' },
  card: { gap: 12 },
});
