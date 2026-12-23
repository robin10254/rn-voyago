import { Redirect } from 'expo-router';

/** "/" -> home. The (app) layout sends signed-out users to /login. */
export default function Index() {
  return <Redirect href="/home" />;
}
