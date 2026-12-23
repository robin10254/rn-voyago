import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import { MIN_TOUCH } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';

type Props = {
  icon: keyof typeof Ionicons.glyphMap;
  /** Required: an icon alone means nothing to a screen reader. */
  accessibilityLabel: string;
  onPress: () => void;
  size?: number;
  color?: string;
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
};

/** Icon-only button: 44x44 touch area + hitSlop for small icons. */
export function IconButton({ icon, accessibilityLabel, onPress, size = 22, color, style, disabled }: Props) {
  const { c } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [styles.btn, pressed && { opacity: 0.6 }, style]}
    >
      <Ionicons name={icon} size={size} color={color ?? c.text} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: { minWidth: MIN_TOUCH, minHeight: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
});
