import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import Toast from 'react-native-toast-message';

import { useTheme } from '@/hooks/useTheme';
import { biometrics } from '@/services/biometrics';
import { pinService } from '@/services/pin';
import { useAuth } from '@/store/auth';
import { useLock } from '@/store/lock';
import { useSettings } from '@/store/settings';

import { PinPad } from './PinPad';

/**
 * Covers the whole app when locked (cold start, or back after >60s in the
 * background). Tries Face ID / fingerprint first, PIN is the backup.
 */
export function LockScreen() {
  const isLocked = useLock((s) => s.isLocked);
  const unlock = useLock((s) => s.unlock);
  const pinSet = useSettings((s) => s.pinSet);
  const biometricEnabled = useSettings((s) => s.biometricEnabled);
  const logout = useAuth((s) => s.logout);
  const { c } = useTheme();
  const { t } = useTranslation();
  const [error, setError] = useState<string | null>(null);
  const [canBio, setCanBio] = useState(false);

  const tryBiometric = useCallback(async () => {
    if (await biometrics.authenticate(t('security.unlockBiometric'))) unlock();
  }, [t, unlock]);

  useEffect(() => {
    if (!isLocked) return;
    if (!pinSet) {
      unlock(); // nothing to unlock with yet (user hasn't set up security)
      return;
    }
    setError(null);
    void biometrics.isAvailable().then((ok) => {
      const use = ok && biometricEnabled;
      setCanBio(use);
      if (use) void tryBiometric();
    });
  }, [isLocked, pinSet, biometricEnabled, tryBiometric, unlock]);

  if (!isLocked || !pinSet) return null;

  const onComplete = async (pin: string) => {
    const { ok, attemptsLeft } = await pinService.verify(pin);
    if (ok) return unlock();
    if (attemptsLeft <= 0) {
      Toast.show({ type: 'error', text1: t('security.lockedOut') });
      await logout();
      return;
    }
    setError(t('security.wrongPin', { count: attemptsLeft }));
  };

  return (
    <Animated.View entering={FadeIn} exiting={FadeOut} style={[StyleSheet.absoluteFill, { backgroundColor: c.bg, zIndex: 1000 }]}>
      <SafeAreaView style={styles.flex}>
        <View style={styles.center}>
          <PinPad
            title={t('security.unlockTitle')}
            subtitle={t('security.enterPin')}
            error={error}
            onComplete={onComplete}
            leftKey={canBio ? { icon: 'finger-print', label: t('security.unlockBiometric'), onPress: tryBiometric } : undefined}
          />
        </View>
      </SafeAreaView>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { flex: 1, justifyContent: 'center' },
});
