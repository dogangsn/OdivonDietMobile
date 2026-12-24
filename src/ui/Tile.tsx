import type { ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { radius, tiles } from '@/theme/tokens';
import { Icon, type IconName } from './Icon';
import { CountUp } from './motion';
import { ScalePressable } from './Pressable';
import { Text } from './Text';

export type TileColor = keyof typeof tiles;

/** Solid colour tile with a big number that counts up. */
export function Tile({ color, icon, label, value, onPress, style, children }: { color: TileColor; icon: IconName; label: string; value?: number; onPress?: () => void; style?: StyleProp<ViewStyle>; children?: ReactNode }) {
  const [bg, fg] = tiles[color];
  return (
    <ScalePressable onPress={onPress} scaleTo={0.96} accessibilityLabel={value === undefined ? label : `${label}: ${value}`} style={[{ flex: 1, minHeight: 116, borderRadius: radius.xl, backgroundColor: bg, padding: 16, justifyContent: 'space-between' }, style]}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <Text variant="bodyStrong" weight="bold" color={fg} numberOfLines={1} style={{ flex: 1 }}>
          {label}
        </Text>
        <Icon name={icon} size={22} color={fg} />
      </View>
      {children ?? (
        <CountUp value={value ?? 0} variant="metric" color={fg} />
      )}
    </ScalePressable>
  );
}
