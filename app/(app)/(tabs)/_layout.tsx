import { Tabs } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { TabBar } from '@/components/TabBar';
import { useUpcomingCount } from '@/features/bookings/api';
import { useTheme } from '@/hooks/useTheme';

/**
 * Bottom tabs: /home, /bookings, /wallet, /profile
 * The look lives in components/TabBar.tsx (floating card + sliding pill); icons are mapped there by route name.
 */
export default function TabsLayout() {
  const { c, fonts } = useTheme();
  const { t } = useTranslation();
  const upcoming = useUpcomingCount();

  return (
    <Tabs
      tabBar={(props) => <TabBar {...props} />}
      screenOptions={{
        headerStyle: { backgroundColor: c.card },
        headerTitleStyle: { fontFamily: fonts.semibold, color: c.text },
      }}
    >
      <Tabs.Screen name="home" options={{ title: t('tabs.home'), headerShown: false }} />
      <Tabs.Screen
        name="bookings"
        options={{
          title: t('tabs.bookings'),
          headerShown: false,
          tabBarBadge: upcoming > 0 ? upcoming : undefined,
        }}
      />
      <Tabs.Screen name="wallet" options={{ title: t('tabs.wallet'), headerShown: false }} />
      <Tabs.Screen name="profile" options={{ title: t('tabs.profile'), headerShown: false }} />
    </Tabs>
  );
}
