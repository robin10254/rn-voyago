import { Ionicons } from '@expo/vector-icons';
import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { Modal, Platform, Pressable, StyleSheet, View } from 'react-native';

import { MIN_TOUCH } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { dayjs, toIsoDate } from '@/utils/date';

import { AppText } from './AppText';
import { Button } from './Button';

type Props = { label: string; value: string; onChange: (isoDate: string) => void; minimumDate?: Date };

/**
 * Native date picker. Android: a dialog. iOS: inline calendar in a bottom modal.
 * The web build uses DateField.web.tsx instead (Metro picks *.web.tsx on web).
 */
export function DateField({ label, value, onChange, minimumDate = new Date() }: Props) {
  const { c, radius } = useTheme();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(() => dayjs(value).toDate());

  const onPick = (e: DateTimePickerEvent, d?: Date) => {
    if (Platform.OS === 'android') {
      setOpen(false);
      if (e.type === 'set' && d) onChange(toIsoDate(d));
    } else if (d) {
      setDraft(d);
    }
  };

  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${dayjs(value).format('D MMMM YYYY')}`}
        style={[styles.box, { borderColor: c.border, borderRadius: radius.md, backgroundColor: c.card }]}
      >
        <Ionicons name="calendar-outline" size={18} color={c.textMuted} />
        <View>
          <AppText variant="caption" tone="muted">
            {label}
          </AppText>
          <AppText variant="label">{dayjs(value).format('ddd, D MMM YYYY')}</AppText>
        </View>
      </Pressable>

      {open && Platform.OS === 'android' && (
        <DateTimePicker mode="date" value={dayjs(value).toDate()} minimumDate={minimumDate} onChange={onPick} />
      )}

      {Platform.OS === 'ios' && (
        <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
          <Pressable style={[styles.backdrop, { backgroundColor: c.overlay }]} onPress={() => setOpen(false)} />
          <View style={[styles.sheet, { backgroundColor: c.card }]}>
            <DateTimePicker mode="date" display="inline" value={draft} minimumDate={minimumDate} onChange={onPick} />
            <Button
              title="Done"
              onPress={() => {
                onChange(toIsoDate(draft));
                setOpen(false);
              }}
            />
          </View>
        </Modal>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  box: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, padding: 10, minHeight: MIN_TOUCH + 8 },
  backdrop: { flex: 1 },
  sheet: { padding: 16, paddingBottom: 32, gap: 8 },
});
