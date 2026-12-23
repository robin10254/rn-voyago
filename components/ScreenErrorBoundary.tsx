import { Ionicons } from '@expo/vector-icons';
import type { ErrorBoundaryProps } from 'expo-router';
import { router } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useTheme } from '@/hooks/useTheme';
import { logger } from '@/utils/logger';
import i18n from '@/services/i18n';

import { AppText } from './AppText';
import { Button } from './Button';

/**
 * Error boundary for routes. In Expo Router, a route file that does
 *   export function ErrorBoundary(props) { ... }
 * catches render crashes of that screen, so one bug shows "Something went
 * wrong" + Retry instead of a blank app. The crash is sent to Sentry.
 */
export function ScreenErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  const { c } = useTheme();
  useEffect(() => {
    logger.error('Screen crashed', error);
  }, [error]);

  return (
    <SafeAreaView style={[styles.flex, { backgroundColor: c.bg }]}>
      <View style={styles.center}>
        <Ionicons name="warning-outline" size={56} color={c.danger} />
        <AppText variant="title" center>
          {i18n.t('errors.title')}
        </AppText>
        <AppText tone="muted" center>
          {i18n.t('errors.body')}
        </AppText>
        {__DEV__ && (
          <AppText variant="caption" tone="danger" center>
            {error.message}
          </AppText>
        )}
        <Button title={i18n.t('common.retry')} icon="refresh" onPress={retry} />
        <Button title={i18n.t('errors.goHome')} variant="ghost" onPress={() => router.replace('/home')} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 24 },
});
