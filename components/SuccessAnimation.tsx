import * as Haptics from 'expo-haptics';
import LottieView from 'lottie-react-native';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

/** Lottie success tick + a light "success" vibration (expo-haptics). */
export function SuccessAnimation({ size = 140 }: { size?: number }) {
  const { t } = useTranslation();
  useEffect(() => {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }, []);
  return (
    <View style={styles.wrap} accessible accessibilityLabel={t('a11y.success')}>
      <LottieView
        source={require('@/assets/animations/success.json')}
        autoPlay
        loop={false}
        style={{ width: size, height: size }}
      />
    </View>
  );
}

const styles = StyleSheet.create({ wrap: { alignSelf: 'center' } });
