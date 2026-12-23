import { Redirect, Stack } from 'expo-router';

import { useAuth } from '@/store/auth';
import { useSettings } from '@/store/settings';

/**
 * Login screens. Already signed in? Go into the app. This redirect is
 * declarative: after OTP verify we only call signIn(), and this layout
 * re-renders and moves the user on. No navigation code in the OTP screen.
 */
export default function AuthLayout() {
  const status = useAuth((s) => s.status);
  const pinSet = useSettings((s) => s.pinSet);
  if (status === 'signedIn') return <Redirect href={pinSet ? '/home' : '/security-setup'} />;
  return <Stack screenOptions={{ headerShown: false }} />;
}
