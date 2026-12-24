import { View } from 'react-native';
import type { Tone } from '@/theme/tokens';
import { Card } from './Card';
import type { IconName } from './Icon';
import { IconTile } from './IconTile';
import { CountUp } from './motion';
import { Text } from './Text';

/** Web-style KPI card: overline label, big number, pastel icon tile, footnote. */
export function KpiCard({
  label,
  value,
  unit,
  icon,
  tone = 'primary',
  footnote,
  onPress,
  compact,
}: {
  label: string;
  value: string | number;
  unit?: string;
  icon: IconName;
  tone?: Tone;
  footnote?: string;
  onPress?: () => void;
  compact?: boolean;
}) {
  return (
    <Card onPress={onPress} style={{ flex: 1, gap: compact ? 10 : 14 }} accessibilityLabel={`${label}: ${value}`}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
        <Text variant="bodyStrong" style={{ flex: 1 }} numberOfLines={2}>
          {label}
        </Text>
        <IconTile name={icon} tone={tone} size={compact ? 36 : 44} />
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 4 }}>
        {typeof value === 'number' ? <CountUp value={value} variant="metric" /> : <Text variant="metric">{value}</Text>}
        {unit ? (
          <Text variant="caption" tone="subtle" weight="bold">
            {unit}
          </Text>
        ) : null}
      </View>
      {footnote ? (
        <View>
          <Text variant="caption" tone="muted" numberOfLines={1}>
            {footnote}
          </Text>
        </View>
      ) : null}
    </Card>
  );
}
