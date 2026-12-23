import * as Clipboard from 'expo-clipboard';
import * as Linking from 'expo-linking';
import { useTranslation } from 'react-i18next';
import { Share, StyleSheet, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import Toast from 'react-native-toast-message';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Screen } from '@/components/Screen';
import { useSecureScreen } from '@/hooks/useSecureScreen';
import { useAuth } from '@/store/auth';

/**
 * "/receive": my payment QR (react-native-qrcode-svg).
 * The QR is a deep link: voyago://pay?to=01…&name=…
 * Scanned in Voyago -> opens Send money pre-filled.
 */
export default function Receive() {
  useSecureScreen('receive');
  const { t } = useTranslation();
  const user = useAuth((s) => s.user);
  if (!user) return null;
  const link = Linking.createURL('pay', { queryParams: { to: user.phone, name: user.name } });

  return (
    <Screen scroll contentStyle={styles.center}>
      <Card style={styles.card}>
        <AppText variant="heading" center>
          {user.name}
        </AppText>
        <AppText tone="muted" center>
          {user.phone}
        </AppText>
        <View style={styles.qr} accessibilityLabel="Your payment QR code">
          <QRCode value={link} size={220} backgroundColor="#fff" color="#000" />
        </View>
        <AppText tone="muted" center>
          {t('wallet.receiveHint')}
        </AppText>
      </Card>
      <Button
        title={t('wallet.copyNumber')}
        icon="copy"
        variant="secondary"
        onPress={async () => {
          await Clipboard.setStringAsync(user.phone);
          Toast.show({ type: 'success', text1: t('common.copy'), text2: user.phone });
        }}
      />
      <Button title={t('common.share')} icon="share-social" variant="ghost" onPress={() => Share.share({ message: link })} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flexGrow: 1, justifyContent: 'center' },
  card: { alignItems: 'center', gap: 10 },
  qr: { padding: 12, backgroundColor: '#fff', borderRadius: 12, marginVertical: 8 },
});
