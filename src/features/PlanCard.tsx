import { View } from 'react-native';
import type { Meal, Plan } from '@/api/types';
import { dayMonth } from '@/lib/format';
import { useAppTheme } from '@/theme/theme';
import { Card, MacroBar, Text } from '@/ui';

/** "2 × 1 adet yumurta" style line for one plan item. */
export const itemAmount = (item: { portions: number; unit: string }) => (item.portions === 1 ? item.unit : `${item.portions.toLocaleString('tr-TR')} × ${item.unit}`);

export function MealRow({ meal, divider }: { meal: Meal; divider?: boolean }) {
  const { colors } = useAppTheme();
  return (
    <View style={{ flexDirection: 'row', gap: 12, paddingVertical: 10, borderBottomWidth: divider ? 1 : 0, borderBottomColor: colors.border }}>
      <Text variant="caption" tone="muted" weight="semibold" style={{ width: 42, lineHeight: 21 }}>
        {meal.time}
      </Text>
      <View style={{ flex: 1, gap: 2 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
          <Text variant="bodyStrong" style={{ flex: 1 }}>
            {meal.name}
          </Text>
          <Text variant="caption" tone="muted" style={{ lineHeight: 21 }}>
            {meal.kcal} kcal
          </Text>
        </View>
        {meal.items?.length ? (
          <Text variant="caption" tone="muted">
            {meal.items.map((i) => i.name).join(', ')}
          </Text>
        ) : null}
        {meal.note ? (
          <Text variant="caption" tone="muted">
            {meal.note}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

export function PlanCard({ plan }: { plan: Plan }) {
  return (
    <Card style={{ gap: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text variant="heading">{plan.title}</Text>
          <Text variant="caption" tone="muted">
            {dayMonth(plan.startDate)} – {dayMonth(plan.endDate)}
          </Text>
        </View>
        <Text variant="title" weight="extrabold">
          {plan.kcal.toLocaleString('tr-TR')} <Text variant="caption" tone="muted">kcal</Text>
        </Text>
      </View>
      <MacroBar protein={plan.proteinPct} carb={plan.carbPct} fat={plan.fatPct} />
      <View>
        {plan.meals.map((m, i) => (
          <MealRow key={`${m.time}-${i}`} meal={m} divider={i < plan.meals.length - 1} />
        ))}
      </View>
    </Card>
  );
}
