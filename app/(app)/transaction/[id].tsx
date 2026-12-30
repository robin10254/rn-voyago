import * as Clipboard from 'expo-clipboard';
import { useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Share, StyleSheet } from 'react-native';
import Toast from 'react-native-toast-message';

import { AmountText } from '@/components/AmountText';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { InfoRow } from '@/components/InfoRow';
import { Screen } from '@/components/Screen';
import { ErrorView, LoadingView } from '@/components/StateViews';
import { StatusBadge } from '@/components/StatusBadge';
import { useTransaction } from '@/features/wallet/api';
import { useSecureScreen } from '@/hooks/useSecureScreen';
import { formatDateTime } from '@/utils/date';
import { formatMoney } from '@/utils/money';

/** "/transaction/tx_…" receipt. Every receipt shows the transaction ID. */
export default function TransactionReceipt() {
  useSecureScreen('receipt');
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useTranslation();
  const { data: tx, isLoading, error, refetch } = useTransaction(id);

  if (isLoading) return <LoadingView />;
  if (error || !tx) return <ErrorView error={error} onRetry={refetch} />;

  return (
    <Screen scroll>
      <Card style={styles.card}>
        <AppText tone="muted" center>
          {tx.title}
        </AppText>
        <AmountText amount={tx.amount} direction={tx.direction} variant="display" center />
        <StatusBadge status={tx.status} />
      </Card>
      <Card style={styles.gap}>
        {tx.counterparty && <InfoRow label={t('wallet.to')} value={tx.counterparty} />}
        <InfoRow label={t('wallet.dateTime')} value={formatDateTime(tx.createdAt)} />
        <InfoRow label={t('wallet.reference')} value={tx.reference} />
        {tx.note && <InfoRow label={t('wallet.note')} value={tx.note} />}
      </Card>
      <Button
        title={`${t('common.copy')} ${t('wallet.reference')}`}
        icon="copy"
        variant="secondary"
        onPress={async () => {
          await Clipboard.setStringAsync(tx.reference);
          Toast.show({ type: 'success', text1: t('common.copy'), text2: tx.reference });
        }}
      />
      <Button
        title={t('common.share')}
        icon="share-social"
        variant="ghost"
        onPress={() =>
          Share.share({ message: `${t('wallet.receiptText')}\n${tx.title}\n${formatMoney(tx.amount)}\nID: ${tx.reference}\n${formatDateTime(tx.createdAt)}` })
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { alignItems: 'center', gap: 8 },
  gap: { gap: 10 },
});
