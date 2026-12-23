import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal, StyleSheet, View } from 'react-native';
import Toast from 'react-native-toast-message';

import { usePinPrompt } from '@/hooks/useAuthorize';
import { useTheme } from '@/hooks/useTheme';
import { pinService } from '@/services/pin';
import { useAuth } from '@/store/auth';

import { Button } from './Button';
import { PinPad } from './PinPad';

/** Mounted once in the signed-in layout. Renders the PIN sheet that useAuthorize() awaits. */
export function PinPromptHost() {
  const request = usePinPrompt((s) => s.request);
  const finish = usePinPrompt((s) => s.finish);
  const logout = useAuth((s) => s.logout);
  const { c } = useTheme();
  const { t } = useTranslation();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const close = (ok: boolean) => {
    setError(null);
    finish(ok);
  };

  const onComplete = async (pin: string) => {
    setBusy(true);
    const { ok, attemptsLeft } = await pinService.verify(pin);
    setBusy(false);
    if (ok) return close(true);
    if (attemptsLeft <= 0) {
      close(false);
      Toast.show({ type: 'error', text1: t('security.lockedOut') });
      await logout();
      return;
    }
    setError(t('security.wrongPin', { count: attemptsLeft }));
  };

  return (
    <Modal visible={!!request} animationType="slide" transparent onRequestClose={() => close(false)}>
      <View style={[styles.backdrop, { backgroundColor: c.overlay }]}>
        <View style={[styles.sheet, { backgroundColor: c.card }]}>
          <PinPad
            title={t('security.authorizeTitle')}
            subtitle={request?.reason}
            error={error}
            busy={busy}
            onComplete={onComplete}
          />
          <Button title={t('common.cancel')} variant="ghost" onPress={() => close(false)} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end' },
  sheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 16, paddingBottom: 40 },
});
