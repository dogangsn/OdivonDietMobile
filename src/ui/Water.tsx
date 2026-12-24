import { useEffect, useState, type ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withRepeat, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

const CREST = 12;

function Wave({ width, height, color, duration, reverse }: { width: number; height: number; color: string; duration: number; reverse?: boolean }) {
  const shift = useSharedValue(0);
  useEffect(() => {
    shift.set(withRepeat(withTiming(1, { duration, easing: Easing.linear }), -1, false));
    return () => cancelAnimation(shift);
  }, [shift, duration]);
  // Two identical periods side by side, moved by exactly one, so the loop has no seam.
  const animated = useAnimatedStyle(() => ({ transform: [{ translateX: -width * (reverse ? 1 - shift.get() : shift.get()) }] }));
  const q = width / 4;
  const period = `q ${q / 2} ${-CREST} ${q} 0 t ${q} 0 t ${q} 0 t ${q} 0`;
  return (
    <Animated.View style={[{ position: 'absolute', left: 0, top: 0 }, animated]}>
      <Svg width={width * 2} height={height + CREST}>
        <Path d={`M 0 ${CREST} ${period} ${period} V ${height + CREST} H 0 Z`} fill={color} />
      </Svg>
    </Animated.View>
  );
}

/** A tank that fills with moving water. `level` runs from 0 to 1. */
export function Water({ level, height, color = '#4CC3FF', back = '#9ADCFF', background, style, children }: { level: number; height: number; color?: string; back?: string; background: string; style?: StyleProp<ViewStyle>; children?: ReactNode }) {
  const [width, setWidth] = useState(0);
  const fill = useSharedValue(0);
  useEffect(() => {
    fill.set(withSpring(Math.max(0, Math.min(1, level)), { damping: 13, stiffness: 60 }));
  }, [fill, level]);
  const animated = useAnimatedStyle(() => ({ transform: [{ translateY: height - fill.get() * (height - CREST) - CREST * 0.5 }] }));
  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={[{ height, borderRadius: 28, overflow: 'hidden', backgroundColor: background }, style]}>
      {width > 0 ? (
        <Animated.View style={[{ position: 'absolute', left: 0, right: 0, top: 0, height: height * 1.3 }, animated]}>
          <Wave width={width} height={height * 1.3} color={back} duration={5200} reverse />
          <Wave width={width} height={height * 1.3} color={color} duration={3600} />
        </Animated.View>
      ) : null}
      {children}
    </View>
  );
}
