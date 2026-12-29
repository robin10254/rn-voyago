import { Ionicons } from '@expo/vector-icons';
import { useQueryClient } from '@tanstack/react-query';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Linking, Platform, Pressable, StyleSheet, Switch, View } from 'react-native';
import Toast from 'react-native-toast-message';

import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { PhotoHero, heroText } from '@/components/PhotoHero';
import { Screen } from '@/components/Screen';
import { Segmented } from '@/components/Segmented';
import { useTabBarSpace } from '@/components/TabBar';
import { config } from '@/constants/config';
import { checkPriceAlerts } from '@/features/flights/usePriceAlertWatcher';
import { registerForPushNotifications, requestNotificationPermission } from '@/features/notifications/notifications';
import { useAuthorize } from '@/hooks/useAuthorize';
import { useTheme } from '@/hooks/useTheme';
import { biometrics } from '@/services/biometrics';
import { resetMockServer, setMockPriceDrop } from '@/services/mock/server';
import { tokenStorage } from '@/services/secureStorage';
import { useAuth } from '@/store/auth';
import { alertStatus, usePriceAlerts } from '@/store/priceAlerts';
import { useSettings, type Language, type ThemeMode } from '@/store/settings';
import { confirm } from '@/utils/confirm';

/**
 * "/profile": theme, language, security, notifications, logout.
 * Layout: gradient header, then grouped settings rows (icon tile + label + hint + control),
 * the pattern iOS Settings and Android use, so it feels familiar on both.
 */
export default function Profile() {
  const tabSpace = useTabBarSpace();
  const { t } = useTranslation();
  const { c, space } = useTheme();
  const qc = useQueryClient();
  const alertCount = usePriceAlerts((s) => s.alerts.filter((a) => alertStatus(a) === 'watching').length);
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
      const open = await confirm({
        title: t('profile.notifications'),
        message: 'Notifications are off for Voyago in your phone settings.',
        confirmText: t('wallet.openSettings'),
        cancelText: t('common.cancel'),
      });
      if (open) void Linking.openSettings();
      return;
    }
    setNotificationsEnabled(on);
    if (on) void registerForPushNotifications();
  };

  const confirmLogout = async () => {
    const ok = await confirm({
      title: t('profile.logoutConfirm'),
      message: t('profile.logoutBody'),
      icon: 'log-out-outline',
      confirmText: t('profile.logout'),
      cancelText: t('common.cancel'),
      destructive: true,
    });
    // logout() sets status to signedOut; the (app) layout then redirects to /login
    if (ok) await logout();
  };

  const initials = (user?.name ?? '?')
    .split(' ')
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <Screen scroll edges={[]} contentStyle={{ paddingBottom: tabSpace }}>
      {/* Header */}
      {/* Full width: cancel the Screen's padding */}
      <PhotoHero photo="profile" extraTop={12} style={{ marginHorizontal: -space.md, marginTop: -space.md }} contentStyle={styles.heroContent}>
        <AppText variant="title" style={heroText.title}>
          {t('profile.title')}
        </AppText>
        <View style={styles.header}>
        <View style={styles.avatar}>
          <AppText variant="heading" style={styles.white}>
            {initials}
          </AppText>
        </View>
        <View style={styles.flex}>
          <AppText variant="heading" style={styles.white} numberOfLines={1}>
            {user?.name}
          </AppText>
          <View style={styles.phoneRow}>
            <Ionicons name="call-outline" size={14} color="rgba(255,255,255,0.85)" />
            <AppText variant="caption" style={styles.whiteSoft}>
              {user?.phone}
            </AppText>
          </View>
        </View>
        </View>
      </PhotoHero>

      <Section title={t('profile.preferences')}>
        <View style={styles.block}>
          <RowLabel icon="color-palette" color={c.primary} label={t('profile.appearance')} />
          <Segmented<ThemeMode>
            value={themeMode}
            onChange={setThemeMode}
            options={[
              { value: 'system', label: t('profile.system'), icon: 'phone-portrait-outline' },
              { value: 'light', label: t('profile.light'), icon: 'sunny-outline' },
              { value: 'dark', label: t('profile.dark'), icon: 'moon-outline' },
            ]}
          />
        </View>
        <Divider />
        <View style={styles.block}>
          <RowLabel icon="language" color={c.primary} label={t('profile.language')} />
          <Segmented<Language | 'device'>
            value={language ?? 'device'}
            onChange={(v) => setLanguage(v === 'device' ? null : v)}
            options={[
              { value: 'device', label: t('profile.auto') },
              { value: 'en', label: 'English' },
              { value: 'bn', label: 'বাংলা' },
            ]}
          />
        </View>
      </Section>

      <Section title={t('profile.security')}>
        <ToggleRow
          icon="finger-print"
          color={c.success}
          label={t('profile.biometric')}
          hint={t('profile.biometricHint')}
          value={biometricEnabled}
          onChange={toggleBiometric}
        />
        <Divider />
        <LinkRow
          icon="keypad"
          color={c.success}
          label={t('profile.changePin')}
          hint={t('profile.pinHint')}
          onPress={async () => {
            if (await authorize(t('profile.changePin'))) router.push({ pathname: '/security-setup', params: { mode: 'change' } });
          }}
        />
      </Section>

      <Section title={t('profile.alerts')}>
        <ToggleRow
          icon="notifications"
          color={c.warning}
          label={t('profile.notifications')}
          hint={t('profile.notificationsHint')}
          value={notificationsEnabled}
          onChange={toggleNotifications}
        />
        <Divider />
        <LinkRow
          icon="trending-down"
          color={c.success}
          label={t('priceAlerts.title')}
          hint={alertCount ? t('priceAlerts.count', { count: alertCount }) : t('priceAlerts.profileHint')}
          onPress={() => router.push('/price-alerts')}
        />
      </Section>

      <Section title={t('profile.help')}>
        <LinkRow
          icon="headset"
          color={c.primary}
          label={t('profile.callSupport')}
          hint={t('profile.supportHint')}
          onPress={() => Linking.openURL(`tel:${config.supportPhone}`)}
        />
      </Section>

      {__DEV__ && (
        <Section title={t('profile.developer')}>
          <LinkRow
            icon="timer"
            color={c.textMuted}
            label={t('profile.expireToken')}
            onPress={async () => {
              await tokenStorage.setAccessToken('expired-token');
              await qc.invalidateQueries({ queryKey: ['wallet'] }); // next call gets 401 -> refresh -> retry
              Toast.show({ type: 'info', text1: 'Token expired. Open Wallet: it refreshes silently.' });
            }}
          />
          <Divider />
          <LinkRow
            icon="trending-down"
            color={c.textMuted}
            label={t('profile.dropPrices')}
            onPress={async () => {
              setMockPriceDrop(30);
              Toast.show({ type: 'info', text1: 'Fares are 30% cheaper until the app reloads.' });
              await qc.invalidateQueries({ queryKey: ['flights'] });
              await checkPriceAlerts(); // a hit replaces the toast above with the alert
            }}
          />
          <Divider />
          <LinkRow
            icon="trash"
            color={c.textMuted}
            label={t('profile.resetMock')}
            onPress={async () => {
              await resetMockServer();
              await logout();
            }}
          />
        </Section>
      )}

      <Card style={styles.groupCard}>
        <LinkRow icon="log-out" color={c.danger} label={t('profile.logout')} onPress={confirmLogout} danger />
      </Card>

      <AppText variant="caption" tone="muted" center style={styles.version}>
        {t('profile.version', { version: Constants.expoConfig?.version ?? '1.0.0' })}
      </AppText>
    </Screen>
  );
}

