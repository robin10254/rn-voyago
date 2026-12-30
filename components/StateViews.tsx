/**
 * The three states every data screen needs:
 *   if (isLoading) return <LoadingView />;
 *   if (error) return <ErrorView error={error} onRetry={refetch} />;
 *   if (!data?.length) return <EmptyView ... />;
 */
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { useTheme } from '@/hooks/useTheme';
import { getErrorMessage } from '@/utils/errors';

import { AppText } from './AppText';
import { Button } from './Button';

export function LoadingView() {
  const { c } = useTheme();
  const { t } = useTranslation();
  return (
    <View style={styles.center} accessibilityLabel={t('common.loading')}>
      <ActivityIndicator size="large" color={c.primary} />
    </View>
  );
}

export function ErrorView({ error, onRetry }: { error?: unknown; onRetry?: () => void }) {
  const { c } = useTheme();
  const { t } = useTranslation();
  return (
    <View style={styles.center}>
      <Ionicons name="cloud-offline-outline" size={48} color={c.textMuted} />
      <AppText variant="heading" center>
        {t('common.somethingWrong')}
      </AppText>
      <AppText tone="muted" center>
        {getErrorMessage(error)}
      </AppText>
      {onRetry && <Button title={t('common.retry')} icon="refresh" onPress={onRetry} variant="secondary" />}
    </View>
  );
}

type EmptyProps = {
  icon?: keyof typeof Ionicons.glyphMap;
  title: string;
  hint?: string;
  action?: { title: string; onPress: () => void };
};

export function EmptyView({ icon = 'file-tray-outline', title, hint, action }: EmptyProps) {
  const { c } = useTheme();
  return (
    <View style={styles.center}>
      <Ionicons name={icon} size={48} color={c.textMuted} />
      <AppText variant="heading" center>
        {title}
      </AppText>
      {hint && (
        <AppText tone="muted" center>
          {hint}
        </AppText>
      )}
      {action && <Button title={action.title} onPress={action.onPress} />}
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12, minHeight: 280 },
});
