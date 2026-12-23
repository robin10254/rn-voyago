import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useOnlineStatus } from '@/hooks/useOnlineStatus';
import { useTheme } from '@/hooks/useTheme';

import { AppText } from './AppText';

/** "No internet" bar (NetInfo). Cached trips stay usable underneath. */
export function OfflineBanner() {
  const online = useOnlineStatus();
  const { c } = useTheme();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  if (online !== false) return null;
  return (
    <Animated.View
      entering={FadeInUp}
      exiting={FadeOutUp}
      style={[styles.bar, { backgroundColor: c.warning, paddingTop: insets.top + 6 }]}
      accessibilityRole="alert"
    >
      <View style={styles.row}>
        <Ionicons name="cloud-offline" size={16} color="#000" />
        <AppText variant="label" style={styles.text}>
          {t('common.offline')} · {t('common.offlineHint')}
        </AppText>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  bar: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 100, paddingBottom: 6 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  text: { color: '#000' },
});
