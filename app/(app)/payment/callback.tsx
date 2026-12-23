import { Redirect, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';

import { LoadingView } from '@/components/StateViews';
import { simulateGatewayIpnIfMock } from '@/features/payments/gateway';

/**
 * Deep link target: voyago://payment/callback?paymentId=..&status=..
 * Used when the gateway was opened in the system browser
 * (expo-web-browser) instead of the in-app WebView. It just forwards to the
 * payment screen in "verify" mode, which asks the server for the real status.
 */
export default function PaymentCallback() {
  const { paymentId, status } = useLocalSearchParams<{ paymentId?: string; status?: string }>();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!paymentId) return;
    void simulateGatewayIpnIfMock(paymentId, status).finally(() => setReady(true));
  }, [paymentId, status]);

  if (!paymentId) return <Redirect href="/bookings" />;
  if (!ready) return <LoadingView />;
  return <Redirect href={{ pathname: '/payment/[id]', params: { id: paymentId, verify: '1', method: '', amount: '0' } }} />;
}
