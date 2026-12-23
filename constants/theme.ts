/**
 * Design tokens: one place for colors, spacing, radius and type.
 * Every screen reads from here (via `useTheme()`), so light/dark mode and a
 * brand change are a one-file edit.
 */
import { Platform, ViewStyle } from 'react-native';

const palette = {
  blue500: '#1882FF',
  blue300: '#8AB4F8',
  red600: '#D93025',
  red300: '#F28B82',
  green600: '#0F9D58',
  green300: '#81C995',
  amber600: '#E37400',
  amber300: '#FDD663',
};

export const colors = {
  light: {
    bg: '#F6F8FB',
    card: '#FFFFFF',
    text: '#111827',
    textMuted: '#6B7280',
    border: '#E5E7EB',
    primary: palette.blue500,
    onPrimary: '#FFFFFF',
    primarySoft: '#E8F1FF',
    danger: palette.red600,
    success: palette.green600,
    warning: palette.amber600,
    skeleton: '#E5E7EB',
    overlay: 'rgba(0,0,0,0.45)',
  },
  dark: {
    bg: '#0B1220',
    card: '#151E2E',
    text: '#EEF2F7',
    textMuted: '#9AA4B2',
    border: '#273246',
    primary: palette.blue300,
    onPrimary: '#0B1220',
    primarySoft: '#1B2B45',
    danger: palette.red300,
    success: palette.green300,
    warning: palette.amber300,
    skeleton: '#273246',
    overlay: 'rgba(0,0,0,0.6)',
  },
} as const;

export type ColorScheme = keyof typeof colors;
export type ThemeColors = { [K in keyof (typeof colors)['light']]: string };

export const space = { xxs: 2, xs: 4, sm: 8, md: 16, lg: 24, xl: 32 } as const;
export const radius = { sm: 8, md: 12, lg: 16, pill: 999 } as const;

/** Minimum touch target (Apple HIG / Material): 44 x 44. */
export const MIN_TOUCH = 44;

export const fonts = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
} as const;

export const fontSize = { xs: 12, sm: 14, md: 16, lg: 20, xl: 24, xxl: 32 } as const;

/**
 * Shadow differs per platform: iOS uses shadow*, Android uses elevation.
 * Platform.select picks the right one at runtime.
 */
export function shadow(level: 1 | 2 | 3 = 1): ViewStyle {
  return (
    Platform.select<ViewStyle>({
      ios: {
        shadowColor: '#000',
        shadowOpacity: 0.06 * level,
        shadowRadius: 4 * level,
        shadowOffset: { width: 0, height: level },
      },
      android: { elevation: level * 2 },
      default: {
        // react-native-web understands boxShadow
        boxShadow: `0 ${level}px ${level * 4}px rgba(0,0,0,${0.06 * level})`,
      } as ViewStyle,
    }) ?? {}
  );
}
