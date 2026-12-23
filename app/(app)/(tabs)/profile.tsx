import { Ionicons } from '@expo/vector-icons';
import { useQueryClient } from '@tanstack/react-query';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Alert, Linking, Pressable, StyleSheet, Switch, View } from 'react-native';
import Toast from 'react-native-toast-message';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Screen } from '@/components/Screen';
import { Segmented } from '@/components/Segmented';
import { config } from '@/constants/config';
import { registerForPushNotifications, requestNotificationPermission } from '@/features/notifications/notifications';
import { useAuthorize } from '@/hooks/useAuthorize';
import { useTheme } from '@/hooks/useTheme';
import { biometrics } from '@/services/biometrics';
import { resetMockServer } from '@/services/mock/server';
import { tokenStorage } from '@/services/secureStorage';
import { useAuth } from '@/store/auth';
import { useSettings, type Language, type ThemeMode } from '@/store/settings';

/** "/profile": theme, language, security, notifications, logout. */
export default function Profile() {
  const { t } = useTranslation();
  const { c } = useTheme();
  const qc = useQueryClient();
  const authorize = useAuthorize();
  const user = useAuth((s) => s.user);
  const logout = useAuth((s) => s.logout);
  // Select only what this screen needs
  const themeMode = useSettings((s) => s.themeMode);
  const language = useSettings((s) => s.language);
  const biometricEnabled = useSettings((s) => s.biometricEnabled);
  const notificationsEnabled = useSettings((s) => s.notificationsEnabled);
  const { setThemeMode, setLanguage, setBiometricEnabled, setNotificationsEnabled } = useSettings.getState();

  const toggleBiometric = async (on: boolean) => {
    if (on) {
      if (!(await biometrics.isAvailable())) {
        Toast.show({ type: 'info', text1: 'Face ID / fingerprint is not set up on this phone' });
        return;
      }
      if (!(await biometrics.authenticate(t('profile.biometric')))) return;
    }
    setBiometricEnabled(on);
  };

  const toggleNotifications = async (on: boolean) => {
    if (on && !(await requestNotificationPermission())) {
      Alert.alert(t('profile.notifications'), 'Notifications are off for Voyago in your phone settings.', [
        { text: t('common.cancel'), style: 'cancel' },
        { text: t('wallet.openSettings'), onPress: () => Linking.openSettings() },
      ]);
      return;
    }
    setNotificationsEnabled(on);
    if (on) void registerForPushNotifications();
  };

  const confirmLogout = () =>
    Alert.alert(t('profile.logoutConfirm'), undefined, [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('profile.logout'), style: 'destructive', onPress: () => void logout() },
    ]);

  return (
    <Screen scroll edges={[]}>
      <Card style={styles.userRow}>
        <View style={[styles.avatar, { backgroundColor: c.primarySoft }]}>
          <Ionicons name="person" size={28} color={c.primary} />
        </View>
        <View>
          <AppText variant="heading">{user?.name}</AppText>
          <AppText tone="muted">{user?.phone}</AppText>
        </View>
      </Card>

      <Section title={t('profile.appearance')}>
        <Segmented<ThemeMode>
          value={themeMode}
          onChange={setThemeMode}
          options={[
            { value: 'system', label: t('profile.system') },
            { value: 'light', label: t('profile.light') },
            { value: 'dark', label: t('profile.dark') },
          ]}
        />
      </Section>

      <Section title={t('profile.language')}>
        <Segmented<Language | 'device'>
          value={language ?? 'device'}
          onChange={(v) => setLanguage(v === 'device' ? null : v)}
          options={[
            { value: 'device', label: t('profile.deviceLanguage') },
            { value: 'en', label: 'English' },
            { value: 'bn', label: 'বাংলা' },
          ]}
        />
      </Section>

      <Section title={t('profile.security')}>
        <ToggleRow label={t('profile.biometric')} value={biometricEnabled} onChange={toggleBiometric} />
        <LinkRow
          icon="keypad"
          label={t('profile.changePin')}
          onPress={async () => {
            if (await authorize(t('profile.changePin'))) router.push({ pathname: '/security-setup', params: { mode: 'change' } });
          }}
        />
      </Section>

      <Section title={t('profile.notifications')}>
        <ToggleRow label={t('profile.notifications')} value={notificationsEnabled} onChange={toggleNotifications} />
      </Section>

      <Section title={t('profile.help')}>
        <LinkRow icon="call" label={t('profile.callSupport')} onPress={() => Linking.openURL(`tel:${config.supportPhone}`)} />
      </Section>

      {__DEV__ && (
        <Section title={t('profile.developer')}>
          <LinkRow
            icon="timer"
            label={t('profile.expireToken')}
            onPress={async () => {
              await tokenStorage.setAccessToken('expired-token');
              await qc.invalidateQueries({ queryKey: ['wallet'] }); // next call gets 401 -> refresh -> retry
              Toast.show({ type: 'info', text1: 'Token expired. Open Wallet: it refreshes silently.' });
            }}
          />
          <LinkRow
            icon="trash"
            label={t('profile.resetMock')}
            onPress={async () => {
              await resetMockServer();
              await logout();
            }}
          />
        </Section>
      )}

      <Button title={t('profile.logout')} variant="danger" icon="log-out" onPress={confirmLogout} />
      <AppText variant="caption" tone="muted" center>
        {t('profile.version', { version: Constants.expoConfig?.version ?? '1.0.0' })}
      </AppText>
    </Screen>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <AppText variant="label" tone="muted">
        {title}
      </AppText>
      <Card style={styles.sectionCard}>{children}</Card>
    </View>
  );
}

function ToggleRow({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  const { c } = useTheme();
  return (
    <View style={styles.row}>
      <AppText style={styles.flex}>{label}</AppText>
      <Switch value={value} onValueChange={onChange} trackColor={{ true: c.primary }} accessibilityLabel={label} />
    </View>
  );
}

function LinkRow({ icon, label, onPress }: { icon: keyof typeof Ionicons.glyphMap; label: string; onPress: () => void }) {
  const { c } = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [styles.row, pressed && { opacity: 0.6 }]}>
      <Ionicons name={icon} size={20} color={c.primary} />
      <AppText style={styles.flex}>{label}</AppText>
      <Ionicons name="chevron-forward" size={18} color={c.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  userRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  avatar: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  section: { gap: 6 },
  sectionCard: { gap: 8, paddingVertical: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 },
});
