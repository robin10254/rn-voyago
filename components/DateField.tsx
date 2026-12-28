import { Ionicons } from '@expo/vector-icons';
import type { Dayjs } from 'dayjs';
import * as Haptics from 'expo-haptics';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal, Platform, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, SlideInDown, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MIN_TOUCH, shadow } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { dayjs, toIsoDate } from '@/utils/date';

import { AppText } from './AppText';
import { Button } from './Button';
import { IconButton } from './IconButton';

type Props = {
  label: string;
  /** "YYYY-MM-DD" */
  value: string;
  onChange: (isoDate: string) => void;
  minimumDate?: Date;
  /** Default: one year from today (airlines rarely sell further ahead). */
  maximumDate?: Date;
};

/** 6 rows x 7 days. Always 42 cells, so the sheet height never jumps between months. */
function monthCells(month: Dayjs): (Dayjs | null)[] {
  const first = month.startOf('month');
  const cells: (Dayjs | null)[] = Array.from({ length: first.day() }, () => null);
  for (let i = 0; i < month.daysInMonth(); i++) cells.push(first.add(i, 'day'));
  while (cells.length < 42) cells.push(null);
  return cells;
}

/** Next Friday (the weekend in Bangladesh), or today if today is Friday. */
function upcomingFriday(from: Dayjs): Dayjs {
  return from.add((5 - from.day() + 7) % 7, 'day');
}

/**
 * Custom calendar, same design on iOS, Android and web (the browser's
 * <input type="date"> popup can't be styled).
 *  - Narrow screens: bottom sheet. Wide screens (>= 600px): centered card.
 *  - Quick picks (Today, Tomorrow, Friday, Next week) for the common cases.
 *  - Draft selection: nothing changes until "Done"; Cancel / backdrop / Esc discard it.
 */
