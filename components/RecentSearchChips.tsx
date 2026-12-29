import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut, LinearTransition } from 'react-native-reanimated';

import { AppText } from '@/components/AppText';
import { useTheme } from '@/hooks/useTheme';
import { useRecentSearches, type RecentRoute } from '@/store/recentSearches';

type Props = {
  /** Tap a chip: fill the form with this route and search. */
  onPick: (route: RecentRoute) => void;
};

/**
 * "Recent searches" row on Home: horizontal chips like "DAC → CXB".
 * Renders nothing until the user has searched at least once.
 */
export function RecentSearchChips({ onPick }: Props) {
  const { t } = useTranslation();
  const { c, fonts } = useTheme();
  const routes = useRecentSearches((s) => s.routes);
  const { remove, clear } = useRecentSearches.getState();

  if (routes.length === 0) return null;

  return (
    <Animated.View entering={FadeIn.duration(250)} style={styles.wrap}>
      <View style={styles.header}>
        <Ionicons name="time-outline" size={16} color={c.textMuted} />
        <AppText variant="caption" tone="muted" style={styles.flex}>
          {t('home.recent')}
        </AppText>
        <Pressable onPress={clear} hitSlop={10} accessibilityRole="button" accessibilityLabel={t('home.clearRecent')}>
          <AppText variant="caption" style={{ color: c.primary, fontFamily: fonts.semibold }}>
            {t('home.clear')}
          </AppText>
        </Pressable>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        {routes.map((r) => {
          const key = `${r.from.code}-${r.to.code}`;
          const label = `${r.from.city} → ${r.to.city}`;
          return (
            <Animated.View key={key} entering={FadeIn} exiting={FadeOut} layout={LinearTransition}>
              <View style={[styles.chip, { backgroundColor: c.primarySoft }]}>
                <Pressable
                  onPress={() => onPick(r)}
                  accessibilityRole="button"
                  accessibilityLabel={t('home.searchRoute', { route: label })}
                  style={({ pressed }) => [styles.chipMain, pressed && { opacity: 0.6 }]}
                >
                  <Ionicons name="airplane" size={14} color={c.primary} />
                  <AppText variant="caption" style={{ color: c.primary, fontFamily: fonts.semibold }}>
                    {r.from.code} → {r.to.code}
                  </AppText>
                </Pressable>
                <Pressable
                  onPress={() => remove(r)}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel={t('home.removeRecent', { route: label })}
                  style={styles.close}
                >
                  <Ionicons name="close" size={14} color={c.primary} />
                </Pressable>
              </View>
            </Animated.View>
          );
        })}
      </ScrollView>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  wrap: { gap: 8 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  row: { gap: 8, paddingRight: 4 },
  chip: { flexDirection: 'row', alignItems: 'center', borderRadius: 999, paddingLeft: 12, paddingRight: 6, minHeight: 36 },
  chipMain: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 8 },
  close: { padding: 6, marginLeft: 2 },
});
