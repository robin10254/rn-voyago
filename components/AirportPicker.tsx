import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, FlatList, Keyboard, Modal, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { config } from '@/constants/config';
import { useAirportSearch } from '@/features/flights/api';
import type { Airport } from '@/features/flights/types';
import { useDebounce } from '@/hooks/useDebounce';
import { useTheme } from '@/hooks/useTheme';

import { AppText } from './AppText';
import { IconButton } from './IconButton';
import { TextField } from './TextField';

type Props = { visible: boolean; onClose: () => void; onSelect: (a: Airport) => void };

/**
 * Search box with debounce: the API is called only after the user stops
 * typing for 300 ms, not on every key press.
 */
export function AirportPicker({ visible, onClose, onSelect }: Props) {
  const { c, space } = useTheme();
  const { t } = useTranslation();
  const [text, setText] = useState('');
  const q = useDebounce(text.trim(), config.searchDebounceMs);
  const { data = [], isFetching } = useAirportSearch(q);

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose} presentationStyle="pageSheet">
      <SafeAreaView style={[styles.flex, { backgroundColor: c.bg }]}>
        <View style={[styles.header, { paddingHorizontal: space.md }]}>
          <AppText variant="heading" style={styles.flex}>
            {t('home.pickAirport')}
          </AppText>
          <IconButton icon="close" accessibilityLabel={t('common.close')} onPress={onClose} />
        </View>
        <View style={{ paddingHorizontal: space.md }}>
          <TextField
            label={t('home.searchAirport')}
            value={text}
            onChangeText={setText}
            autoFocus
            autoCorrect={false}
            autoCapitalize="characters"
            returnKeyType="search"
            icon="search"
          />
        </View>
        {isFetching && <ActivityIndicator style={styles.loader} color={c.primary} />}
        <FlatList
          data={data}
          keyExtractor={(a) => a.code}
          keyboardShouldPersistTaps="handled"
          onScrollBeginDrag={Keyboard.dismiss}
          ItemSeparatorComponent={() => <View style={[styles.sep, { backgroundColor: c.border }]} />}
          renderItem={({ item }) => (
            <Pressable
              onPress={() => {
                onSelect(item);
                setText('');
                onClose();
              }}
              accessibilityRole="button"
              style={({ pressed }) => [styles.row, pressed && { backgroundColor: c.primarySoft }]}
            >
              <AppText variant="heading" tone="primary" style={styles.code}>
                {item.code}
              </AppText>
              <View style={styles.flex}>
                <AppText variant="label">{item.city}</AppText>
                <AppText variant="caption" tone="muted" numberOfLines={1}>
                  {item.name}, {item.country}
                </AppText>
              </View>
            </Pressable>
          )}
        />
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8 },
  loader: { marginTop: 12 },
  sep: { height: StyleSheet.hairlineWidth, marginLeft: 76 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 12, minHeight: 56 },
  code: { width: 48 },
});
