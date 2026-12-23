import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/hooks/useTheme';

import { AppText } from './AppText';

type Props = {
  latitude: number;
  longitude: number;
  title: string;
  user?: { latitude: number; longitude: number } | null;
};

/** react-native-maps has no web support: show a simple placeholder instead. */
export function HotelMap({ latitude, longitude, title }: Props) {
  const { c, radius } = useTheme();
  return (
    <View style={[styles.box, { backgroundColor: c.primarySoft, borderRadius: radius.lg }]}>
      <Ionicons name="map" size={32} color={c.primary} />
      <AppText variant="label">{title}</AppText>
      <AppText variant="caption" tone="muted">
        {latitude.toFixed(4)}, {longitude.toFixed(4)}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { height: 200, alignItems: 'center', justifyContent: 'center', gap: 6 },
});
