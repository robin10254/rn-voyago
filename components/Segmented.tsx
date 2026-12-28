import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { MIN_TOUCH } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';

import { AppText } from './AppText';

type Option<T extends string> = { value: T; label: string; icon?: keyof typeof Ionicons.glyphMap };

/** Pill-style segmented control. The active segment "floats" (card color + soft shadow). */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: Option<T>[];
  value: T;
  onChange: (v: T) => void;
}) {
  const { c, radius, shadow } = useTheme();
  // Icons need room: on small phones (iPhone SE, 320px) show the label only
  const showIcons = useWindowDimensions().width >= 360;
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
            accessibilityLabel={o.label}
            style={({ pressed }) => [
              styles.item,
              { borderRadius: radius.sm },
              active && [{ backgroundColor: c.card }, shadow(1)],
              pressed && !active && { opacity: 0.7 },
            ]}
          >
            {o.icon && showIcons && <Ionicons name={o.icon} size={16} color={active ? c.primary : c.textMuted} />}
            <AppText variant="label" tone={active ? 'primary' : 'muted'} numberOfLines={1}>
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
  item: {
    flex: 1,
    flexDirection: 'row',
    gap: 6,
    minHeight: MIN_TOUCH - 4,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
