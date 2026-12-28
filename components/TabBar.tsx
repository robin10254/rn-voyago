import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import type { BottomTabBarProps } from 'expo-router/build/react-navigation/bottom-tabs/types';
import { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { useTheme } from '@/hooks/useTheme';

type IconName = keyof typeof Ionicons.glyphMap;

/** Outline icon when idle, filled icon when the tab is active. */
const ICONS: Record<string, [idle: IconName, active: IconName]> = {
  home: ['home-outline', 'home'],
  bookings: ['airplane-outline', 'airplane'],
  wallet: ['wallet-outline', 'wallet'],
  profile: ['person-circle-outline', 'person-circle'],
};

const BAR_HEIGHT = 64;
const PAD = 6; // inner padding around the tabs; the pill sits inside it

/**
 * Floating bottom tab bar.
 * - A rounded card that floats above the screen edge (and the home indicator).
 * - A soft pill slides behind the active tab (spring animation on the UI thread).
 * - Active tab: filled icon + bold primary label. Idle tabs: outline icon, muted label.
 * - Badge from `tabBarBadge`, light haptic on native, full a11y (role "tab", selected state).
 */
export function TabBar({ state, descriptors, emitter, navigateToTab, insets }: BottomTabBarProps) {
  const { c, fonts, shadow, scheme } = useTheme();
  const [width, setWidth] = useState(0);
  const count = state.routes.length;
  const tabW = width > 0 ? (width - PAD * 2) / count : 0;

  const x = useSharedValue(0);
  useEffect(() => {
    x.value = withSpring(state.index * tabW, { damping: 18, stiffness: 220, mass: 0.8 });
  }, [state.index, tabW, x]);
  const pillStyle = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));

  return (
    <View style={[styles.outer, { backgroundColor: c.bg, paddingBottom: Math.max(insets.bottom, 10) }]}>
      <View
        role="tablist"
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        style={[
          styles.bar,
          { backgroundColor: c.card, borderColor: c.border },
          scheme === 'dark' ? null : shadow(3),
        ]}
      >
        {tabW > 0 && (
          <Animated.View
            pointerEvents="none"
            style={[styles.pill, { width: tabW, backgroundColor: c.primarySoft }, pillStyle]}
          />
        )}

        {state.routes.map((route, index) => {
          const { options } = descriptors[route.key];
          const focused = index === state.index;
          const label = typeof options.title === 'string' ? options.title : route.name;
          const [idle, active] = ICONS[route.name] ?? ['ellipse-outline', 'ellipse'];
          const badge = options.tabBarBadge;
          const color = focused ? c.primary : c.textMuted;

          const onPress = () => {
            const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (!focused && !event.defaultPrevented) {
              if (Platform.OS !== 'web') void Haptics.selectionAsync();
              navigateToTab(route.key);
            }
          };

          return (
            <Pressable
              key={route.key}
              role="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={badge != null ? `${label}, ${badge}` : label}
              onPress={onPress}
              onLongPress={() => emitter.emit({ type: 'tabLongPress', target: route.key })}
              style={({ pressed }) => [styles.tab, pressed && !focused && { opacity: 0.6 }]}
            >
              <View>
                <Ionicons name={focused ? active : idle} size={23} color={color} />
                {badge != null && (
                  <View style={[styles.badge, { backgroundColor: c.danger, borderColor: c.card }]}>
                    <Text style={[styles.badgeText, { fontFamily: fonts.bold }]}>{badge}</Text>
                  </View>
                )}
              </View>
              <Text
                numberOfLines={1}
                style={[styles.label, { color, fontFamily: focused ? fonts.semibold : fonts.medium }]}
              >
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: { paddingHorizontal: 12, paddingTop: 6 },
  bar: {
    flexDirection: 'row',
    height: BAR_HEIGHT,
    padding: PAD,
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    maxWidth: 520,
    width: '100%',
    alignSelf: 'center',
  },
  pill: { position: 'absolute', top: PAD, bottom: PAD, left: PAD, borderRadius: 18 },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2, minHeight: 44 },
  label: { fontSize: 11, letterSpacing: 0.1 },
  badge: {
    position: 'absolute',
    top: -5,
    right: -10,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    borderRadius: 9,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { color: '#FFFFFF', fontSize: 10, lineHeight: 12 },
});