type IconName = keyof typeof Ionicons.glyphMap;

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <AppText variant="caption" tone="muted" style={styles.sectionTitle} accessibilityRole="header">
        {title.toUpperCase()}
      </AppText>
      <Card style={styles.groupCard}>{children}</Card>
    </View>
  );
}

/** Rounded square with a tinted background: makes each row easy to scan. */
function IconTile({ icon, color }: { icon: IconName; color: string }) {
  const { radius } = useTheme();
  return (
    <View style={[styles.tile, { backgroundColor: `${color}22`, borderRadius: radius.sm + 2 }]}>
      <Ionicons name={icon} size={18} color={color} />
    </View>
  );
}

function RowLabel({ icon, color, label }: { icon: IconName; color: string; label: string }) {
  return (
    <View style={styles.labelRow}>
      <IconTile icon={icon} color={color} />
      <AppText variant="label">{label}</AppText>
    </View>
  );
}

function RowText({ label, hint, danger }: { label: string; hint?: string; danger?: boolean }) {
  return (
    <View style={styles.flex}>
      <AppText variant="label" tone={danger ? 'danger' : 'default'}>
        {label}
      </AppText>
      {!!hint && (
        <AppText variant="caption" tone="muted">
          {hint}
        </AppText>
      )}
    </View>
  );
}

function Divider() {
  const { c } = useTheme();
  // Starts after the icon tile, like iOS / Android settings lists
  return <View style={[styles.divider, { backgroundColor: c.border }]} />;
}

function ToggleRow({
  icon,
  color,
  label,
  hint,
  value,
  onChange,
}: {
  icon: IconName;
  color: string;
  label: string;
  hint?: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  const { c } = useTheme();
  return (
    <Pressable onPress={() => onChange(!value)} accessible={false} style={styles.row}>
      <IconTile icon={icon} color={color} />
      <RowText label={label} hint={hint} />
      <Switch
        value={value}
        onValueChange={onChange}
        accessibilityLabel={label}
        trackColor={{ false: c.border, true: c.primary }}
        // Web's default thumb is teal; keep it white like iOS
        thumbColor={Platform.OS === 'android' ? (value ? c.card : '#F4F4F5') : '#FFFFFF'}
        ios_backgroundColor={c.border}
        // react-native-web: the ON thumb has its own prop (default teal)
        {...(Platform.OS === 'web' ? { activeThumbColor: '#FFFFFF' } : {})}
      />
    </Pressable>
  );
}

function LinkRow({
  icon,
  color,
  label,
  hint,
  onPress,
  danger,
}: {
  icon: IconName;
  color: string;
  label: string;
  hint?: string;
  onPress: () => void;
  danger?: boolean;
}) {
  const { c } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={hint}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: c.primarySoft }]}
    >
      <IconTile icon={icon} color={color} />
      <RowText label={label} hint={hint} danger={danger} />
      {!danger && <Ionicons name="chevron-forward" size={18} color={c.textMuted} />}
    </Pressable>
  );
}

const TILE = 34;
const PAD = 14;

const styles = StyleSheet.create({
  flex: { flex: 1 },
  white: { color: '#fff' },
  whiteSoft: { color: 'rgba(255,255,255,0.85)' },
  heroContent: { paddingBottom: 32 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 14 },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  phoneRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
  section: { gap: 8 },
  sectionTitle: { letterSpacing: 0.8, marginLeft: 4 },
  groupCard: { padding: 0, overflow: 'hidden' },
  block: { padding: PAD, gap: 12 },
  labelRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, paddingHorizontal: PAD, paddingVertical: 10 },
  tile: { width: TILE, height: TILE, alignItems: 'center', justifyContent: 'center' },
  divider: { height: StyleSheet.hairlineWidth, marginLeft: PAD + TILE + 12 },
  version: { marginTop: -4, marginBottom: 8 },
});
