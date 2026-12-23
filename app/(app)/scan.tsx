import { CameraView, useCameraPermissions, type BarcodeScanningResult } from 'expo-camera';
import * as Linking from 'expo-linking';
import { router } from 'expo-router';
import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Toast from 'react-native-toast-message';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { IconButton } from '@/components/IconButton';
import { LoadingView } from '@/components/StateViews';
import { BD_PHONE } from '@/features/auth/schemas';

/**
 * "/scan": scan a Voyago QR to pay (expo-camera).
 * Permission: ask first; if the user said "no" and can't be asked again,
 * send them to Settings instead of showing a dead screen.
 */
export default function Scan() {
  const { t } = useTranslation();
  const [permission, requestPermission] = useCameraPermissions();
  const handled = useRef(false); // the camera fires many times per second

  if (!permission) return <LoadingView />;

  if (!permission.granted) {
    return (
      <SafeAreaView style={styles.center}>
        <AppText variant="heading" center>
          {t('wallet.cameraDenied')}
        </AppText>
        {permission.canAskAgain ? (
          <Button title={t('wallet.allowCamera')} onPress={requestPermission} />
        ) : (
          <Button title={t('wallet.openSettings')} onPress={() => Linking.openSettings()} />
        )}
        <Button title={t('common.close')} variant="ghost" onPress={() => router.back()} />
      </SafeAreaView>
    );
  }

  const onScan = ({ data }: BarcodeScanningResult) => {
    if (handled.current) return;
    const { path, queryParams } = Linking.parse(data);
    const to = typeof queryParams?.to === 'string' ? queryParams.to : '';
    if (path !== 'pay' || !BD_PHONE.test(to)) {
      handled.current = true;
      Toast.show({ type: 'error', text1: t('wallet.invalidQr') });
      setTimeout(() => (handled.current = false), 2000);
      return;
    }
    handled.current = true;
    router.replace({ pathname: '/send-money', params: { to } });
  };

  return (
    <View style={styles.flex}>
      <CameraView style={StyleSheet.absoluteFill} facing="back" barcodeScannerSettings={{ barcodeTypes: ['qr'] }} onBarcodeScanned={onScan} />
      <SafeAreaView style={styles.overlay}>
        <IconButton icon="close" color="#fff" accessibilityLabel={t('common.close')} onPress={() => router.back()} />
        <View style={styles.frame} />
        <AppText style={styles.white} center>
          {t('wallet.scanHint')}
        </AppText>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: '#000' },
  center: { flex: 1, justifyContent: 'center', padding: 24, gap: 16 },
  overlay: { flex: 1, padding: 16, justifyContent: 'space-between', alignItems: 'center' },
  frame: { width: 240, height: 240, borderWidth: 3, borderColor: '#fff', borderRadius: 24 },
  white: { color: '#fff', marginBottom: 32 },
});
