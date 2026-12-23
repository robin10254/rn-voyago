import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from './AppText';

/** "Label ........ value" row used in receipts and price breakdowns. */
export function InfoRow({ label, value, bold }: { label: string; value: ReactNode; bold?: boolean }) {
  return (
    <View style={styles.row}>
      <AppText tone="muted" variant={bold ? 'label' : 'body'}>
        {label}
      </AppText>
      {typeof value === 'string' ? (
        <AppText variant={bold ? 'heading' : 'label'} selectable style={styles.value}>
          {value}
        </AppText>
      ) : (
        value
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  value: { flexShrink: 1, textAlign: 'right' },
});
