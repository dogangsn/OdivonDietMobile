import { useState } from 'react';
import { Alert, View } from 'react-native';
import type { Meal } from '@/api/types';
import { SEED_FOODS } from '@/domain/foods';
import { buildGroceryList, equivalentFoods, EXCHANGE_GROUP_LABELS, swapMealItem, type EquivalentFood, type MealFoodItem } from '@/domain/nutrition';
import { useDailyHabits, useGroceryChecks, useSwaps } from '@/features/localDocs';
import { useMemberMe, useMemberPlans, useSendMemberMessage } from '@/features/memberQueries';
import { itemAmount } from '@/features/PlanCard';
import { dayMonth } from '@/lib/format';
import { useAppTheme } from '@/theme/theme';
import { palette } from '@/theme/tokens';
import { Card, EmptyState, CountUp, ErrorState, Icon, MacroBar, Pop, ProgressRing, Rise, ScalePressable, Screen, Segmented, Skeleton, Text } from '@/ui';

const DAYS = 7;
/** Includes the food, so a swap no longer applies once the dietitian edits that line. */
const swapKey = (meal: number, item: number, foodId: string) => `${meal}-${item}-${foodId}`;

export default function MemberPlan() {
  const me = useMemberMe();
  const plans = useMemberPlans();
  const send = useSendMemberMessage();
  const [tab, setTab] = useState<'meals' | 'grocery'>('meals');

  const client = me.data?.client;
  const allergies = client?.allergies ?? [];
  const plan = plans.data?.find((p) => p.status === 'active') ?? plans.data?.find((p) => p.status !== 'draft');
  const [swaps, setSwaps] = useSwaps(client?.id, plan?.id);
  const { habits, toggleMeal } = useDailyHabits(client?.id);

  // Indexes are the plan's own, before sorting: swaps and eaten meals are stored by them.
  const meals = (plan?.meals ?? []).map((meal, index) => {
    if (!meal.items?.length) return { meal, index };
    const items = meal.items.map((item, i) => {
      const id = swaps[swapKey(index, i, item.foodId)];
      const eq = id ? equivalentFoods(item, SEED_FOODS, allergies, 50).find((e) => e.food.id === id) : undefined;
      return eq ? swapMealItem(item, eq) : item;
    });
    return { meal: { ...meal, items, kcal: items.reduce((sum, i) => sum + i.kcal, 0) || meal.kcal }, index };
  });
  const sorted = [...meals].sort((a, b) => a.meal.time.localeCompare(b.meal.time));
  const eaten = meals.filter((m) => habits.completedMeals.includes(m.index)).length;
  const hasItems = meals.some((m) => m.meal.items?.length);

  const swap = (mealIndex: number, itemIndex: number, eq: EquivalentFood) => {
    const meal = plan!.meals[mealIndex];
    const item = meal.items![itemIndex];
    const before = swaps;
    setSwaps({ ...swaps, [swapKey(mealIndex, itemIndex, item.foodId)]: eq.food.id });
    send.mutate(
      `🔄 Eşdeğer değişim: ${meal.name} öğününde "${item.name}" (${item.portions} × ${item.unit}) yerine "${eq.food.name}" (${eq.portions} × ${eq.food.unit}, ${eq.grams}g) seçtim. Değişim sayısı korundu.`,
      {
        onError: () => {
          setSwaps(before);
          Alert.alert('Değişim yapılamadı', 'Diyetisyeninize haber verilemedi. Lütfen tekrar deneyin.');
        },
      },
    );
  };
  const undo = (key: string) => {
    const { [key]: _removed, ...rest } = swaps;
    setSwaps(rest);
  };

  return (
    <Screen
      tabBar
      title={plan?.title ?? 'Beslenme planım'}
      subtitle={plan ? `${dayMonth(plan.startDate)} – ${dayMonth(plan.endDate)}${plan.status === 'completed' ? ', tamamlandı' : ''}` : undefined}
      hero={
        plan ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
            <View style={{ flex: 1 }}>
              <CountUp value={plan.kcal} format={(v) => Math.round(v).toLocaleString('tr-TR')} variant="metric" color="#FFFFFF" style={{ fontSize: 56, lineHeight: 64 }} />
              <Text variant="bodyStrong" color="rgba(255,255,255,0.85)">
                günlük kcal hedefi
              </Text>
            </View>
            <ProgressRing onNavy value={meals.length ? Math.round((eaten / meals.length) * 100) : 0} label={`${eaten}/${meals.length}`} size={108} />
          </View>
        ) : plans.isLoading ? (
          <Skeleton height={96} radius={24} />
        ) : undefined
      }
      refreshing={plans.isRefetching}
      onRefresh={() => {
        plans.refetch();
        me.refetch();
      }}
    >
      {plans.isLoading ? (
        <>
          <Skeleton height={150} radius={28} />
          <Skeleton height={130} radius={28} />
        </>
      ) : plans.isError ? (
        <ErrorState error={plans.error} onRetry={plans.refetch} />
      ) : !plan ? (
        <EmptyState icon="restaurant-outline" title="Henüz planınız yok" body="Diyetisyeniniz planınızı hazırladığında burada görünecek." />
      ) : (
        <>
          <Card style={{ gap: 12 }}>
            <MacroBar protein={plan.proteinPct} carb={plan.carbPct} fat={plan.fatPct} />
            {plan.notes ? <Text>{plan.notes}</Text> : null}
          </Card>

          {hasItems ? <Segmented value={tab} onChange={setTab} options={[{ value: 'meals', label: 'Öğünler' }, { value: 'grocery', label: 'Alışveriş listesi' }]} /> : null}
          {tab === 'grocery' && hasItems ? (
            <GroceryList meals={meals.map((m) => m.meal)} clientId={client?.id} planId={plan.id} />
          ) : (
            sorted.map(({ meal, index }) => (
              <MealCard
                key={index}
                meal={meal}
                original={plan.meals[index]}
                done={habits.completedMeals.includes(index)}
                onToggle={() => toggleMeal(index)}
                allergies={allergies}
                isSwapped={(i) => !!swaps[swapKey(index, i, plan.meals[index].items![i].foodId)]}
                onSwap={(i, eq) => swap(index, i, eq)}
                onUndo={(i) => undo(swapKey(index, i, plan.meals[index].items![i].foodId))}
              />
            ))
          )}
        </>
      )}
    </Screen>
  );
}

