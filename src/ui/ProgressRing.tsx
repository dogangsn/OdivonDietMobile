import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedProps, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import Svg, { Ellipse } from 'react-native-svg';
import { useAppTheme } from '@/theme/theme';
import { palette } from '@/theme/tokens';
import { EASE_OUT, useCountUp } from './motion';
import { Text } from './Text';

const AnimatedEllipse = Animated.createAnimatedComponent(Ellipse);

/** The slanted "O" of the logo as a progress ring. It draws itself while the number counts up. */
export function ProgressRing({ value, size = 64, stroke = size * 0.14, label, onNavy }: { value: number | null; size?: number; stroke?: number; label?: string; onNavy?: boolean }) {
  const { colors } = useAppTheme();
  const rx = (size - stroke) / 2;
  const ry = rx * 0.82;
  // Ramanujan's approximation: SVG has no closed form for the length of an ellipse.
  const h = ((rx - ry) / (rx + ry)) ** 2;
  const length = Math.PI * (rx + ry) * (1 + (3 * h) / (10 + Math.sqrt(4 - 3 * h)));
  const pct = value === null ? 0 : Math.max(0, Math.min(100, value));
  const drawn = useSharedValue(0);
  useEffect(() => {
    drawn.set(withDelay(150, withTiming(pct, { duration: 1200, easing: EASE_OUT })));
  }, [drawn, pct]);
  // A round cap shows a dot even at zero length, so the stroke is hidden until there is progress.
  const animated = useAnimatedProps(() => ({ strokeDashoffset: length * (1 - drawn.get() / 100), strokeOpacity: drawn.get() > 0.5 ? 1 : 0 }));
  const shown = useCountUp(pct, 1200);
  const common = { cx: size / 2, cy: size / 2, rx, ry, strokeWidth: stroke, fill: 'none' };
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }} accessible accessibilityLabel={value === null ? 'Veri yok' : `Yüzde ${pct}`}>
      <Svg width={size} height={size} style={{ position: 'absolute', transform: [{ rotate: '-54.8deg' }] }}>
        <Ellipse {...common} stroke={onNavy ? 'rgba(255,255,255,0.18)' : colors.cardMuted} />
        <AnimatedEllipse {...common} stroke={onNavy ? palette.lime : colors.primary} strokeLinecap="round" strokeDasharray={`${length} ${length}`} animatedProps={animated} />
      </Svg>
      <Text variant="title" weight="displayHeavy" color={onNavy ? '#FFFFFF' : undefined} style={{ fontSize: size * 0.23, lineHeight: size * 0.3, letterSpacing: -0.5 }}>
        {label ?? (value === null ? '–' : `%${Math.round(shown)}`)}
      </Text>
    </View>
  );
}
