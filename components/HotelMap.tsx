import { useTranslation } from 'react-i18next';
import { StyleSheet } from 'react-native';
import MapView, { Marker, PROVIDER_DEFAULT } from 'react-native-maps';

import { useTheme } from '@/hooks/useTheme';

type Props = {
  latitude: number;
  longitude: number;
  title: string;
  user?: { latitude: number; longitude: number } | null;
};

/** react-native-maps (Apple Maps on iOS, Google Maps on Android). Web: HotelMap.web.tsx */
export function HotelMap({ latitude, longitude, title, user }: Props) {
  const { radius, scheme } = useTheme();
  const { t } = useTranslation();
  return (
    <MapView
      provider={PROVIDER_DEFAULT}
      style={[styles.map, { borderRadius: radius.lg }]}
      initialRegion={{ latitude, longitude, latitudeDelta: 0.04, longitudeDelta: 0.04 }}
      showsUserLocation={!!user}
      userInterfaceStyle={scheme}
      accessibilityLabel={t('a11y.map', { name: title })}
    >
      <Marker coordinate={{ latitude, longitude }} title={title} />
    </MapView>
  );
}

const styles = StyleSheet.create({ map: { width: '100%', height: 200, overflow: 'hidden' } });
