import { LinearGradient } from 'expo-linear-gradient';
import { createContext, useContext, useEffect, useId } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Defs, Ellipse, RadialGradient, Stop } from 'react-native-svg';
import { useAppTheme } from '@/theme/theme';
import { palette } from '@/theme/tokens';

/** True for controls drawn on the aurora, which turn to glass there. */
export const OnHero = createContext(false);
export const useOnHero = () => useContext(OnHero);

const LIGHTS = [
  { color: '#A98BFF', size: 340, left: '-22%', top: -150, x: 60, y: 46, duration: 9000 },
  { color: '#FF7FC8', size: 260, left: '58%', top: 60, x: -70, y: -40, duration: 11000 },
  { color: '#43C6FF', size: 240, left: '6%', top: 150, x: 80, y: -34, duration: 13000 },
] as const;

function Light({ color, size, left, top, x, y, duration }: (typeof LIGHTS)[number]) {
  const id = `light${useId().replace(/\W/g, '')}`;
  const drift = useSharedValue(0);
  useEffect(() => {
    drift.set(withRepeat(withTiming(1, { duration, easing: Easing.inOut(Easing.sin) }), -1, true));
    return () => cancelAnimation(drift);
  }, [drift, duration]);
  const animated = useAnimatedStyle(() => ({ transform: [{ translateX: drift.get() * x }, { translateY: drift.get() * y }, { scale: 1 + drift.get() * 0.18 }] }));
  return (
    <Animated.View style={[{ position: 'absolute', left, top, width: size, height: size }, animated]}>
      <Svg width={size} height={size}>
        <Defs>
          <RadialGradient id={id} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={color} stopOpacity={0.6} />
            <Stop offset="0.5" stopColor={color} stopOpacity={0.22} />
            <Stop offset="1" stopColor={color} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Circle cx={size / 2} cy={size / 2} r={size / 2} fill={`url(#${id})`} />
      </Svg>
    </Animated.View>
  );
}

/** The logo's "O", turning slowly. */
export function TurningO({ size, color = palette.brand, opacity = 1, duration = 36000 }: { size: number; color?: string; opacity?: number; duration?: number }) {
  const turn = useSharedValue(0);
  useEffect(() => {
    turn.set(withRepeat(withTiming(1, { duration, easing: Easing.linear }), -1, false));
    return () => cancelAnimation(turn);
  }, [turn, duration]);
  const animated = useAnimatedStyle(() => ({ transform: [{ rotate: `${-54.8 + turn.get() * 360}deg` }] }));
  return (
    <Animated.View style={[{ width: size, height: size, opacity }, animated]}>
      <Svg width={size} height={size}>
        <Ellipse cx={size / 2} cy={size / 2} rx={size * 0.4} ry={size * 0.315} stroke={color} strokeWidth={size * 0.17} fill="none" />
      </Svg>
    </Animated.View>
  );
}

/** Living background for the top of a screen: drifting lights and the turning "O". Fills its parent. */
export function Aurora({ ring = 250 }: { ring?: number }) {
  const { colors } = useAppTheme();
  return (
    <View style={[StyleSheet.absoluteFill, { overflow: 'hidden', pointerEvents: 'none' }]}>
      <LinearGradient colors={colors.heroGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      {LIGHTS.map((l) => (
        <Light key={l.color} {...l} />
      ))}
      <View style={{ position: 'absolute', right: -ring * 0.34, top: -ring * 0.2 }}>
        <TurningO size={ring} opacity={0.24} />
      </View>
    </View>
  );
}
