/**
 * Push notifications: booking confirmed, flight time changed, money received,
 * payment failed. Flow: 1) ask permission 2) get the Expo push token
 * 3) send it to our server. Tapping a notification opens `data.url`.
 *
 * Needs a real phone + dev build for REMOTE push (Expo Go on Android has no
 * remote push). Local notifications (used after a booking) work everywhere
 * except web.
 */
import Constants, { ExecutionEnvironment } from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { api } from '@/services/api';
import { logger } from '@/utils/logger';

const supported = Platform.OS !== 'web';

if (supported) {
  // Show alerts even while the app is open
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

async function ensureAndroidChannel() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync('bookings', {
    name: 'Bookings & payments',
    importance: Notifications.AndroidImportance.HIGH,
    vibrationPattern: [0, 250, 250, 250],
    lightColor: '#1882FF',
  });
}

export async function requestNotificationPermission(): Promise<boolean> {
  if (!supported) return false;
  await ensureAndroidChannel(); // Android 13+: channel must exist before asking
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  const { granted } = await Notifications.requestPermissionsAsync();
  return granted;
}

/** Register this device for remote push and tell the server. Safe to call often. */
export async function registerForPushNotifications() {
  try {
    if (!supported || !Device.isDevice) return; // simulators can't receive push
    if (Constants.executionEnvironment === ExecutionEnvironment.StoreClient && Platform.OS === 'android') return;
    if (!(await requestNotificationPermission())) return;
    const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
    if (!projectId) {
      logger.warn('No EAS projectId: run `eas init` to enable remote push');
      return;
    }
    const { data: pushToken } = await Notifications.getExpoPushTokenAsync({ projectId });
    await api.post('/devices', { pushToken, platform: Platform.OS });
  } catch (e) {
    logger.error('Push registration failed', e);
  }
}

/** Local notification, e.g. right after a booking is confirmed. */
export async function notifyLocal(title: string, body: string, url?: string) {
  if (!supported) return;
  if (!(await requestNotificationPermission())) return;
  await Notifications.scheduleNotificationAsync({
    content: { title, body, data: url ? { url } : {} },
    trigger: Platform.OS === 'android' ? { channelId: 'bookings', seconds: 1, type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL } : null,
  });
}
