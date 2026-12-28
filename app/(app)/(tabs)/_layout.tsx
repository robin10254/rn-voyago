import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { useTranslation } from 'react-i18next';
import type { ColorValue } from 'react-native';

import { useUpcomingCount } from '@/features/bookings/api';
import { useTheme } from '@/hooks/useTheme';

type IconName = keyof typeof Ionicons.glyphMap;
const icon = (name: IconName) =>
  function TabIcon({ color, size }: { color: ColorValue; size: number }) {
    return <Ionicons name={name} color={color as string} size={size} />;
  };

/** Bottom tabs: /home, /bookings, /wallet, /profile */
export default function TabsLayout() {
  const { c, fonts } = useTheme();
  const { t } = useTranslation();
  const upcoming = useUpcomingCount();

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: c.primary,
        tabBarInactiveTintColor: c.textMuted,
        tabBarStyle: { backgroundColor: c.card, borderTopColor: c.border },
        tabBarLabelStyle: { fontFamily: fonts.medium },
        headerStyle: { backgroundColor: c.card },
        headerTitleStyle: { fontFamily: fonts.semibold, color: c.text },
      }}
    >
      <Tabs.Screen name="home" options={{ title: t('tabs.home'), headerShown: false, tabBarIcon: icon('home') }} />
      <Tabs.Screen
        name="bookings"
        options={{
          title: t('tabs.bookings'),
          headerShown: false,
          tabBarIcon: icon('airplane'),
          tabBarBadge: upcoming > 0 ? upcoming : undefined,
        }}
      />
      <Tabs.Screen name="wallet" options={{ title: t('tabs.wallet'), headerShown: false, tabBarIcon: icon('wallet') }} />
      <Tabs.Screen name="profile" options={{ title: t('tabs.profile'), headerShown: false, tabBarIcon: icon('person-circle') }} />
    </Tabs>
  );
}
