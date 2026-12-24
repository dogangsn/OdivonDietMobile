import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { StyleSheet, View, type DimensionValue } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { useAppTheme } from '@/theme/theme';

/** Placeholder with a light sweeping across it. */
export function Skeleton({ height = 16, width = '100%', radius = 14 }: { height?: number; width?: DimensionValue; radius?: number }) {
  const { colors, isDark } = useAppTheme();
  const [size, setSize] = useState(0);
  const sweep = useSharedValue(-1);
  useEffect(() => {
    sweep.set(withRepeat(withTiming(1, { duration: 1200, easing: Easing.inOut(Easing.quad) }), -1, false));
    return () => cancelAnimation(sweep);
  }, [sweep]);
  const animated = useAnimatedStyle(() => ({ transform: [{ translateX: sweep.get() * size }] }));
  const shine = isDark ? 'rgba(255,255,255,0.07)' : 'rgba(255,255,255,0.75)';
  return (
    <View onLayout={(e) => setSize(e.nativeEvent.layout.width)} style={{ height, width, borderRadius: radius, backgroundColor: colors.cardMuted, overflow: 'hidden' }}>
      <Animated.View style={[StyleSheet.absoluteFill, animated]}>
        <LinearGradient colors={['rgba(255,255,255,0)', shine, 'rgba(255,255,255,0)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ flex: 1 }} />
      </Animated.View>
    </View>
  );
}
