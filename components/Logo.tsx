import Svg, { Circle, Path } from 'react-native-svg';

/** Vector logo with react-native-svg: sharp at any size, no PNG per density. */
export function Logo({ size = 56, color = '#fff' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" accessibilityLabel="Voyago logo">
      <Circle cx={32} cy={32} r={30} fill="none" stroke={color} strokeWidth={3} />
      {/* paper plane */}
      <Path d="M14 33 L50 16 L40 50 L31 38 Z" fill={color} />
      <Path d="M31 38 L50 16 L26 35" fill="none" stroke={color} strokeWidth={2} opacity={0.6} />
    </Svg>
  );
}
