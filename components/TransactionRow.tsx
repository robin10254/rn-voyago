import { Ionicons } from '@expo/vector-icons';
import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import type { Transaction, TransactionType } from '@/features/wallet/types';
import { useTheme } from '@/hooks/useTheme';
import { dayjs } from '@/utils/date';

import { AmountText } from './AmountText';
import { AppText } from './AppText';

const ICON: Record<TransactionType, keyof typeof Ionicons.glyphMap> = {
  send: 'arrow-up',
  receive: 'arrow-down',
  payment: 'cart',
  topup: 'add',
  refund: 'return-down-back',
};

type Props = { tx: Transaction; onPress: (id: string) => void };

export const TransactionRow = memo(function TransactionRow({ tx, onPress }: Props) {
  const { c } = useTheme();
  return (
    <Pressable
      onPress={() => onPress(tx.id)}
      accessibilityRole="button"
      style={({ pressed }) => [styles.row, { backgroundColor: c.card }, pressed && { opacity: 0.7 }]}
    >
      <View style={[styles.icon, { backgroundColor: c.primarySoft }]}>
        <Ionicons name={ICON[tx.type]} size={18} color={c.primary} />
      </View>
      <View style={styles.flex}>
        <AppText variant="label" numberOfLines={1}>
          {tx.title}
        </AppText>
        <AppText variant="caption" tone="muted">
          {dayjs(tx.createdAt).format('h:mm A')}
          {tx.note ? ` · ${tx.note}` : ''}
        </AppText>
      </View>
      <AmountText amount={tx.amount} direction={tx.direction} variant="label" />
    </Pressable>
  );
});

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 12, minHeight: 60 },
  icon: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1 },
});