export function DateField({ label, value, onChange, minimumDate = new Date(), maximumDate }: Props) {
  const { c, radius } = useTheme();
  const { t } = useTranslation();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const wide = width >= 600;

  const min = dayjs(minimumDate).startOf('day');
  const max = dayjs(maximumDate ?? dayjs().add(1, 'year')).startOf('day');
  const isDisabled = (d: Dayjs) => d.isBefore(min, 'day') || d.isAfter(max, 'day');

  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(() => dayjs(value));
  const [month, setMonth] = useState(() => dayjs(value).startOf('month'));
  const cells = useMemo(() => monthCells(month), [month]);
  const today = dayjs();

  const show = () => {
    // Every time it opens, start from the saved value (a cancelled draft is forgotten)
    setDraft(dayjs(value));
    setMonth(dayjs(value).startOf('month'));
    setOpen(true);
  };
  const close = () => setOpen(false);
  const done = () => {
    onChange(toIsoDate(draft.toDate()));
    close();
  };
  const pick = (d: Dayjs) => {
    if (Platform.OS !== 'web') void Haptics.selectionAsync();
    setDraft(d);
    if (!d.isSame(month, 'month')) setMonth(d.startOf('month'));
  };

  const quickPicks = [
    { key: 'today', label: t('datePicker.today'), date: today },
    { key: 'tomorrow', label: t('datePicker.tomorrow'), date: today.add(1, 'day') },
    { key: 'friday', label: t('datePicker.weekend'), date: upcomingFriday(today) },
    { key: 'nextWeek', label: t('datePicker.nextWeek'), date: today.add(7, 'day') },
  ].filter((q) => !isDisabled(q.date));

  const canPrev = month.isAfter(min, 'month');
  const canNext = month.isBefore(max, 'month');

  return (
    <>
      {/* Trigger: looks like a TextField, highlights while the calendar is open */}
      <Pressable
        onPress={show}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${dayjs(value).format('D MMMM YYYY')}`}
        testID="date-field"
        style={[
          styles.box,
          { borderColor: open ? c.primary : c.border, borderRadius: radius.md, backgroundColor: c.card },
        ]}
      >
        <View style={[styles.iconWrap, { backgroundColor: c.primarySoft, borderRadius: radius.sm }]}>
          <Ionicons name="calendar-outline" size={18} color={c.primary} />
        </View>
        <View style={styles.flex}>
          <AppText variant="caption" tone="muted">
            {label}
          </AppText>
          <AppText variant="label">{dayjs(value).format('ddd, D MMM YYYY')}</AppText>
        </View>
        <Ionicons name="chevron-down" size={18} color={c.textMuted} />
      </Pressable>

      <Modal visible={open} transparent animationType="none" onRequestClose={close} statusBarTranslucent>
        <View style={[styles.root, { justifyContent: wide ? 'center' : 'flex-end' }]}>
          <Animated.View entering={FadeIn.duration(150)} style={[StyleSheet.absoluteFill, { backgroundColor: c.overlay }]}>
            <Pressable style={styles.flex} onPress={close} accessibilityLabel={t('common.close')} />
          </Animated.View>

          <Animated.View
            entering={wide ? ZoomIn.duration(180) : SlideInDown.springify().damping(20).stiffness(180)}
            accessibilityViewIsModal
            style={[
              styles.sheet,
              shadow(3),
              {
                backgroundColor: c.card,
                paddingBottom: (wide ? 20 : Math.max(insets.bottom, 16)) + 4,
                borderRadius: wide ? 24 : 0,
                borderTopLeftRadius: 24,
                borderTopRightRadius: 24,
              },
            ]}
          >
            {!wide && <View style={[styles.grabber, { backgroundColor: c.border }]} />}
            <ScrollView
              style={{ maxHeight: height - insets.top - 140 }}
              contentContainerStyle={styles.body}
              showsVerticalScrollIndicator={false}
              bounces={false}
            >
              {/* Header: what is selected right now */}
              <View>
                <AppText variant="caption" tone="muted">
                  {t('datePicker.title')}
                </AppText>
                <AppText variant="title" accessibilityLiveRegion="polite">
                  {draft.format('ddd, D MMM YYYY')}
                </AppText>
              </View>

              {/* Quick picks */}
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
                {quickPicks.map((q) => {
                  const active = q.date.isSame(draft, 'day');
                  return (
                    <Pressable
                      key={q.key}
                      onPress={() => pick(q.date)}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      style={({ pressed }) => [
                        styles.chip,
                        {
                          borderRadius: radius.pill,
                          borderColor: active ? c.primary : c.border,
                          backgroundColor: active ? c.primarySoft : 'transparent',
                          opacity: pressed ? 0.7 : 1,
                        },
                      ]}
                    >
                      <AppText variant="caption" style={{ color: active ? c.primary : c.text }}>
                        {q.label}
                      </AppText>
                    </Pressable>
                  );
                })}
              </ScrollView>

              {/* Month navigation */}
              <View style={styles.monthRow}>
                <IconButton
                  icon="chevron-back"
                  accessibilityLabel={t('datePicker.prevMonth')}
                  onPress={() => setMonth(month.subtract(1, 'month'))}
                  disabled={!canPrev}
                  color={canPrev ? c.text : c.border}
                />
                <AppText variant="heading" accessibilityRole="header">
                  {month.format('MMMM YYYY')}
                </AppText>
                <IconButton
                  icon="chevron-forward"
                  accessibilityLabel={t('datePicker.nextMonth')}
                  onPress={() => setMonth(month.add(1, 'month'))}
                  disabled={!canNext}
                  color={canNext ? c.text : c.border}
                />
              </View>

              {/* Weekday names */}
              <View style={styles.row}>
                {Array.from({ length: 7 }, (_, i) => (
                  <View key={i} style={styles.weekday}>
                    <AppText variant="caption" tone="muted" center>
                      {dayjs().day(i).format('dd')}
                    </AppText>
                  </View>
                ))}
              </View>

              {/* Days */}
              <View style={styles.row}>
                {cells.map((d, i) => {
                  if (!d) return <View key={i} style={styles.cell} />;
                  const selected = d.isSame(draft, 'day');
                  const isToday = d.isSame(today, 'day');
                  const disabled = isDisabled(d);
                  return (
                    <View key={i} style={styles.cell}>
                      <Pressable
                        onPress={() => pick(d)}
                        disabled={disabled}
                        accessibilityRole="button"
                        accessibilityLabel={d.format('dddd, D MMMM YYYY')}
                        accessibilityState={{ selected, disabled }}
                        style={(state) => {
                          const hovered = (state as { hovered?: boolean }).hovered;
                          return [
                            styles.day,
                            { borderRadius: radius.pill },
                            (state.pressed || hovered) && !selected && { backgroundColor: c.primarySoft },
                            isToday && !selected && { borderWidth: 1.5, borderColor: c.primary },
                            selected && { backgroundColor: c.primary },
                          ];
                        }}
                      >
                        <AppText
                          variant={selected || isToday ? 'label' : 'body'}
                          style={{
                            color: selected ? c.onPrimary : isToday ? c.primary : c.text,
                            opacity: disabled ? 0.3 : 1,
                          }}
                        >
                          {d.date()}
                        </AppText>
                      </Pressable>
                    </View>
                  );
                })}
              </View>
            </ScrollView>

            <View style={styles.footer}>
              <Button title={t('common.cancel')} variant="ghost" onPress={close} style={styles.flex} />
              <Button title={t('common.done')} onPress={done} style={styles.flex} testID="date-done" />
            </View>
          </Animated.View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  box: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, padding: 10, minHeight: MIN_TOUCH + 8 },
  iconWrap: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  root: { flex: 1, alignItems: 'center' },
  sheet: { width: '100%', maxWidth: 420, maxHeight: '100%', paddingHorizontal: 16, paddingTop: 10, gap: 12 },
  body: { gap: 10 },
  grabber: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, marginBottom: 2 },
  chips: { flexDirection: 'row', gap: 8 },
  chip: { borderWidth: 1, paddingHorizontal: 14, paddingVertical: 7 },
  monthRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  row: { flexDirection: 'row', flexWrap: 'wrap' },
  weekday: { width: `${100 / 7}%`, paddingVertical: 2 },
  // Square on phones, capped so the grid stays compact on short screens
  cell: { width: `${100 / 7}%`, height: 42, padding: 2 },
  day: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  footer: { flexDirection: 'row', gap: 12 },
});
