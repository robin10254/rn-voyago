import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut, LinearTransition } from 'react-native-reanimated';
import Toast from 'react-native-toast-message';

import { AmountText } from '@/components/AmountText';
import { AppText } from '@/components/AppText';
import { BudgetBar, sliceMeta } from '@/components/BudgetBar';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { IconButton } from '@/components/IconButton';
import { Screen } from '@/components/Screen';
import { ErrorView, LoadingView } from '@/components/StateViews';
import { TextField } from '@/components/TextField';
import { useBooking } from '@/features/bookings/api';
import { useTheme } from '@/hooks/useTheme';
import {
  EXPENSE_CATEGORIES,
  summarizeBudget,
  useTripBudget,
  useTripBudgets,
  type ExpenseCategory,
} from '@/store/tripBudgets';
import { dayjs } from '@/utils/date';
import { formatMoney, parseAmountToPoisha } from '@/utils/money';

/**
 * "/budget/<bookingId>": set a budget for the trip and log what you spend.
 * Saved on this device only. The booking price counts as the first expense.
 */
export default function TripBudgetScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useTranslation();
  const { c, radius } = useTheme();
  const { data: booking, isLoading, error, refetch } = useBooking(id);
  const entry = useTripBudget(id);
  const { setBudget, addExpense, removeExpense } = useTripBudgets.getState();

  // Amounts stay TEXT while typing; they become integer poisha only on save
  const [budgetText, setBudgetText] = useState(entry.budget ? String(entry.budget / 100) : '');
  const [budgetError, setBudgetError] = useState<string>();
  const [category, setCategory] = useState<ExpenseCategory>('food');
  const [amountText, setAmountText] = useState('');
  const [amountError, setAmountError] = useState<string>();
  const [note, setNote] = useState('');

  if (isLoading) return <LoadingView />;
  if (!booking) return <ErrorView error={error} onRetry={refetch} />;

  const summary = summarizeBudget(booking.total, entry);
  const meta = sliceMeta(c);
  const statusColor = { none: c.text, ok: c.success, warn: c.warning, over: c.danger }[summary.status];

  const saveBudget = () => {
    if (!budgetText.trim()) {
      setBudget(id, null);
      setBudgetError(undefined);
      return;
    }
    const value = parseAmountToPoisha(budgetText);
    if (!value) return setBudgetError(t('budget.invalidAmount'));
    setBudgetError(undefined);
    setBudget(id, value);
    Toast.show({ type: 'success', text1: t('budget.saved') });
  };

  const add = () => {
    const value = parseAmountToPoisha(amountText);
    if (!value) return setAmountError(t('budget.invalidAmount'));
    addExpense(id, { category, amount: value, note: note.trim() });
    setAmountText('');
    setNote('');
    setAmountError(undefined);
  };

  return (
    <Screen scroll keyboard>
      {/* Summary */}
      <Card style={styles.gap}>
        <AppText variant="caption" tone="muted" numberOfLines={1}>
          {booking.title}
        </AppText>
        <View style={styles.between}>
          <View>
            <AppText variant="caption" tone="muted">
              {t('budget.spent')}
            </AppText>
            <AmountText amount={summary.spent} variant="title" />
          </View>
          {summary.remaining !== null && (
            <View style={styles.right}>
              <AppText variant="caption" tone="muted">
                {summary.remaining >= 0 ? t('budget.left') : t('budget.over')}
              </AppText>
              <AppText variant="heading" style={{ color: statusColor }}>
                {formatMoney(Math.abs(summary.remaining))}
              </AppText>
            </View>
          )}
        </View>
        <BudgetBar summary={summary} budget={entry.budget} c={c} />
        <AppText variant="caption" style={{ color: statusColor }}>
          {entry.budget
            ? t(`budget.status_${summary.status}`, { percent: Math.round((summary.ratio ?? 0) * 100), budget: formatMoney(entry.budget) })
            : t('budget.noBudget')}
        </AppText>
        <View style={styles.legend}>
          {summary.slices.map((s) => (
            <View key={s.key} style={styles.legendItem}>
              <View style={[styles.dot, { backgroundColor: meta[s.key].color }]} />
              <AppText variant="caption">
                {t(`budget.cat_${s.key}`)} · {formatMoney(s.amount)}
              </AppText>
            </View>
          ))}
        </View>
      </Card>

      {/* Budget */}
      <Card style={styles.gap}>
        <AppText variant="heading">{t('budget.setBudget')}</AppText>
        <TextField
          label={t('budget.budgetLabel')}
          value={budgetText}
          onChangeText={setBudgetText}
          keyboardType="decimal-pad"
          icon="wallet-outline"
          error={budgetError}
          returnKeyType="done"
          onSubmitEditing={saveBudget}
          testID="budget-input"
        />
        <Button title={t('budget.save')} variant="secondary" onPress={saveBudget} testID="budget-save" />
      </Card>

      {/* Add expense */}
      <Card style={styles.gap}>
        <AppText variant="heading">{t('budget.addExpense')}</AppText>
        <View style={styles.chips}>
          {EXPENSE_CATEGORIES.map((cat) => {
            const active = cat === category;
            return (
              <Pressable
                key={cat}
                onPress={() => setCategory(cat)}
                role="radio"
                aria-checked={active}
                accessibilityLabel={t(`budget.cat_${cat}`)}
                style={[
                  styles.chip,
                  { borderRadius: radius.pill, borderColor: active ? meta[cat].color : c.border },
                  active && { backgroundColor: c.primarySoft },
                ]}
              >
                <Ionicons name={meta[cat].icon} size={16} color={meta[cat].color} />
                <AppText variant="caption">{t(`budget.cat_${cat}`)}</AppText>
              </Pressable>
            );
          })}
        </View>
        <TextField
          label={t('budget.amount')}
          value={amountText}
          onChangeText={setAmountText}
          keyboardType="decimal-pad"
          icon="cash-outline"
          error={amountError}
          testID="expense-amount"
        />
        <TextField
          label={t('budget.note')}
          value={note}
          onChangeText={setNote}
          icon="create-outline"
          maxLength={60}
          returnKeyType="done"
          onSubmitEditing={add}
        />
        <Button title={t('budget.add')} icon="add" onPress={add} testID="expense-add" />
      </Card>

      {/* Expenses */}
      <AppText variant="heading">{t('budget.expenses')}</AppText>
      {entry.expenses.length === 0 ? (
        <AppText tone="muted">{t('budget.empty')}</AppText>
      ) : (
        <Card style={styles.list}>
          {entry.expenses.map((e) => (
            <Animated.View key={e.id} entering={FadeIn} exiting={FadeOut} layout={LinearTransition} style={styles.expense}>
              <View style={[styles.tile, { backgroundColor: c.primarySoft }]}>
                <Ionicons name={meta[e.category].icon} size={18} color={meta[e.category].color} />
              </View>
              <View style={styles.flex}>
                <AppText variant="label" numberOfLines={1}>
                  {e.note || t(`budget.cat_${e.category}`)}
                </AppText>
                <AppText variant="caption" tone="muted">
                  {e.note ? `${t(`budget.cat_${e.category}`)} · ` : ''}
                  {dayjs(e.createdAt).format('D MMM, h:mm A')}
                </AppText>
              </View>
              <AmountText amount={e.amount} variant="label" />
              <IconButton
                icon="trash-outline"
                accessibilityLabel={t('budget.remove', { name: e.note || t(`budget.cat_${e.category}`) })}
                onPress={() => removeExpense(id, e.id)}
                color={c.textMuted}
              />
            </Animated.View>
          ))}
        </Card>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  gap: { gap: 12 },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  right: { alignItems: 'flex-end' },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1.5, paddingHorizontal: 12, minHeight: 36 },
  list: { gap: 4, paddingVertical: 8 },
  expense: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  tile: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
});
