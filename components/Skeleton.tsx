import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View, type DimensionValue } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { useTheme } from '@/hooks/useTheme';

/** A gray pulsing box. Shown in the SHAPE of the content that's loading. */
export function Skeleton({ width = '100%', height = 16, radius = 8 }: { width?: DimensionValue; height?: number; radius?: number }) {
  const { c } = useTheme();
  const opacity = useSharedValue(0.5);
  useEffect(() => {
    opacity.value = withRepeat(withTiming(1, { duration: 700 }), -1, true);
  }, [opacity]);
  const style = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return <Animated.View style={[{ width, height, borderRadius: radius, backgroundColor: c.skeleton }, style]} />;
}

export function CardSkeletonList({ count = 4 }: { count?: number }) {
  const { c, radius } = useTheme();
  const { t } = useTranslation();
  return (
    <View style={styles.list} accessibilityLabel={t('common.loading')}>
      {Array.from({ length: count }, (_, i) => (
        <View key={i} style={[styles.card, { backgroundColor: c.card, borderRadius: radius.lg }]}>
          <Skeleton width="40%" />
          <Skeleton height={28} />
          <Skeleton width="60%" />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { padding: 16, gap: 12 },
  card: { padding: 16, gap: 10 },
});
