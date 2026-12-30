/**
 * Root layout: runs once, wraps every screen.
 * Order matters:
 *  1. Keep the splash screen up until fonts + saved session + settings are ready.
 *  2. Providers: gestures -> safe area -> React Query (persisted) -> bottom sheets.
 *  3. A Stack with two groups: (auth) for login, (app) for everything after login.
 *     Each group's _layout decides redirects (see (app)/_layout.tsx).
 */
import '@/services/i18n';

import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from '@expo-google-fonts/inter';
import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, SplashScreen, Stack, ThemeProvider, type ErrorBoundaryProps } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import Toast from 'react-native-toast-message';

import { ConfirmHost } from '@/components/ConfirmHost';
import { OfflineBanner } from '@/components/OfflineBanner';
import { ScreenErrorBoundary } from '@/components/ScreenErrorBoundary';
import { toastConfig } from '@/components/toastConfig';
import { useTheme } from '@/hooks/useTheme';
import i18n, { deviceLanguage } from '@/services/i18n';
import { persistOptions, queryClient } from '@/services/queryClient';
import { initSentry, Sentry } from '@/services/sentry';
import { useAuth } from '@/store/auth';
import { useSettings } from '@/store/settings';

initSentry();
void SplashScreen.preventAutoHideAsync();

export function ErrorBoundary(props: ErrorBoundaryProps) {
  return <ScreenErrorBoundary {...props} />;
}

function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold });
  const authStatus = useAuth((s) => s.status);
  const settingsReady = useSettings((s) => s.hasHydrated);
  const language = useSettings((s) => s.language);
  const { c, scheme } = useTheme();

  useEffect(() => {
    void useAuth.getState().hydrate();
  }, []);

  useEffect(() => {
    void i18n.changeLanguage(language ?? deviceLanguage());
  }, [language]);

  const ready = (fontsLoaded || !!fontError) && authStatus !== 'loading' && settingsReady;

  useEffect(() => {
    if (ready) void SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null; // splash is still visible

  // Navigation theme follows our colors (header + tab bar backgrounds)
  const navTheme = scheme === 'dark' ? DarkTheme : DefaultTheme;

  return (
    <ThemeProvider
      value={{
        ...navTheme,
        colors: { ...navTheme.colors, primary: c.primary, background: c.bg, card: c.card, text: c.text, border: c.border },
      }}
    >
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(app)" />
        <Stack.Screen name="+not-found" options={{ headerShown: true, title: i18n.t('errors.notFoundTitle') }} />
      </Stack>
      <ConfirmHost />
      <OfflineBanner />
      <Toast config={toastConfig} />
    </ThemeProvider>
  );
}

function Providers() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <PersistQueryClientProvider client={queryClient} persistOptions={persistOptions}>
          <BottomSheetModalProvider>
            <RootLayout />
          </BottomSheetModalProvider>
        </PersistQueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

// Sentry.wrap adds crash + navigation breadcrumbs (no-op when Sentry is off)
export default Sentry.wrap(Providers);
