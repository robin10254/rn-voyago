import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useEffect } from 'react';
import { Modal, Platform, Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';

import { useTheme } from '@/hooks/useTheme';
import { useConfirm } from '@/utils/confirm';

import { AppText } from './AppText';
import { Button } from './Button';

/**
 * Renders the dialog that confirm() awaits. Mounted once in the root layout,
 * so it works on every screen (signed in or not).
 *  - Esc / Android back / tap outside = cancel. Enter (web) = confirm.
 *  - Destructive dialogs: red icon + button, warning haptic on phones.
 */
export function ConfirmHost() {
  const request = useConfirm((s) => s.request);
  const finish = useConfirm((s) => s.finish);
  const { c, radius, shadow } = useTheme();

  // Tell confirm() that the custom dialog is available
  useEffect(() => {
    useConfirm.getState().setHostMounted(true);
    return () => useConfirm.getState().setHostMounted(false);
  }, []);

  useEffect(() => {
    if (!request) return;
    if (request.destructive && Platform.OS !== 'web') {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    }
    if (Platform.OS !== 'web') return;
    // Keyboard on web: Enter confirms (Esc is handled by Modal's onRequestClose)
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        finish(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [request, finish]);

  if (!request) return null;

  const tone = request.destructive ? c.danger : c.primary;
  const icon = request.icon ?? (request.destructive ? 'warning-outline' : 'help-circle-outline');

  return (
    <Modal visible transparent animationType="none" onRequestClose={() => finish(false)} statusBarTranslucent>
      <View style={styles.root}>
        <Animated.View entering={FadeIn.duration(150)} style={[StyleSheet.absoluteFill, { backgroundColor: c.overlay }]}>
          <Pressable style={styles.flex} onPress={() => finish(false)} accessibilityLabel={request.cancelText} />
        </Animated.View>

        <Animated.View
          entering={ZoomIn.springify().damping(18).stiffness(220)}
          accessibilityViewIsModal
          accessibilityRole="alert"
          style={[styles.card, shadow(3), { backgroundColor: c.card, borderRadius: radius.lg + 8 }]}
        >
          {/* Icon with a soft double ring */}
          <View style={[styles.ringOuter, { backgroundColor: `${tone}14` }]}>
            <View style={[styles.ringInner, { backgroundColor: `${tone}26` }]}>
              <Ionicons name={icon} size={28} color={tone} />
            </View>
          </View>

          <View style={styles.text}>
            <AppText variant="heading" center accessibilityRole="header">
              {request.title}
            </AppText>
            {!!request.message && (
              <AppText tone="muted" center>
                {request.message}
              </AppText>
            )}
          </View>

          <View style={styles.actions}>
            <Button title={request.cancelText} variant="ghost" onPress={() => finish(false)} style={styles.flex} testID="confirm-cancel" />
            <Button
              title={request.confirmText}
              variant={request.destructive ? 'danger' : 'primary'}
              onPress={() => finish(true)}
              style={styles.flex}
              testID="confirm-ok"
            />
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  root: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  card: { width: '100%', maxWidth: 340, padding: 24, paddingTop: 28, alignItems: 'center', gap: 18 },
  ringOuter: { width: 84, height: 84, borderRadius: 42, alignItems: 'center', justifyContent: 'center' },
  ringInner: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center' },
  text: { gap: 6, alignSelf: 'stretch' },
  actions: { flexDirection: 'row', gap: 12, alignSelf: 'stretch' },
});
