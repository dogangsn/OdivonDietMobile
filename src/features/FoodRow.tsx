import { View } from 'react-native';
import type { FoodItem } from '@/domain/nutrition';
import { useAppTheme } from '@/theme/theme';
import { Icon, ScalePressable, Text } from '@/ui';

const g = (v: number) => v.toLocaleString('tr-TR', { maximumFractionDigits: 1 });

export function FoodRow({ food, warning, added, onPress }: { food: FoodItem; warning?: string; added?: number; onPress?: () => void }) {
  const { colors } = useAppTheme();
  return (
    <ScalePressable onPress={onPress} scaleTo={0.985} accessibilityLabel={`${food.name}, ${food.kcal} kalori${warning ? `, alerjen: ${warning}` : ''}`}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.border }}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text variant="bodyStrong">{food.name}</Text>
          <Text variant="caption" tone="muted">
            {food.unit} ({food.grams} g), P {g(food.proteinG)} K {g(food.carbG)} Y {g(food.fatG)}
          </Text>
          {warning ? (
            <Text variant="caption" color={colors.danger} weight="semibold">
              Danışanın alerjisi: {warning}
            </Text>
          ) : null}
        </View>
        <Text variant="bodyStrong" weight="bold">
          {food.kcal} <Text variant="caption" tone="muted">kcal</Text>
        </Text>
        {added !== undefined ? <Icon name="checkmark-circle" size={22} color={colors.positive} /> : null}
      </View>
    </ScalePressable>
  );
}
