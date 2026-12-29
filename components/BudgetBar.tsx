import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';

import type { ThemeColors } from '@/constants/theme';
import type { BudgetSummary, ExpenseCategory } from '@/store/tripBudgets';

type SliceKey = 'booking' | ExpenseCategory;

/** Icon + color for each slice, shared by the bar, the legend and the expense rows. */
export function sliceMeta(c: ThemeColors): Record<SliceKey, { icon: keyof typeof Ionicons.glyphMap; color: string }> {
  return {
    booking: { icon: 'ticket', color: c.primary },
    food: { icon: 'restaurant', color: c.warning },
    transport: { icon: 'car', color: c.success },
    activities: { icon: 'bicycle', color: '#8B5CF6' },
    shopping: { icon: 'bag-handle', color: '#EC4899' },
    other: { icon: 'ellipsis-horizontal-circle', color: c.textMuted },
  };
}

type Props = {
  summary: BudgetSummary;
  budget: number | null;
  c: ThemeColors;
  height?: number;
};

/**
 * One bar split by what the money went on. Width = share of max(budget, spent),
 * so going over the budget fills the bar and a marker shows where the budget ends.
 */
export function BudgetBar({ summary, budget, c, height = 12 }: Props) {
  const meta = sliceMeta(c);
  const scale = Math.max(budget ?? 0, summary.spent, 1);
  const marker = budget && summary.spent > budget ? budget / scale : null;

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityValue={budget ? { min: 0, max: budget, now: Math.min(summary.spent, budget) } : undefined}
      style={[styles.track, { height, borderRadius: height / 2, backgroundColor: c.skeleton }]}
    >
      {summary.slices.map((s) => (
        <View key={s.key} style={{ width: `${(s.amount / scale) * 100}%`, backgroundColor: meta[s.key].color }} />
      ))}
      {marker !== null && (
        <View style={[styles.marker, { left: `${marker * 100}%`, backgroundColor: c.text }]} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  track: { flexDirection: 'row', overflow: 'hidden', width: '100%' },
  marker: { position: 'absolute', top: 0, bottom: 0, width: 2 },
});
