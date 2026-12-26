import { ScrollView, View } from 'react-native';
import { useAppTheme } from '@/theme/theme';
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
  return (
    <View style={{ flexDirection: 'row', backgroundColor: colors.cardMuted, borderRadius: 12, padding: 4, gap: 4 }}>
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
              paddingVertical: 9,
              borderRadius: 9,
              alignItems: 'center',
              backgroundColor: active ? colors.card : 'transparent',
              shadowColor: '#000',
              shadowOpacity: active ? 0.06 : 0,
              shadowRadius: 6,
              shadowOffset: { width: 0, height: 2 },
              elevation: active ? 1 : 0,
            }}
          >
            <Text variant="caption" weight="bold" color={active ? colors.text : colors.textMuted}>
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
              paddingHorizontal: 14,
              paddingVertical: 8,
              borderRadius: 10,
              backgroundColor: active ? colors.primarySoft : colors.card,
              borderWidth: 1,
              borderColor: active ? colors.primary : colors.border,
            }}
          >
            <Text variant="caption" weight="bold" color={active ? colors.primaryText : colors.textMuted}>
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
