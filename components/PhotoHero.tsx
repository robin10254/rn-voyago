import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const photo = (id: string) => `https://images.unsplash.com/photo-${id}?w=1200&q=70&auto=format&fit=crop`;

/** One travel photo per screen (Unsplash, free to use). */
export const HERO_PHOTOS = {
  login: photo('1507525428034-b723cf961d3e'), // beach at sunset
  home: photo('1436491865332-7a61a109cc05'), // plane wing above clouds
  trips: photo('1488085061387-422e29b40080'), // plane window, sunset
  wallet: photo('1470770841072-f978cf4d019e'), // mountain lake
  profile: photo('1506905925346-21bda4d32df4'), // peaks above clouds
} as const;

type Props = {
  photo: keyof typeof HERO_PHOTOS;
  children?: ReactNode;
  /** Add the status-bar height on top (screens without a header). Default true. */
  safeTop?: boolean;
  /** Extra space above the content (added to the safe-area inset, never replaces it). */
  extraTop?: number;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
};

/**
 * Photo header used at the top of every main screen.
 *  - expo-image caches the photo on disk, so it also shows offline after the first load.
 *  - A dark gradient on top keeps white text readable on any photo (light and dark mode).
 *  - Navy background shows while the photo loads or if it can't be downloaded.
 */
export function PhotoHero({ photo: key, children, safeTop = true, extraTop = 0, style, contentStyle }: Props) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.hero, style]}>
      <Image
        source={{ uri: HERO_PHOTOS[key] }}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        transition={400}
        cachePolicy="memory-disk"
        accessible={false}
      />
      <LinearGradient
        colors={['rgba(6,12,24,0.55)', 'rgba(6,12,24,0.15)', 'rgba(6,12,24,0.7)']}
        locations={[0, 0.45, 1]}
        style={StyleSheet.absoluteFill}
      />
      <View style={[styles.content, contentStyle, { paddingTop: (safeTop ? insets.top : 0) + 20 + extraTop }]}>{children}</View>
    </View>
  );
}

/** White text styles for use on top of a PhotoHero. */
export const heroText = StyleSheet.create({
  title: { color: '#fff', textShadowColor: 'rgba(0,0,0,0.35)', textShadowRadius: 8, textShadowOffset: { width: 0, height: 1 } },
  soft: { color: 'rgba(255,255,255,0.88)' },
});

const styles = StyleSheet.create({
  hero: { overflow: 'hidden', backgroundColor: '#1B2B45', borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  content: { paddingHorizontal: 20, paddingBottom: 24, gap: 4 },
});
