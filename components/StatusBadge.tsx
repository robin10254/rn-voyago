import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import type { BookingStatus, PaymentStatus } from '@/features/bookings/types';
import { useTheme } from '@/hooks/useTheme';

import { AppText } from './AppText';

type Status = PaymentStatus | BookingStatus;

/** Clear state for every payment/booking: pending, paid, failed, refunded… */
export function StatusBadge({ status }: { status: Status }) {
  const { c, radius } = useTheme();
  const { t } = useTranslation();
  const color: Record<Status, string> = {
    pending: c.warning,
    awaiting_payment: c.warning,
    success: c.success,
    confirmed: c.success,
    failed: c.danger,
    cancelled: c.danger,
    refunded: c.primary,
  };
  return (
    <View style={[styles.badge, { borderColor: color[status], borderRadius: radius.pill }]}>
      <AppText variant="caption" style={{ color: color[status], fontWeight: '600' }}>
        {t(`status.${status}`)}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { borderWidth: 1, paddingHorizontal: 8, paddingVertical: 2, alignSelf: 'flex-start' },
});
