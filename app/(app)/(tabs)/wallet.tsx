import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router, type Href } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, RefreshControl, SectionList, StyleSheet, View } from 'react-native';

import { AmountText } from '@/components/AmountText';
import { AppText } from '@/components/AppText';
import { IconButton } from '@/components/IconButton';
import { PhotoHero, heroText } from '@/components/PhotoHero';
import { Skeleton } from '@/components/Skeleton';
import { EmptyView, ErrorView } from '@/components/StateViews';
import { useTabBarSpace } from '@/components/TabBar';
import { TransactionRow } from '@/components/TransactionRow';
import { useTransactions, useWallet } from '@/features/wallet/api';
import type { Transaction } from '@/features/wallet/types';
import { useRefreshOnFocus } from '@/hooks/useRefreshOnFocus';
import { useSecureScreen } from '@/hooks/useSecureScreen';
import { useTheme } from '@/hooks/useTheme';
import { daySectionTitle } from '@/utils/date';
import { formatMoney } from '@/utils/money';

/**
 * "/wallet": balance + actions + transaction history.
 * - screenshots blocked while this screen is open
 * - balance refetches every time you come back to this tab
 * - history: useInfiniteQuery + SectionList grouped by day ("Today", "Yesterday"…)
 */
export default function WalletScreen() {
  const tabSpace = useTabBarSpace();
  useSecureScreen('wallet');
  const { t } = useTranslation();
  const { c, radius, space, shadow } = useTheme();
  const [hidden, setHidden] = useState(false);

  const wallet = useWallet();
  const txs = useTransactions();
  useRefreshOnFocus(wallet.refetch);

  const sections = useMemo(() => {
    const items = txs.data?.pages.flatMap((p) => p.items) ?? [];
    const groups = new Map<string, Transaction[]>();
    for (const tx of items) {
      const key = daySectionTitle(tx.createdAt, { today: t('common.today'), yesterday: t('common.yesterday') });
      groups.set(key, [...(groups.get(key) ?? []), tx]);
    }
    return [...groups].map(([title, data]) => ({ title, data }));
  }, [txs.data, t]);

  const openTx = useCallback((id: string) => router.push({ pathname: '/transaction/[id]', params: { id } }), []);
  const renderItem = useCallback(({ item }: { item: Transaction }) => <TransactionRow tx={item} onPress={openTx} />, [openTx]);

  const onRefresh = () => {
    void wallet.refetch();
    void txs.refetch();
  };

  const actions: { icon: keyof typeof Ionicons.glyphMap; label: string; href: Href }[] = [
    { icon: 'paper-plane', label: t('wallet.send'), href: '/send-money' },
    { icon: 'qr-code', label: t('wallet.receive'), href: '/receive' },
    { icon: 'scan', label: t('wallet.scan'), href: '/scan' },
    { icon: 'add-circle', label: t('wallet.addMoney'), href: '/add-money' },
  ];

  const header = (
    <View style={{ gap: space.md, marginBottom: space.sm }}>
      <PhotoHero photo="wallet" extraTop={12} style={{ marginHorizontal: -space.md }} contentStyle={styles.hero}>
        <AppText variant="title" style={heroText.title}>
          {t('wallet.title')}
        </AppText>
        <AppText style={heroText.soft}>{t('wallet.heroHint')}</AppText>
      </PhotoHero>
      <LinearGradient
        colors={['#0F3D91', c.primary]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.balanceCard, shadow(3), { borderRadius: radius.lg, marginTop: -84 }]}
      >
        <View style={styles.row}>
          <AppText style={styles.white}>{t('wallet.balance')}</AppText>
          <IconButton
            icon={hidden ? 'eye-off' : 'eye'}
            color="#fff"
            accessibilityLabel={hidden ? t('wallet.showBalance') : t('wallet.hideBalance')}
            onPress={() => setHidden((h) => !h)}
          />
        </View>
        {wallet.isLoading ? (
          <Skeleton height={36} width="60%" />
        ) : wallet.data ? (
          <AmountText amount={wallet.data.balance} hidden={hidden} variant="display" style={styles.white} />
        ) : (
          <AppText style={styles.white}>—</AppText>
        )}
        {wallet.data && (
          <AppText variant="caption" style={styles.white}>
            {wallet.data.holderName} · {wallet.data.phone} · {t('wallet.dailyLimit', { amount: formatMoney(wallet.data.dailyLimit) })}
          </AppText>
        )}
      </LinearGradient>

      <View style={styles.actions}>
        {actions.map((a) => (
          <Pressable
            key={a.label}
            onPress={() => router.push(a.href)}
            accessibilityRole="button"
            accessibilityLabel={a.label}
            style={({ pressed }) => [styles.action, pressed && { opacity: 0.6 }]}
          >
            <View style={[styles.actionIcon, { backgroundColor: c.primarySoft }]}>
              <Ionicons name={a.icon} size={24} color={c.primary} />
            </View>
            <AppText variant="caption" center>
              {a.label}
            </AppText>
          </Pressable>
        ))}
      </View>
      <AppText variant="heading">{t('wallet.history')}</AppText>
    </View>
  );

  return (
    <View style={[styles.flex, { backgroundColor: c.bg }]}>
      <SectionList
        sections={sections}
        keyExtractor={(tx) => tx.id}
        renderItem={renderItem}
        renderSectionHeader={({ section }) => (
          <AppText variant="label" tone="muted" style={[styles.sectionHeader, { backgroundColor: c.bg }]}>
            {section.title}
          </AppText>
        )}
        ListHeaderComponent={header}
        contentContainerStyle={{ paddingHorizontal: space.md, paddingBottom: tabSpace }}
        stickySectionHeadersEnabled={false}
        onEndReached={() => txs.hasNextPage && !txs.isFetchingNextPage && txs.fetchNextPage()}
        onEndReachedThreshold={0.4}
        refreshControl={<RefreshControl refreshing={wallet.isRefetching} onRefresh={onRefresh} tintColor={c.primary} />}
        ListFooterComponent={txs.isFetchingNextPage ? <ActivityIndicator color={c.primary} style={styles.footer} /> : undefined}
        ListEmptyComponent={
          txs.isLoading ? (
            <Skeleton height={240} />
          ) : txs.error ? (
            <ErrorView error={txs.error} onRetry={() => txs.refetch()} />
          ) : (
            <EmptyView icon="receipt-outline" title={t('wallet.noTransactions')} />
          )
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  white: { color: '#fff' },
  hero: { paddingBottom: 116 },
  balanceCard: { padding: 20, gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  actions: { flexDirection: 'row', justifyContent: 'space-between' },
  action: { alignItems: 'center', gap: 6, flex: 1, minHeight: 72 },
  actionIcon: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  sectionHeader: { paddingVertical: 8 },
  footer: { marginVertical: 16 },
});
