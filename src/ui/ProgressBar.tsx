import { LinearGradient } from 'expo-linear-gradient';
import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { useAppTheme } from '@/theme/theme';
import { EASE_OUT } from './motion';

export function ProgressBar({ value, height = 10, tone = 'primary' }: { value: number; height?: number; tone?: 'positive' | 'primary' }) {
  const { colors } = useAppTheme();
  const pct = Math.max(0, Math.min(100, value));
  const width = useSharedValue(0);
  useEffect(() => {
    width.set(withDelay(180, withTiming(pct, { duration: 900, easing: EASE_OUT })));
  }, [width, pct]);
  const animated = useAnimatedStyle(() => ({ width: `${width.get()}%` }));
  return (
    <View style={{ height, borderRadius: height, backgroundColor: colors.cardMuted, overflow: 'hidden' }}>
      <Animated.View style={[{ height, borderRadius: height, overflow: 'hidden' }, animated]}>
        <LinearGradient colors={tone === 'positive' ? ['#5BE3A8', '#12B981'] : colors.gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ flex: 1 }} />
      </Animated.View>
    </View>
  );
}
