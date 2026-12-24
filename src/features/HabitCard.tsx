import { router } from 'expo-router';
import { View } from 'react-native';
import type { MemberMe } from '@/api/member';
import { useDailyHabits, type Mood } from '@/features/localDocs';
import { useAppTheme } from '@/theme/theme';
import { palette, radius, tiles } from '@/theme/tokens';
import { Card, CountUp, Icon, Pop, ProgressRing, Rise, ScalePressable, Text, Water, type IconName } from '@/ui';

const GLASS_ML = 250;
const MOODS: { value: Mood; label: string; icon: IconName }[] = [
  { value: 'great', label: 'Enerjik', icon: 'flash' },
  { value: 'good', label: 'Dengeli', icon: 'happy' },
  { value: 'tired', label: 'Yorgun', icon: 'moon' },
];
const litres = (glasses: number) => ((glasses * GLASS_ML) / 1000).toLocaleString('tr-TR', { minimumFractionDigits: 1, maximumFractionDigits: 2 });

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
    <View style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Water level={water} height={236} background={colors.infoSoft} style={{ flex: 1.15 }}>
          <View style={{ flex: 1, padding: 18, justifyContent: 'space-between' }}>
            <View>
              <Text variant="bodyStrong" weight="bold" color={water > 0.8 ? palette.ink : undefined}>
                Su
              </Text>
              <CountUp value={habits.waterGlasses} format={(v) => `${litres(Math.round(v))} L`} variant="metric" color={water > 0.62 ? palette.ink : undefined} style={{ fontSize: 38, lineHeight: 46 }} />
              <Text variant="caption" weight="semibold" color={water > 0.55 ? palette.ink : colors.textMuted}>
                Hedef {litres(target)} L
              </Text>
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <RoundButton icon="remove" label="Bir bardak azalt" onPress={() => addWater(-1)} />
              <RoundButton icon="add" label="Bir bardak su ekle" strong onPress={() => addWater(1)} />
            </View>
          </View>
        </Water>
        <View style={{ flex: 1, borderRadius: radius.xl, backgroundColor: tiles.violet[0], padding: 18, alignItems: 'center', justifyContent: 'space-between' }}>
          <Text variant="bodyStrong" weight="bold" color="#FFFFFF" style={{ alignSelf: 'flex-start' }}>
            Bugün
          </Text>
          <ProgressRing onNavy value={score} size={118} />
          <Text variant="caption" weight="semibold" color="rgba(255,255,255,0.9)" align="center">
            {meals.length ? `${eaten}/${meals.length} öğün` : `${habits.waterGlasses}/${target} bardak`}
          </Text>
        </View>
      </View>

      {next ? (
        <Rise key={next.index}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, borderRadius: radius.xl, backgroundColor: palette.lime, padding: 18 }}>
            <ScalePressable onPress={() => router.navigate('/member/plan')} accessibilityLabel={`Sıradaki öğün: ${next.meal.name}`} style={{ flex: 1, gap: 2 }}>
              <Text variant="caption" weight="bold" color={palette.ink}>
                Sıradaki öğün, {next.meal.time}
              </Text>
              <Text variant="title" color={palette.ink}>
                {next.meal.name}
              </Text>
              {next.meal.items?.length ? (
                <Text variant="caption" color="rgba(23,18,43,0.8)" numberOfLines={2}>
                  {next.meal.items.map((i) => i.name).join(', ')}
                </Text>
              ) : null}
            </ScalePressable>
            <ScalePressable onPress={() => toggleMeal(next.index)} scaleTo={0.85} accessibilityLabel={`${next.meal.name} öğününü yedim`} style={{ width: 58, height: 58, borderRadius: 29, backgroundColor: palette.ink, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="checkmark" size={28} color={palette.lime} />
            </ScalePressable>
          </View>
        </Rise>
      ) : null}

      <Card style={{ gap: 14 }}>
        <Text variant="heading">Nasıl hissediyorsunuz?</Text>
        <View style={{ flexDirection: 'row', gap: 10 }} accessibilityRole="radiogroup">
          {MOODS.map((m) => {
            const on = habits.mood === m.value;
            return (
              <ScalePressable key={m.value} onPress={() => setMood(m.value)} scaleTo={0.9} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={m.label} style={{ flex: 1, alignItems: 'center', gap: 6, paddingVertical: 14, borderRadius: 22, backgroundColor: on ? colors.primary : colors.cardMuted }}>
                <Pop key={String(on)}>
                  <Icon name={m.icon} size={26} color={on ? palette.lime : colors.textMuted} />
                </Pop>
                <Text variant="caption" weight="bold" color={on ? '#FFFFFF' : colors.textMuted}>
                  {m.label}
                </Text>
              </ScalePressable>
            );
          })}
        </View>
      </Card>
    </View>
  );
}

function RoundButton({ icon, label, strong, onPress }: { icon: IconName; label: string; strong?: boolean; onPress: () => void }) {
  return (
    <ScalePressable onPress={onPress} scaleTo={0.85} accessibilityLabel={label} style={{ width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', backgroundColor: strong ? palette.ink : 'rgba(255,255,255,0.75)' }}>
      <Icon name={icon} size={26} color={strong ? '#FFFFFF' : palette.ink} />
    </ScalePressable>
  );
}
