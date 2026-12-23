import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { AmountText } from '@/components/AmountText';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { GatewayWebView } from '@/components/GatewayWebView';
import { InfoRow } from '@/components/InfoRow';
import { Screen } from '@/components/Screen';
import { StatusBadge } from '@/components/StatusBadge';
import { SuccessAnimation } from '@/components/SuccessAnimation';
import { usePaymentStatus } from '@/features/payments/api';
import { parseReturnUrl, simulateGatewayIpnIfMock } from '@/features/payments/gateway';
import { notifyLocal } from '@/features/notifications/notifications';
import { useConfirmLeave } from '@/hooks/useConfirmLeave';
import { useTheme } from '@/hooks/useTheme';

/**
 * "/payment/<paymentId>?url=..&method=bkash&amount=.."
 * Stage 1: gateway page in a WebView.
 * Stage 2: gateway sent us back -> ask OUR server for the real status
 *          (polls every 3s while "pending"). Never trust the redirect alone.
 */
export default function Payment() {
  const { id, url, method, amount, verify } = useLocalSearchParams<{
    id: string;
    url?: string;
    method: string;
    amount: string;
    verify?: string;
  }>();
  const { t } = useTranslation();
  const { c } = useTheme();
  const [stage, setStage] = useState<'gateway' | 'verifying'>(verify ? 'verifying' : 'gateway');
  const status = usePaymentStatus(id, stage === 'verifying');
  const payment = status.data;
  const done = payment?.status === 'success' || payment?.status === 'failed';

  const leave = useCallback(() => router.back(), []);
  useConfirmLeave(!done, t('payment.leaveTitle'), t('payment.leaveBody'), leave);

  const onReturn = async (returnUrl: string) => {
    const { paymentId, status: gatewayStatus } = parseReturnUrl(returnUrl);
    await simulateGatewayIpnIfMock(paymentId ?? id, gatewayStatus);
    setStage('verifying');
    if (gatewayStatus === 'success') void notifyLocal('Payment received', 'Your booking is being confirmed', '/bookings');
  };

  if (stage === 'gateway' && url) {
    return (
      <Screen>
        <GatewayWebView paymentUrl={url} paymentId={id} method={method} amount={Number(amount)} onReturn={onReturn} />
      </Screen>
    );
  }

  return (
    <Screen scroll contentStyle={styles.center}>
      {!payment || payment.status === 'pending' ? (
        <View style={styles.block} accessibilityLiveRegion="polite">
          <ActivityIndicator size="large" color={c.primary} />
          <AppText variant="heading" center>
            {t('payment.verifying')}
          </AppText>
          {payment && <StatusBadge status={payment.status} />}
        </View>
      ) : payment.status === 'success' ? (
        <Animated.View entering={FadeIn} style={styles.block}>
          <SuccessAnimation />
          <AppText variant="title" center>
            {t('payment.success')}
          </AppText>
          <AmountText amount={payment.amount} variant="display" center />
          <InfoRow label={t('payment.transactionId')} value={payment.transactionId ?? '-'} />
          <Button
            title={t('payment.viewTrips')}
            onPress={() => {
              // Clear checkout/payment from history so Back doesn't return here
              router.dismissAll();
              router.replace('/bookings');
            }}
            style={styles.full}
          />
        </Animated.View>
      ) : (
        <Animated.View entering={FadeIn} style={styles.block}>
          <StatusBadge status={payment.status} />
          <AppText variant="title" center>
            {t('payment.failed')}
          </AppText>
          <AppText tone="muted" center>
            {t('payment.failedHint')}
          </AppText>
          <Button title={t('common.retry')} onPress={() => router.back()} style={styles.full} />
        </Animated.View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flexGrow: 1, justifyContent: 'center' },
  block: { alignItems: 'center', gap: 16 },
  full: { alignSelf: 'stretch' },
});
