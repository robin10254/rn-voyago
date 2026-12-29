import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, RefreshControl, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut, LinearTransition } from 'react-native-reanimated';

import { AmountText } from '@/components/AmountText';
import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { IconButton } from '@/components/IconButton';
import { Screen } from '@/components/Screen';
import { EmptyView } from '@/components/StateViews';
import { checkPriceAlerts } from '@/features/flights/usePriceAlertWatcher';
import { useTheme } from '@/hooks/useTheme';
import { alertStatus, usePriceAlerts, type AlertStatus, type PriceAlert } from '@/store/priceAlerts';
import { useSearch } from '@/store/search';
import { dayjs, formatDate } from '@/utils/date';

/** "/price-alerts": every saved alert, its status and the last price seen. */
export default function PriceAlerts() {
  const { t } = useTranslation();
  const { c } = useTheme();
  const alerts = usePriceAlerts((s) => s.alerts);
  const [refreshing, setRefreshing] = useState(false);

  const refresh = async () => {
    setRefreshing(true);
    await checkPriceAlerts();
    setRefreshing(false);
  };

  // Tap an alert: put its route + date in the search form and show the results
  const open = (a: PriceAlert) => {
    const s = useSearch.getState();
    s.setFrom(a.from);
    s.setTo(a.to);
    s.setDate(a.date);
    router.push('/flights');
  };

  if (alerts.length === 0) {
    return (
      <Screen>
        <EmptyView icon="notifications-off-outline" title={t('priceAlerts.emptyTitle')} hint={t('priceAlerts.emptyBody')} />
      </Screen>
    );
  }

  return (
    <Screen scroll refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={c.primary} />}>
      <AppText variant="caption" tone="muted">
        {t('priceAlerts.listHint')}
      </AppText>
      {alerts.map((a) => (
        <Animated.View key={a.id} entering={FadeIn} exiting={FadeOut} layout={LinearTransition}>
          <AlertRow alert={a} onOpen={open} />
        </Animated.View>
      ))}
    </Screen>
  );
}

function AlertRow({ alert: a, onOpen }: { alert: PriceAlert; onOpen: (a: PriceAlert) => void }) {
  const { t } = useTranslation();
  const { c, radius } = useTheme();
  const status = alertStatus(a);
  const look: Record<AlertStatus, { color: string; bg: string; icon: keyof typeof Ionicons.glyphMap }> = {
    watching: { color: c.primary, bg: c.primarySoft, icon: 'eye-outline' },
    triggered: { color: c.success, bg: c.primarySoft, icon: 'trending-down' },
    expired: { color: c.textMuted, bg: c.skeleton, icon: 'time-outline' },
  };
  const s = look[status];
  const route = `${a.from.code} → ${a.to.code}`;

  return (
    // The row and the trash button are siblings: a button inside a button is invalid on web
    <Card style={[styles.card, status === 'expired' && { opacity: 0.6 }]}>
      <Pressable
        onPress={() => onOpen(a)}
        disabled={status === 'expired'}
        accessibilityRole="button"
        accessibilityLabel={`${route}, ${formatDate(a.date)}, ${t(`priceAlerts.status_${status}`)}`}
        style={({ pressed }) => [styles.main, pressed && { opacity: 0.7 }]}
      >
        <View style={[styles.icon, { backgroundColor: s.bg }]}>
          <Ionicons name={s.icon} size={20} color={s.color} />
        </View>
        <View style={styles.flex}>
          <AppText variant="label">
            {route} · {formatDate(a.date)}
          </AppText>
          <View style={styles.line}>
            <AppText variant="caption" tone="muted">
              {t('priceAlerts.target')}{' '}
            </AppText>
            <AmountText amount={a.target} variant="caption" />
            {a.lastPrice !== null && (
              <>
                <AppText variant="caption" tone="muted">
                  {'  ·  '}
                  {t('priceAlerts.now')}{' '}
                </AppText>
                <AmountText amount={a.lastPrice} variant="caption" tone={a.lastPrice <= a.target ? 'success' : undefined} />
              </>
            )}
          </View>
          <View style={[styles.badge, { backgroundColor: s.bg, borderRadius: radius.pill }]}>
            <AppText variant="caption" style={{ color: s.color }}>
              {t(`priceAlerts.status_${status}`)}
              {a.lastCheckedAt && status === 'watching' ? ` · ${t('priceAlerts.checked', { when: dayjs(a.lastCheckedAt).fromNow() })}` : ''}
            </AppText>
          </View>
        </View>
      </Pressable>
      <IconButton
        icon="trash-outline"
        accessibilityLabel={t('priceAlerts.remove', { route })}
        onPress={() => usePriceAlerts.getState().remove(a.id)}
        color={c.textMuted}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 4 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  main: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
  icon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  line: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' },
  badge: { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 2 },
});
