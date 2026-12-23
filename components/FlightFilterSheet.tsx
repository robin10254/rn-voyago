import { BottomSheetBackdrop, BottomSheetModal, BottomSheetScrollView } from '@gorhom/bottom-sheet';
import { forwardRef, useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import type { FlightSort } from '@/features/flights/types';
import { useTheme } from '@/hooks/useTheme';
import { useSearch } from '@/store/search';

import { AppText } from './AppText';
import { Button } from './Button';
import { Segmented } from './Segmented';

type Props = { airlines: { code: string; name: string }[] };

/**
 * Bottom sheet (@gorhom/bottom-sheet) for sort + filters.
 * Changes go straight to the search store; the store is part of the
 * React Query key, so results update by themselves.
 */
export const FlightFilterSheet = forwardRef<BottomSheetModal, Props>(function FlightFilterSheet({ airlines }, ref) {
  const { c, radius } = useTheme();
  const { t } = useTranslation();
  const snapPoints = useMemo(() => ['60%', '90%'], []);
  const sort = useSearch((s) => s.sort);
  const maxStops = useSearch((s) => s.maxStops);
  const selected = useSearch((s) => s.airlines);
  const { setSort, setMaxStops, toggleAirline, resetFilters } = useSearch.getState();

  const renderBackdrop = useCallback(
    (p: React.ComponentProps<typeof BottomSheetBackdrop>) => (
      <BottomSheetBackdrop {...p} appearsOnIndex={0} disappearsOnIndex={-1} />
    ),
    [],
  );

  const chip = (active: boolean, label: string, onPress: () => void) => (
    <Pressable
      key={label}
      onPress={onPress}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: active }}
      style={[
        styles.chip,
        { borderRadius: radius.pill, borderColor: active ? c.primary : c.border },
        active && { backgroundColor: c.primarySoft },
      ]}
    >
      <AppText variant="label" tone={active ? 'primary' : 'default'}>
        {label}
      </AppText>
    </Pressable>
  );

  return (
    <BottomSheetModal
      ref={ref}
      snapPoints={snapPoints}
      backdropComponent={renderBackdrop}
      backgroundStyle={{ backgroundColor: c.card }}
      handleIndicatorStyle={{ backgroundColor: c.textMuted }}
    >
      <BottomSheetScrollView contentContainerStyle={styles.content}>
        <AppText variant="heading">{t('flights.sort')}</AppText>
        <Segmented<FlightSort>
          value={sort}
          onChange={setSort}
          options={[
            { value: 'price', label: t('flights.sortPrice') },
            { value: 'departure', label: t('flights.sortDeparture') },
            { value: 'duration', label: t('flights.sortDuration') },
          ]}
        />
        <AppText variant="heading">{t('flights.maxStops')}</AppText>
        <View style={styles.chips}>
          {chip(maxStops === null, t('flights.anyStops'), () => setMaxStops(null))}
          {chip(maxStops === 0, t('flights.nonstop'), () => setMaxStops(0))}
          {chip(maxStops === 1, '≤ 1', () => setMaxStops(1))}
        </View>
        {airlines.length > 0 && (
          <>
            <AppText variant="heading">{t('flights.airlines')}</AppText>
            <View style={styles.chips}>
              {airlines.map((a) => chip(selected.includes(a.code), a.name, () => toggleAirline(a.code)))}
            </View>
          </>
        )}
        <View style={styles.actions}>
          <Button title={t('common.reset')} variant="ghost" onPress={resetFilters} style={styles.flex} />
          <Button
            title={t('common.done')}
            onPress={() => (ref as React.RefObject<BottomSheetModal | null>).current?.dismiss()}
            style={styles.flex}
          />
        </View>
      </BottomSheetScrollView>
    </BottomSheetModal>
  );
});

const styles = StyleSheet.create({
  content: { padding: 16, gap: 14, paddingBottom: 40 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderWidth: 1, paddingHorizontal: 14, paddingVertical: 8, minHeight: 40, justifyContent: 'center' },
  actions: { flexDirection: 'row', gap: 12, marginTop: 8 },
  flex: { flex: 1 },
});
