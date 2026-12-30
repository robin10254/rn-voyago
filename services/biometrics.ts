import * as LocalAuthentication from 'expo-local-authentication';
import { Platform } from 'react-native';

import i18n from './i18n';

/** Face ID / fingerprint via expo-local-authentication. PIN is the backup. */
export const biometrics = {
  async isAvailable(): Promise<boolean> {
    if (Platform.OS === 'web') return false;
    const [hardware, enrolled] = await Promise.all([
      LocalAuthentication.hasHardwareAsync(),
      LocalAuthentication.isEnrolledAsync(),
    ]);
    return hardware && enrolled;
  },
  async authenticate(promptMessage: string): Promise<boolean> {
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage,
      cancelLabel: i18n.t('security.usePin'),
      // We show our own PIN screen as the fallback, not the phone passcode
      disableDeviceFallback: true,
    });
    return result.success;
  },
};
