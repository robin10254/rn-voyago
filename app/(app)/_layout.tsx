import { Redirect, Stack } from 'expo-router';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';

import { LockScreen } from '@/components/LockScreen';
import { PinPromptHost } from '@/components/PinPromptHost';
import { registerForPushNotifications } from '@/features/notifications/notifications';
import { usePriceAlertWatcher } from '@/features/flights/usePriceAlertWatcher';
import { useNotificationObserver } from '@/features/notifications/useNotificationObserver';
import { useAutoLock } from '@/hooks/useAutoLock';
import { useAuth } from '@/store/auth';
import { useSettings } from '@/store/settings';

/**
 * Everything after login lives in this group. This layout is the auth gate:
 * not logged in -> <Redirect href="/login" />. It also mounts app-wide
 * security pieces (auto lock, lock screen, PIN prompt) and push handling.
 */
export default function AppLayout() {
  const status = useAuth((s) => s.status);
  const notificationsEnabled = useSettings((s) => s.notificationsEnabled);
  const { t } = useTranslation();
  const signedIn = status === 'signedIn';

  useAutoLock();
  useNotificationObserver(signedIn);
  usePriceAlertWatcher(signedIn);

  useEffect(() => {
    if (signedIn && notificationsEnabled) void registerForPushNotifications();
  }, [signedIn, notificationsEnabled]);

  if (!signedIn) return <Redirect href="/login" />;

  return (
    <>
      <Stack screenOptions={{ headerBackTitle: t('common.close'), headerTitleStyle: { fontFamily: 'Inter_600SemiBold' } }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="flights/index" options={{ title: '' }} />
        <Stack.Screen name="flight/[id]" options={{ title: '' }} />
        <Stack.Screen name="seats/[id]" options={{ title: t('flights.chooseSeats') }} />
        <Stack.Screen name="hotels/index" options={{ title: t('home.hotels') }} />
        <Stack.Screen name="hotel/[id]" options={{ title: '' }} />
        <Stack.Screen name="package/[id]" options={{ title: '' }} />
        <Stack.Screen name="checkout" options={{ title: t('checkout.title') }} />
        <Stack.Screen name="price-alerts/index" options={{ title: t('priceAlerts.title') }} />
        <Stack.Screen name="price-alerts/new" options={{ title: t('priceAlerts.create'), presentation: 'modal' }} />
        {/* No swipe-back during payment (Android back is handled in the screen) */}
        <Stack.Screen name="payment/[id]" options={{ title: t('payment.title'), gestureEnabled: false, headerBackVisible: false }} />
        <Stack.Screen name="payment/callback" options={{ headerShown: false }} />
        <Stack.Screen name="booking/[id]" options={{ title: '' }} />
        <Stack.Screen name="budget/[id]" options={{ title: t('budget.title') }} />
        <Stack.Screen name="transaction/[id]" options={{ title: t('wallet.receipt'), presentation: 'modal' }} />
        <Stack.Screen name="send-money" options={{ title: t('wallet.sendMoney'), presentation: 'modal' }} />
        <Stack.Screen name="add-money" options={{ title: t('wallet.topUpTitle'), presentation: 'modal' }} />
        <Stack.Screen name="receive" options={{ title: t('wallet.receiveTitle'), presentation: 'modal' }} />
        <Stack.Screen name="scan" options={{ title: t('wallet.scanTitle'), presentation: 'fullScreenModal' }} />
        <Stack.Screen name="pay" options={{ headerShown: false }} />
        <Stack.Screen name="security-setup" options={{ title: t('security.setupTitle'), headerBackVisible: false, gestureEnabled: false }} />
      </Stack>
      <PinPromptHost />
      <LockScreen />
    </>
  );
}
