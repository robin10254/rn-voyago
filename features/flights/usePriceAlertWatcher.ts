/**
 * Checks the saved price alerts against today's cheapest fare:
 * when the app starts, when it comes back to the foreground, and every
 * minute while it is open. A hit shows a toast (and a local notification
 * on a phone) once per alert.
 */
import { useEffect } from 'react';
import { AppState } from 'react-native';
import Toast from 'react-native-toast-message';

import { notifyLocal } from '@/features/notifications/notifications';
import i18n from '@/services/i18n';
import { alertStatus, applyPrice, usePriceAlerts } from '@/store/priceAlerts';
import { logger } from '@/utils/logger';
import { formatMoney } from '@/utils/money';

import { flightsApi } from './api';

const EVERY_MS = 60 * 1000;
let running = false; // one check at a time, even if two triggers fire together

export async function checkPriceAlerts() {
  if (running) return;
  running = true;
  try {
    const { alerts, update } = usePriceAlerts.getState();
    for (const a of alerts) {
      if (alertStatus(a) !== 'watching') continue;
      const page = await flightsApi.search(
        { from: a.from.code, to: a.to.code, date: a.date, passengers: 1, cabin: 'economy', sort: 'price', airlines: [], maxStops: null },
        1,
      );
      const lowest = page.items[0]?.price;
      if (lowest === undefined) continue;
      const { alert, fired } = applyPrice(a, lowest, new Date().toISOString());
      update(alert);
      if (fired) {
        const title = i18n.t('priceAlerts.firedTitle', { route: `${a.from.code} → ${a.to.code}` });
        const body = i18n.t('priceAlerts.firedBody', { price: formatMoney(lowest) });
        Toast.show({ type: 'success', text1: title, text2: body, visibilityTime: 6000 });
        void notifyLocal(title, body, '/price-alerts');
      }
    }
  } catch (e) {
    logger.warn('Price alert check failed', e); // offline etc.: try again next time
  } finally {
    running = false;
  }
}

export function usePriceAlertWatcher(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;
    void checkPriceAlerts();
    const timer = setInterval(() => void checkPriceAlerts(), EVERY_MS);
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') void checkPriceAlerts();
    });
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, [enabled]);
}
