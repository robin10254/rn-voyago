import { Pressable, StyleSheet, View } from 'react-native';

import { MIN_TOUCH } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';

import { AppText } from './AppText';

type Option<T extends string> = { value: T; label: string };

export function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: Option<T>[];
  value: T;
  onChange: (v: T) => void;
}) {
  const { c, radius } = useTheme();
  return (
    <View style={[styles.wrap, { backgroundColor: c.primarySoft, borderRadius: radius.md }]} accessibilityRole="tablist">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressable
            key={o.value}
            onPress={() => onChange(o.value)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            style={[styles.item, { borderRadius: radius.sm }, active && { backgroundColor: c.card }]}
          >
            <AppText variant="label" tone={active ? 'primary' : 'muted'}>
              {o.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', padding: 4, gap: 4 },
  item: { flex: 1, minHeight: MIN_TOUCH - 4, alignItems: 'center', justifyContent: 'center' },
});
