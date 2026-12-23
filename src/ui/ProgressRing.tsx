import { View } from 'react-native';
import Svg, { Ellipse } from 'react-native-svg';
import { useAppTheme } from '@/theme/theme';
import { palette } from '@/theme/tokens';
import { Text } from './Text';

/** The slanted "O" of the logo, drawn as a progress ring that fills clockwise from its upper tip. */
export function ProgressRing({ value, size = 64, stroke = size * 0.13, label, onNavy }: { value: number | null; size?: number; stroke?: number; label?: string; onNavy?: boolean }) {
  const { colors, isDark } = useAppTheme();
  const rx = (size - stroke) / 2;
  const ry = rx * 0.8;
  // Ramanujan's approximation: SVG has no closed form for the length of an ellipse.
  const h = ((rx - ry) / (rx + ry)) ** 2;
  const length = Math.PI * (rx + ry) * (1 + (3 * h) / (10 + Math.sqrt(4 - 3 * h)));
  const pct = value === null ? 0 : Math.max(0, Math.min(100, value));
  const bright = onNavy || isDark;
  const common = { cx: size / 2, cy: size / 2, rx, ry, strokeWidth: stroke, fill: 'none' };
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }} accessible accessibilityLabel={value === null ? 'Veri yok' : `Yüzde ${pct}`}>
      <Svg width={size} height={size} style={{ position: 'absolute', transform: [{ rotate: '-54.8deg' }] }}>
        <Ellipse {...common} stroke={onNavy ? 'rgba(255,255,255,0.14)' : colors.cardMuted} />
        {pct > 0 ? <Ellipse {...common} stroke={bright ? palette.brand : colors.primary} strokeDasharray={`${(length * pct) / 100} ${length}`} /> : null}
      </Svg>
      <Text variant="caption" weight="extrabold" color={onNavy ? '#FFFFFF' : undefined} style={{ fontSize: size * 0.21, lineHeight: size * 0.28 }}>
        {label ?? (value === null ? '—' : `%${pct}`)}
      </Text>
    </View>
  );
}