function MealCard({
  meal,
  original,
  done,
  onToggle,
  allergies,
  isSwapped,
  onSwap,
  onUndo,
}: {
  meal: Meal;
  original: Meal;
  done: boolean;
  onToggle: () => void;
  allergies: readonly string[];
  isSwapped: (item: number) => boolean;
  onSwap: (item: number, eq: EquivalentFood) => void;
  onUndo: (item: number) => void;
}) {
  const { colors } = useAppTheme();
  const [open, setOpen] = useState<number | null>(null);
  return (
    <Card style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ flex: 1 }}>
          <Text variant="caption" tone="muted">
            {meal.time}, {meal.kcal} kcal
          </Text>
          <Text variant="title">{meal.name}</Text>
        </View>
        <ScalePressable
          onPress={onToggle}
          scaleTo={0.8}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: done }}
          accessibilityLabel={`${meal.name} öğününü yedim`}
          style={{ width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', backgroundColor: done ? palette.lime : colors.cardMuted }}
        >
          <Pop key={String(done)}>
            <Icon name="checkmark" size={26} color={done ? palette.ink : colors.textMuted} />
          </Pop>
        </ScalePressable>
      </View>
      {meal.items?.map((item, i) => (
        <PlanItem
          key={i}
          item={item}
          original={original.items![i]}
          allergies={allergies}
          swapped={isSwapped(i)}
          open={open === i}
          onToggle={() => setOpen(open === i ? null : i)}
          onSwap={(eq) => {
            setOpen(null);
            onSwap(i, eq);
          }}
          onUndo={() => onUndo(i)}
        />
      ))}
      {meal.note ? <Text tone={meal.items?.length ? 'muted' : undefined}>{meal.note}</Text> : null}
    </Card>
  );
}

