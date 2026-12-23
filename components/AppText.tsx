import { StyleSheet, Text, type TextProps, type TextStyle } from 'react-native';

import { useTheme } from '@/hooks/useTheme';

type Variant = 'display' | 'title' | 'heading' | 'body' | 'label' | 'caption';
type Tone = 'default' | 'muted' | 'primary' | 'danger' | 'success' | 'onPrimary';

type Props = TextProps & { variant?: Variant; tone?: Tone; center?: boolean };

/**
 * All text goes through <AppText> (in RN, text must be inside <Text>).
 * Each variant maps to a font FAMILY, because Android ignores fontWeight for
 * custom fonts. No fixed heights: text must grow with the phone's font size.
 */
export function AppText({ variant = 'body', tone = 'default', center, style, ...rest }: Props) {
  const { c, fonts, fontSize } = useTheme();
  const variants: Record<Variant, TextStyle> = {
    display: { fontFamily: fonts.bold, fontSize: fontSize.xxl },
    title: { fontFamily: fonts.bold, fontSize: fontSize.xl },
    heading: { fontFamily: fonts.semibold, fontSize: fontSize.lg - 2 },
    body: { fontFamily: fonts.regular, fontSize: fontSize.md - 1 },
    label: { fontFamily: fonts.semibold, fontSize: fontSize.sm },
    caption: { fontFamily: fonts.regular, fontSize: fontSize.xs },
  };
  const tones: Record<Tone, string> = {
    default: c.text,
    muted: c.textMuted,
    primary: c.primary,
    danger: c.danger,
    success: c.success,
    onPrimary: c.onPrimary,
  };
  return (
    <Text
      maxFontSizeMultiplier={1.6}
      style={[variants[variant], { color: tones[tone] }, center && styles.center, style]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({ center: { textAlign: 'center' } });
