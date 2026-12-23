import { LinearGradient } from 'expo-linear-gradient';
import { memo } from 'react';
import { useTranslation } from 'react-i18next';
import { ImageBackground, Pressable, StyleSheet } from 'react-native';

import type { HolidayPackage } from '@/features/packages/types';
import { useTheme } from '@/hooks/useTheme';

import { AmountText } from './AmountText';
import { AppText } from './AppText';

type Props = { pkg: HolidayPackage; onPress: (id: string) => void; width: number };

/** ImageBackground = an Image you can put children on top of. Gradient keeps text readable. */
export const PackageCard = memo(function PackageCard({ pkg, onPress, width }: Props) {
  const { radius } = useTheme();
  const { t } = useTranslation();
  return (
    <Pressable
      onPress={() => onPress(pkg.id)}
      accessibilityRole="button"
      accessibilityLabel={pkg.title}
      style={({ pressed }) => [{ width, borderRadius: radius.lg }, styles.card, pressed && { opacity: 0.85 }]}
    >
      <ImageBackground source={{ uri: pkg.imageUrl }} style={styles.image} resizeMode="cover">
        <LinearGradient colors={['transparent', 'rgba(0,0,0,0.8)']} style={styles.overlay}>
          <AppText variant="caption" style={styles.white}>
            {pkg.destination} · {t('common.nights', { count: pkg.nights })}
          </AppText>
          <AppText variant="heading" style={styles.white} numberOfLines={2}>
            {pkg.title}
          </AppText>
          <AmountText amount={pkg.price} variant="label" style={styles.white} />
        </LinearGradient>
      </ImageBackground>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  card: { overflow: 'hidden', height: 200 },
  image: { flex: 1, justifyContent: 'flex-end', backgroundColor: '#334' },
  overlay: { padding: 14, gap: 2, paddingTop: 60 },
  white: { color: '#fff' },
});