function PlanItem({
  item,
  original,
  allergies,
  swapped,
  open,
  onToggle,
  onSwap,
  onUndo,
}: {
  item: MealFoodItem;
  original: MealFoodItem;
  allergies: readonly string[];
  swapped: boolean;
  open: boolean;
  onToggle: () => void;
  onSwap: (eq: EquivalentFood) => void;
  onUndo: () => void;
}) {
  const { colors } = useAppTheme();
  // Always relative to the dietitian's food, so repeated swaps cannot drift from the plan.
  const options = equivalentFoods(original, SEED_FOODS, allergies).filter((e) => e.food.id !== item.foodId);
  return (
    <View style={{ borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 10, gap: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={{ flex: 1, gap: 1 }}>
          <Text variant="bodyStrong">{item.name}</Text>
          <Text variant="caption" tone="muted">
            {itemAmount(item)}, {item.grams} g
          </Text>
          {swapped ? (
            <Text variant="caption" color={colors.primaryText}>
              {original.name} yerine
            </Text>
          ) : item.alternative ? (
            <Text variant="caption" tone="muted">
              Alternatif: {item.alternative}
            </Text>
          ) : null}
        </View>
        {swapped ? (
          <TextAction label="Geri al" onPress={onUndo} />
        ) : options.length ? (
          <TextAction label={open ? 'Kapat' : 'Değiştir'} onPress={onToggle} hint={`${item.name} için eşdeğer besin seç`} />
        ) : null}
      </View>
      {open && !swapped ? (
        <Rise distance={12}>
        <View style={{ backgroundColor: colors.cardMuted, borderRadius: 20, paddingHorizontal: 16 }}>
          {options.map((eq, i) => (
            <ScalePressable key={eq.food.id} onPress={() => onSwap(eq)} accessibilityLabel={`${eq.food.name} seç, ${eq.kcal} kalori`}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, borderTopWidth: i ? 1 : 0, borderTopColor: colors.border }}>
                <View style={{ flex: 1 }}>
                  <Text variant="bodyStrong">{eq.food.name}</Text>
                  <Text variant="caption" tone="muted">
                    {itemAmount({ portions: eq.portions, unit: eq.food.unit })}, {eq.kcal} kcal
                  </Text>
                </View>
                <Icon name="swap-horizontal" size={20} color={colors.primaryText} />
              </View>
            </ScalePressable>
          ))}
          <Text variant="caption" tone="muted" style={{ paddingBottom: 12 }}>
            Seçiminiz diyetisyeninize mesajla bildirilir.
          </Text>
        </View>
        </Rise>
      ) : null}
    </View>
  );
}

function TextAction({ label, hint, onPress }: { label: string; hint?: string; onPress: () => void }) {
  const { colors } = useAppTheme();
  return (
    <ScalePressable onPress={onPress} accessibilityLabel={hint ?? label} hitSlop={12} style={{ paddingVertical: 6 }}>
      <Text variant="caption" weight="bold" color={colors.primaryText}>
        {label}
      </Text>
    </ScalePressable>
  );
}

function GroceryList({ meals, clientId, planId }: { meals: Meal[]; clientId?: string; planId: string }) {
  const { colors } = useAppTheme();
  const [checked, setChecked] = useGroceryChecks(clientId, planId);
  const items = buildGroceryList(meals, DAYS);
  const groups = [...new Set(items.map((i) => i.exchange))];
  return (
    <>
      <Text variant="caption" tone="muted">
        {DAYS} günlük miktarlar, seçtiğiniz eşdeğer besinlerle hesaplandı.
      </Text>
      {groups.map((group) => (
        <Card key={group} style={{ paddingVertical: 12 }}>
          <Text variant="caption" tone="muted" weight="bold">
            {EXCHANGE_GROUP_LABELS[group].replace(' Değişimi', '')}
          </Text>
          {items
            .filter((i) => i.exchange === group)
            .map((i) => {
              const on = checked.includes(i.foodId);
              return (
                <ScalePressable
                  key={i.foodId}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                  accessibilityLabel={`${i.name}, ${i.totalGrams} gram`}
                  onPress={() => setChecked(on ? checked.filter((id) => id !== i.foodId) : [...checked, i.foodId])}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11 }}>
                    <Icon name={on ? 'checkbox' : 'square-outline'} size={22} color={on ? colors.primaryText : colors.textSubtle} />
                    <Text variant="bodyStrong" tone={on ? 'muted' : undefined} style={{ flex: 1, textDecorationLine: on ? 'line-through' : 'none' }}>
                      {i.name}
                    </Text>
                    <Text variant="caption" tone="muted">
                      {i.totalGrams >= 1000 ? `${(i.totalGrams / 1000).toLocaleString('tr-TR', { maximumFractionDigits: 1 })} kg` : `${i.totalGrams} g`}
                    </Text>
                  </View>
                </ScalePressable>
              );
            })}
        </Card>
      ))}
    </>
  );
}
