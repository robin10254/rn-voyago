import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/Button';
import { Screen } from '@/components/Screen';
import { EmptyView } from '@/components/StateViews';

/** Unknown route or a bad deep link (e.g. voyago://nope). */
export default function NotFound() {
  const { t } = useTranslation();
  return (
    <Screen>
      <EmptyView icon="compass-outline" title={t('errors.notFound')} />
      <Button title={t('errors.goHome')} onPress={() => router.replace('/home')} style={{ margin: 16 }} />
    </Screen>
  );
}
