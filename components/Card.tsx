import { StyleSheet, View, type ViewProps } from 'react-native';

import { useTheme } from '@/hooks/useTheme';

export function Card({ style, ...rest }: ViewProps) {
  const { c, radius, shadow } = useTheme();
  return (
    <View
      style={[styles.card, { backgroundColor: c.card, borderRadius: radius.lg, borderColor: c.border }, shadow(1), style]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  card: { padding: 16, borderWidth: StyleSheet.hairlineWidth },
});
