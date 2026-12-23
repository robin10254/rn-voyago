import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Switch, View } from 'react-native';
import Toast from 'react-native-toast-message';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { PinPad } from '@/components/PinPad';
import { Screen } from '@/components/Screen';
import { useTheme } from '@/hooks/useTheme';
import { biometrics } from '@/services/biometrics';
import { pinService } from '@/services/pin';
import { useSettings } from '@/store/settings';

/**
 * "/security-setup": create PIN (twice) -> optional Face ID / fingerprint.
 * Shown right after the first login, and from Profile > Change PIN (?mode=change).
 */
export default function SecuritySetup() {
  const { mode } = useLocalSearchParams<{ mode?: string }>();
  const { t } = useTranslation();
  const { c } = useTheme();
  const [step, setStep] = useState<'create' | 'confirm' | 'biometric'>('create');
  const [first, setFirst] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [bioAvailable, setBioAvailable] = useState(false);
  const biometricEnabled = useSettings((s) => s.biometricEnabled);
  const { setPinSet, setBiometricEnabled } = useSettings.getState();

  const finish = () => (mode === 'change' ? router.back() : router.replace('/home'));

  const onPin = async (pin: string) => {
    if (step === 'create') {
      setFirst(pin);
      setError(null);
      setStep('confirm');
      return;
    }
    if (pin !== first) {
      setError(t('security.pinMismatch'));
      setStep('create');
      return;
    }
    await pinService.set(pin);
    setPinSet(true);
    Toast.show({ type: 'success', text1: t('security.pinSaved') });
    const available = await biometrics.isAvailable();
    setBioAvailable(available);
    if (available && mode !== 'change') setStep('biometric');
    else finish();
  };

  if (step === 'biometric' && bioAvailable) {
    return (
      <Screen scroll contentStyle={styles.center}>
        <Card style={styles.row}>
          <AppText variant="label" style={styles.flex}>
            {t('security.enableBiometric')}
          </AppText>
          <Switch
            value={biometricEnabled}
            onValueChange={async (v) => {
              // Prove the user can actually use it before turning it on
              if (v && !(await biometrics.authenticate(t('security.enableBiometric')))) return;
              setBiometricEnabled(v);
            }}
            trackColor={{ true: c.primary }}
            accessibilityLabel={t('security.enableBiometric')}
          />
        </Card>
        <Button title={t('common.continue')} onPress={finish} />
      </Screen>
    );
  }

  return (
    <Screen>
      <View style={styles.center}>
        {mode !== 'change' && (
          <AppText tone="muted" center style={styles.intro}>
            {t('security.setupBody')}
          </AppText>
        )}
        <PinPad
          title={step === 'create' ? t('security.createPin') : t('security.confirmPin')}
          error={error}
          onComplete={onPin}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { flexGrow: 1, justifyContent: 'center' },
  intro: { paddingHorizontal: 24 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
});
