import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, interpolate, useAnimatedStyle, useSharedValue, withDelay, withSequence, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg, { Ellipse } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';
import { palette } from '@/theme/tokens';
import { Text } from '@/ui/Text';
import { useWelcome } from './welcome';

/** Same colour and mark size as the native splash screen (app.json), so the hand-over is invisible. */
const BACK = '#1B1040';
const SIZE = 160;
const TILT = -54.8;
/** Radii of the hole in the "O". */
const HOLE_X = SIZE * 0.315;
const HOLE_Y = SIZE * 0.23;
/** Wide enough to cover any phone around the hole. */
const FRAME = 1500;
const WORD = 'OdivonDiet';

/**
 * Plays once per start, on top of the app. The "O" of the splash screen turns, then flies towards
 * the viewer so the app appears through its hole. The name is written only when `full`.
 */
export function Opening({ full }: { full: boolean }) {
  const { width, height } = useWindowDimensions();
  const reveal = useWelcome((s) => s.reveal);
  const [done, setDone] = useState(false);
  const turn = useSharedValue(0);
  const squash = useSharedValue(1);
  const lift = useSharedValue(0);
  const word = useSharedValue(0);
  const zoom = useSharedValue(0);

  // The hole has to outgrow the far corner, seen from where the mark sits.
  const reach = (Math.hypot(width, height) / 2 + 60) / HOLE_Y;

  useEffect(() => {
    const hold = full ? 1750 : 620;
    turn.set(withTiming(1, { duration: full ? 1300 : 800, easing: Easing.bezier(0.6, 0, 0.15, 1) }));
    squash.set(withSequence(withTiming(0.8, { duration: 220, easing: Easing.out(Easing.quad) }), withSpring(1, { damping: 10, stiffness: 150, mass: 1 })));
    if (full) {
      lift.set(withDelay(560, withSpring(1, { damping: 16, stiffness: 120, mass: 1 })));
      word.set(withDelay(640, withTiming(1, { duration: 900, easing: Easing.linear })));
    }
    zoom.set(
      withDelay(
        hold,
        withTiming(1, { duration: 760, easing: Easing.bezier(0.6, 0, 0.4, 1) }, () => {
          scheduleOnRN(setDone, true);
        }),
      ),
    );
    // The screen below starts its own entrance while the hole opens.
    const timer = setTimeout(reveal, hold + 330);
    return () => clearTimeout(timer);
    // Plays once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const mark = useAnimatedStyle(() => ({
    transform: [
      { translateY: -46 * lift.get() * (1 - zoom.get()) },
      // Exponential growth reads as a steady flight.
      { scale: squash.get() * reach ** zoom.get() },
      { rotate: `${TILT + turn.get() * 360 + zoom.get() * 70}deg` },
    ],
  }));
  const plug = useAnimatedStyle(() => ({ opacity: interpolate(zoom.get(), [0, 0.12], [1, 0], 'clamp') }));
  // The drawn "O" gives way to one made of borders, which stays sharp at any scale.
  const drawn = useAnimatedStyle(() => ({ opacity: interpolate(zoom.get(), [0.04, 0.14], [1, 0], 'clamp') }));
  const flying = useAnimatedStyle(() => ({ opacity: zoom.get() > 0 ? 1 : 0 }));

  if (done) return null;
  return (
    <View
      onLayout={() => SplashScreen.hideAsync().catch(() => undefined)}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }]}
    >
      <StatusBar style="light" />
      <Animated.View style={[{ width: SIZE, height: SIZE, alignItems: 'center', justifyContent: 'center' }, mark]}>
        <Hoop hole={HOLE_X} ratio={HOLE_Y / HOLE_X} border={FRAME} color={BACK} />
        <Animated.View style={[{ position: 'absolute', width: HOLE_X * 2 + 4, height: HOLE_Y * 2 + 4, backgroundColor: BACK, borderRadius: HOLE_X }, plug]} />
        <Animated.View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }, flying]}>
          <Hoop hole={HOLE_X - 2} ratio={HOLE_Y / HOLE_X} border={SIZE * 0.17} color={palette.brand} />
        </Animated.View>
        <Animated.View style={[StyleSheet.absoluteFill, drawn]}>
          <Svg width={SIZE} height={SIZE}>
            <Ellipse cx={SIZE / 2} cy={SIZE / 2} rx={SIZE * 0.4} ry={SIZE * 0.315} stroke={palette.brand} strokeWidth={SIZE * 0.17} fill="none" />
          </Svg>
        </Animated.View>
      </Animated.View>
      {full ? (
        <View style={{ position: 'absolute', top: height / 2 + 62, flexDirection: 'row' }}>
          {WORD.split('').map((letter, i) => (
            <Letter key={i} letter={letter} index={i} word={word} zoom={zoom} />
          ))}
        </View>
      ) : null}
    </View>
  );
}

/** Elliptical ring made of a border. */
function Hoop({ hole, ratio, border, color }: { hole: number; ratio: number; border: number; color: string }) {
  const size = (hole + border) * 2;
  return <View style={{ position: 'absolute', width: size, height: size, borderRadius: size / 2, borderWidth: border, borderColor: color, transform: [{ scaleY: ratio }] }} />;
}

function Letter({ letter, index, word, zoom }: { letter: string; index: number; word: SharedValue<number>; zoom: SharedValue<number> }) {
  const animated = useAnimatedStyle(() => {
    const from = (index / WORD.length) * 0.55;
    const t = 1 - (1 - Math.max(0, Math.min(1, (word.get() - from) / 0.45))) ** 4;
    const away = Math.min(1, zoom.get() * 3.4);
    return { opacity: t * (1 - away), transform: [{ translateY: (1 - t) * 44 + away * 60 }, { rotate: `${(1 - t) * 14}deg` }] };
  });
  return (
    <Animated.View style={animated}>
      <Text variant="display" color={index < 6 ? '#FFFFFF' : palette.lime} maxFontSizeMultiplier={1} style={{ fontSize: 46, lineHeight: 56, letterSpacing: -1 }}>
        {letter}
      </Text>
    </Animated.View>
  );
}
