import * as Notifications from 'expo-notifications';
import { router, type Href } from 'expo-router';
import { useEffect } from 'react';
import { Platform } from 'react-native';

/** Open the right screen when the user taps a notification (also from a cold start). */
export function useNotificationObserver(enabled: boolean) {
  useEffect(() => {
    if (!enabled || Platform.OS === 'web') return;
    let mounted = true;

    const open = (n: Notifications.Notification) => {
      const url = n.request.content.data?.url;
      if (typeof url === 'string' && url.startsWith('/')) router.push(url as Href); // e.g. '/booking/55'
    };

    // App was opened by tapping a notification
    const last = Notifications.getLastNotificationResponse();
    if (mounted && last?.notification) open(last.notification);

    const sub = Notifications.addNotificationResponseReceivedListener((res) => open(res.notification));
    return () => {
      mounted = false;
      sub.remove();
    };
  }, [enabled]);
}
