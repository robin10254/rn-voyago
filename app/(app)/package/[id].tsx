import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { AmountText } from '@/components/AmountText';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Screen } from '@/components/Screen';
import { ErrorView, LoadingView } from '@/components/StateViews';
import { usePackage } from '@/features/packages/api';
import { useTheme } from '@/hooks/useTheme';
import { formatMoney } from '@/utils/money';

/** "/package/pkg-001" */
export default function PackageDetails() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useTranslation();
  const { c, radius } = useTheme();
  const { data: pkg, isLoading, error, refetch } = usePackage(id);

  if (isLoading) return <LoadingView />;
  if (error || !pkg) return <ErrorView error={error} onRetry={refetch} />;

  const list = (items: string[], icon: keyof typeof Ionicons.glyphMap) =>
    items.map((item, i) => (
      // Staggered fade-in: each row 60ms after the previous one
      <Animated.View key={item} entering={FadeInDown.delay(i * 60)} style={styles.row}>
        <Ionicons name={icon} size={18} color={c.primary} />
        <AppText style={styles.flex}>{item}</AppText>
      </Animated.View>
    ));

  return (
    <Screen
      scroll
      footer={
        <View style={styles.footer}>
          <View style={styles.flex}>
            <AmountText amount={pkg.price} variant="title" tone="primary" />
            <AppText variant="caption" tone="muted" style={styles.strike}>
              {formatMoney(pkg.originalPrice)}
            </AppText>
          </View>
          <Button
            title={t('packages.book')}
            onPress={() => router.push({ pathname: '/checkout', params: { kind: 'package', itemId: pkg.id, quantity: '1' } })}
            style={styles.flex}
          />
        </View>
      }
    >
      <Stack.Screen options={{ title: pkg.destination }} />
      <Image source={{ uri: pkg.imageUrl }} placeholder={{ blurhash: pkg.blurhash }} contentFit="cover" transition={300} style={[styles.image, { borderRadius: radius.lg }]} />
      <AppText variant="title">{pkg.title}</AppText>
      <AppText tone="muted">
        {pkg.destination} · {t('common.nights', { count: pkg.nights })}
      </AppText>
      <Card style={styles.gap}>
        <AppText variant="heading">{t('packages.highlights')}</AppText>
        {list(pkg.highlights, 'sparkles-outline')}
      </Card>
      <Card style={styles.gap}>
        <AppText variant="heading">{t('packages.inclusions')}</AppText>
        {list(pkg.inclusions, 'checkmark-circle-outline')}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  image: { width: '100%', height: 220 },
  gap: { gap: 10 },
  row: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  footer: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  strike: { textDecorationLine: 'line-through' },
});
