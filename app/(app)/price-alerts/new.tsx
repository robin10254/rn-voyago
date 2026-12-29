import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import Toast from 'react-native-toast-message';

import { AmountText } from '@/components/AmountText';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Screen } from '@/components/Screen';
import { TextField } from '@/components/TextField';
import { requestNotificationPermission } from '@/features/notifications/notifications';
import { useTheme } from '@/hooks/useTheme';
import { suggestTarget, usePriceAlerts } from '@/store/priceAlerts';
import { useSearch } from '@/store/search';
import { formatDate } from '@/utils/date';
import { formatMoney, parseAmountToPoisha } from '@/utils/money';

/**
 * "/price-alerts/new?lowest=523000" (modal, opened from the results header):
 * alert me when the route + date in the search store gets cheap enough.
 */
export default function NewPriceAlert() {
  const { lowest: lowestParam } = useLocalSearchParams<{ lowest?: string }>();
  const lowest = Number(lowestParam) || null;
  const { t } = useTranslation();
  const { c, radius } = useTheme();
  const from = useSearch((s) => s.from);
  const to = useSearch((s) => s.to);
  const date = useSearch((s) => s.date);

  // Quick picks: 5 / 10 / 20 % under today's cheapest
  const picks = lowest ? [5, 10, 20].map((p) => ({ p, value: Math.floor((lowest * (1 - p / 100)) / 10000) * 10000 })) : [];
  const [text, setText] = useState(lowest ? String(suggestTarget(lowest) / 100) : '');
  const [error, setError] = useState<string>();

  const save = async () => {
    const target = parseAmountToPoisha(text);
    if (!target) return setError(t('budget.invalidAmount'));
    usePriceAlerts.getState().add({ from, to, date, target, lastPrice: lowest });
    void requestNotificationPermission(); // phone: ask now, so the alert can notify later
    Toast.show({ type: 'success', text1: t('priceAlerts.created'), text2: t('priceAlerts.createdHint', { price: formatMoney(target) }) });
    router.back();
  };

  return (
    <Screen scroll keyboard footer={<Button title={t('priceAlerts.save')} icon="notifications" onPress={save} testID="alert-save" />}>
      <Card style={styles.gap}>
        <View style={styles.row}>
          <View style={[styles.bell, { backgroundColor: c.primarySoft }]}>
            <Ionicons name="notifications" size={22} color={c.primary} />
          </View>
          <View style={styles.flex}>
            <AppText variant="heading">
              {from.city} → {to.city}
            </AppText>
            <AppText variant="caption" tone="muted">
              {formatDate(date)}
            </AppText>
          </View>
        </View>
        {lowest !== null && (
          <View style={styles.row}>
            <AppText tone="muted" style={styles.flex}>
              {t('priceAlerts.cheapestNow')}
            </AppText>
            <AmountText amount={lowest} variant="label" />
          </View>
        )}
      </Card>

      <Card style={styles.gap}>
        <AppText variant="heading">{t('priceAlerts.notifyBelow')}</AppText>
        <TextField
          label={t('priceAlerts.targetLabel')}
          value={text}
          onChangeText={setText}
          keyboardType="decimal-pad"
          icon="pricetag-outline"
          error={error}
          returnKeyType="done"
          onSubmitEditing={save}
          testID="alert-target"
        />
        {picks.length > 0 && (
          <View style={styles.picks}>
            {picks.map(({ p, value }) => {
              const active = parseAmountToPoisha(text) === value;
              return (
                <Pressable
                  key={p}
                  onPress={() => setText(String(value / 100))}
                  role="radio"
                  aria-checked={active}
                  accessibilityLabel={t('priceAlerts.pick', { percent: p, price: formatMoney(value) })}
                  style={[
                    styles.pick,
                    { borderRadius: radius.md, borderColor: active ? c.primary : c.border },
                    active && { backgroundColor: c.primarySoft },
                  ]}
                >
                  <AppText variant="label" tone={active ? 'primary' : 'default'}>
                    −{p}%
                  </AppText>
                  <AppText variant="caption" tone="muted">
                    {formatMoney(value)}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        )}
        <AppText variant="caption" tone="muted">
          {t('priceAlerts.howItWorks')}
        </AppText>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  gap: { gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  bell: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  picks: { flexDirection: 'row', gap: 8 },
  pick: { flex: 1, borderWidth: 1.5, paddingVertical: 10, alignItems: 'center', gap: 2 },
});
