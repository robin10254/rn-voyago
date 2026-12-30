import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import Animated, { ZoomIn } from 'react-native-reanimated';

import { useTheme } from '@/hooks/useTheme';

/** Web fallback (lottie-react-native needs extra web packages): a Reanimated zoom-in tick. */
export function SuccessAnimation({ size = 140 }: { size?: number }) {
  const { c } = useTheme();
  const { t } = useTranslation();
  return (
    <Animated.View entering={ZoomIn.springify()} style={{ alignSelf: 'center' }} accessibilityLabel={t('a11y.success')}>
      <Ionicons name="checkmark-circle" size={size} color={c.success} />
    </Animated.View>
  );
}
