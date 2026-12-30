import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';

import { PIN_LENGTH } from '@/services/pin';
import { useTheme } from '@/hooks/useTheme';

import { AppText } from './AppText';

type Props = {
  title: string;
  subtitle?: string;
  error?: string | null;
  onComplete: (pin: string) => void;
  /** e.g. a Face ID button in the bottom-left key */
  leftKey?: { icon: keyof typeof Ionicons.glyphMap; label: string; onPress: () => void };
  busy?: boolean;
};

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'left', '0', 'del'] as const;

/** Our own keypad (not the system keyboard): fixed layout, no autofill, no clipboard. */
export function PinPad({ title, subtitle, error, onComplete, leftKey, busy }: Props) {
  const { c } = useTheme();
  const { t } = useTranslation();
  const [pin, setPin] = useState('');
  const shake = useSharedValue(0);
  const dotsStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shake.value }] }));

  useEffect(() => {
    if (!error) return;
    setPin('');
    shake.value = withSequence(
      withTiming(-10, { duration: 50 }),
      withTiming(10, { duration: 50 }),
      withTiming(-6, { duration: 50 }),
      withTiming(0, { duration: 50 }),
    );
    if (Platform.OS !== 'web') void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
  }, [error, shake]);

  const press = (k: (typeof KEYS)[number]) => {
    if (busy) return;
    if (k === 'left') return leftKey?.onPress();
    if (k === 'del') return setPin((p) => p.slice(0, -1));
    if (Platform.OS !== 'web') void Haptics.selectionAsync();
    const next = (pin + k).slice(0, PIN_LENGTH);
    setPin(next);
    if (next.length === PIN_LENGTH) {
      onComplete(next);
      setTimeout(() => setPin(''), 150);
    }
  };

  return (
    <View style={styles.wrap}>
      <AppText variant="title" center>
        {title}
      </AppText>
      {subtitle && (
        <AppText tone="muted" center>
          {subtitle}
        </AppText>
      )}
      <Animated.View style={[styles.dots, dotsStyle]} accessibilityLabel={t('a11y.pinDigits', { count: pin.length, total: PIN_LENGTH })}>
        {Array.from({ length: PIN_LENGTH }, (_, i) => (
          <View
            key={i}
            style={[styles.dot, { borderColor: c.primary }, i < pin.length && { backgroundColor: c.primary }]}
          />
        ))}
      </Animated.View>
      <AppText tone="danger" center style={styles.error} accessibilityLiveRegion="assertive">
        {error ?? ' '}
      </AppText>
      <View style={styles.grid}>
        {KEYS.map((k) => {
          if (k === 'left' && !leftKey) return <View key={k} style={styles.key} />;
          const label = k === 'left' ? leftKey!.label : k === 'del' ? t('security.deletePin') : k;
          return (
            <Pressable
              key={k}
              onPress={() => press(k)}
              accessibilityRole="button"
              accessibilityLabel={label}
              style={({ pressed }) => [styles.key, pressed && { backgroundColor: c.primarySoft }]}
            >
              {k === 'left' ? (
                <Ionicons name={leftKey!.icon} size={28} color={c.primary} />
              ) : k === 'del' ? (
                <Ionicons name="backspace-outline" size={26} color={c.text} />
              ) : (
                <AppText variant="title">{k}</AppText>
              )}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: 12, padding: 24 },
  dots: { flexDirection: 'row', gap: 18, marginTop: 12 },
  dot: { width: 16, height: 16, borderRadius: 8, borderWidth: 2 },
  error: { minHeight: 20 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', width: 270, justifyContent: 'space-between', rowGap: 10 },
  key: { width: 76, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center' },
});
