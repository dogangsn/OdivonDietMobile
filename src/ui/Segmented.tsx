import { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useAppTheme } from '@/theme/theme';
import { SPRING } from './motion';
import { ScalePressable } from './Pressable';
import { Text } from './Text';

export function Segmented<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: readonly { value: T; label: string; count?: number }[];
  onChange: (value: T) => void;
}) {
  const { colors } = useAppTheme();
  const [width, setWidth] = useState(0);
  const index = Math.max(0, options.findIndex((o) => o.value === value));
  const at = useSharedValue(index);
  useEffect(() => {
    at.set(withSpring(index, SPRING));
  }, [at, index]);
  const step = (width - 8) / options.length;
  const thumb = useAnimatedStyle(() => ({ transform: [{ translateX: at.get() * step }] }));
  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ flexDirection: 'row', backgroundColor: colors.cardMuted, borderRadius: 999, padding: 4 }}>
      {width > 0 ? <Animated.View style={[{ position: 'absolute', left: 4, top: 4, bottom: 4, width: step, borderRadius: 999, backgroundColor: colors.primary }, thumb]} /> : null}
      {options.map((option) => {
        const active = option.value === value;
        return (
          <ScalePressable
            key={option.value}
            onPress={() => onChange(option.value)}
            accessibilityState={{ selected: active }}
            accessibilityLabel={option.label}
            style={{
              flex: 1,
              paddingVertical: 12,
              alignItems: 'center',
            }}
          >
            <Text variant="caption" weight="bold" color={active ? '#FFFFFF' : colors.textMuted}>
              {option.label}
              {option.count ? ` · ${option.count}` : ''}
            </Text>
          </ScalePressable>
        );
      })}
    </View>
  );
}

export function Chips<T extends string>({
  value,
  options,
  onChange,
  scroll,
}: {
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (value: T) => void;
  /** One scrolling row for long lists, bleeding to the screen edges. */
  scroll?: boolean;
}) {
  const { colors } = useAppTheme();
  const chips = (
    <View style={{ flexDirection: 'row', flexWrap: scroll ? 'nowrap' : 'wrap', gap: 8 }}>
      {options.map((option) => {
        const active = option.value === value;
        return (
          <ScalePressable
            key={option.value}
            onPress={() => onChange(option.value)}
            accessibilityState={{ selected: active }}
            accessibilityLabel={option.label}
            style={{
              paddingHorizontal: 17,
              paddingVertical: 11,
              borderRadius: 999,
              backgroundColor: active ? colors.primary : colors.cardMuted,
            }}
          >
            <Text variant="caption" weight="bold" color={active ? '#FFFFFF' : colors.textMuted}>
              {option.label}
            </Text>
          </ScalePressable>
        );
      })}
    </View>
  );
  if (!scroll) return chips;
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20, flexGrow: 0 }} contentContainerStyle={{ paddingHorizontal: 20 }} keyboardShouldPersistTaps="handled">
      {chips}
    </ScrollView>
  );
}
