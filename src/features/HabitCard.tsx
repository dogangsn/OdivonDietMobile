import { router } from 'expo-router';
import { View } from 'react-native';
import type { MemberMe } from '@/api/member';
import { useDailyHabits, type Mood } from '@/features/localDocs';
import { useAppTheme } from '@/theme/theme';
import { Card, Chips, Icon, IconButton, ProgressBar, ProgressRing, ScalePressable, Text } from '@/ui';

const GLASS_ML = 250;
const MOODS: { value: Mood; label: string }[] = [
  { value: 'great', label: 'Enerjik' },
  { value: 'good', label: 'Dengeli' },
  { value: 'tired', label: 'Yorgun' },
];

/** Today's water, meals and mood. Stays on the phone, so it is a reminder and not a report. */
export function HabitCard({ me }: { me: MemberMe }) {
  const { colors } = useAppTheme();
  const { client, activePlan } = me;
  const { habits, addWater, toggleMeal, setMood } = useDailyHabits(client.id);

  const targetL = client.waterTargetL || ((client.currentWeightKg || 70) * 35) / 1000;
  const target = Math.max(6, Math.round((targetL * 1000) / GLASS_ML));
  const meals = (activePlan?.meals ?? []).map((meal, index) => ({ meal, index })).sort((a, b) => a.meal.time.localeCompare(b.meal.time));
  const eaten = meals.filter((m) => habits.completedMeals.includes(m.index)).length;
  const next = meals.find((m) => !habits.completedMeals.includes(m.index));
  const water = Math.min(1, habits.waterGlasses / target);
  const score = Math.round((meals.length ? (eaten / meals.length) * 0.7 + water * 0.3 : water) * 100);

  return (
    <Card style={{ gap: 16 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
        <ProgressRing value={score} size={72} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text variant="heading">Bugünkü hedefim</Text>
          <Text variant="caption" tone="muted">
            {meals.length ? `${eaten}/${meals.length} öğün, ` : ''}
            {habits.waterGlasses}/{target} bardak su
          </Text>
        </View>
      </View>

      <View style={{ gap: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Icon name="water-outline" size={22} color={colors.info} />
          <View style={{ flex: 1 }}>
            <Text variant="bodyStrong">{((habits.waterGlasses * GLASS_ML) / 1000).toLocaleString('tr-TR')} litre su</Text>
            <Text variant="caption" tone="muted">
              Hedef {((target * GLASS_ML) / 1000).toLocaleString('tr-TR')} litre
            </Text>
          </View>
          <IconButton icon="remove" label="Bir bardak azalt" onPress={() => addWater(-1)} />
          <IconButton icon="add" label="Bir bardak su ekle" tone="primary" onPress={() => addWater(1)} />
        </View>
        <ProgressBar value={water * 100} />
      </View>

      {next ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 14 }}>
          <ScalePressable onPress={() => router.navigate('/member/plan')} accessibilityLabel={`Sıradaki öğün: ${next.meal.name}`} style={{ flex: 1 }}>
            <Text variant="caption" tone="muted">
              Sıradaki öğün, {next.meal.time}
            </Text>
            <Text variant="bodyStrong">{next.meal.name}</Text>
            {next.meal.items?.length ? (
              <Text variant="caption" tone="muted" numberOfLines={2}>
                {next.meal.items.map((i) => i.name).join(', ')}
              </Text>
            ) : null}
          </ScalePressable>
          <IconButton icon="checkmark" label={`${next.meal.name} öğününü yedim`} onPress={() => toggleMeal(next.index)} />
        </View>
      ) : null}

      <View style={{ gap: 8, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 14 }}>
        <Text variant="caption" tone="muted" weight="semibold">
          Bugün nasıl hissediyorsunuz?
        </Text>
        <Chips<Mood | ''> value={habits.mood ?? ''} options={MOODS} onChange={(m) => m && setMood(m)} />
      </View>
    </Card>
  );
}
