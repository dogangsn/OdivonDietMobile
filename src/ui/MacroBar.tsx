import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { useAppTheme } from '@/theme/theme';
import { EASE_OUT } from './motion';
import { Text } from './Text';

const MACROS = [
  { key: 'protein', label: 'Protein', color: '#7C5CFF' },
  { key: 'carb', label: 'Karbonhidrat', color: '#4CC3FF' },
  { key: 'fat', label: 'Yağ', color: '#FF9566' },
] as const;

function Fill({ color, delay }: { color: string; delay: number }) {
  const width = useSharedValue(0);
  useEffect(() => {
    width.set(withDelay(delay, withTiming(100, { duration: 700, easing: EASE_OUT })));
  }, [width, delay]);
  const animated = useAnimatedStyle(() => ({ width: `${width.get()}%` }));
  return <Animated.View style={[{ height: '100%', borderRadius: 7, backgroundColor: color }, animated]} />;
}

export function MacroBar({ protein, carb, fat }: { protein: number; carb: number; fat: number }) {
  const { colors } = useAppTheme();
  const values = { protein, carb, fat };
  return (
    <View style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', height: 14, gap: 4 }}>
        {MACROS.map((m, i) => (
          <View key={m.key} style={{ flex: values[m.key] || 0.0001, borderRadius: 7, overflow: 'hidden', backgroundColor: colors.cardMuted }}>
            <Fill color={m.color} delay={150 + i * 160} />
          </View>
        ))}
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        {MACROS.map((m) => (
          <View key={m.key} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: m.color }} />
            <Text variant="caption" tone="muted">
              {m.label} <Text variant="caption" weight="bold">%{values[m.key]}</Text>
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}
