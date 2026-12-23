import { useColorScheme } from 'react-native';

import { colors, fontSize, fonts, radius, shadow, space, type ColorScheme } from '@/constants/theme';
import { useSettings } from '@/store/settings';

/**
 * Current theme. Follows the phone's dark mode (needs
 * "userInterfaceStyle": "automatic" in app.json) unless the user picked one.
 */
export function useTheme() {
  const system = useColorScheme(); // 'light' | 'dark' | null
  const mode = useSettings((s) => s.themeMode); // select ONE value, not the whole store
  const scheme: ColorScheme = mode === 'system' ? (system === 'dark' ? 'dark' : 'light') : mode;
  return { c: colors[scheme], scheme, space, radius, fonts, fontSize, shadow };
}

export type Theme = ReturnType<typeof useTheme>;
