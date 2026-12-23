import { router, useLocalSearchParams } from 'expo-router';
import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import type { Client, Plan } from '@/api/types';
import { allergenHits, changePortions, energyNeeds, equivalentFoods, isoDate, scaleFoodItem, summarizeMeals, swapMealItem, type MealFoodItem } from '@/domain/nutrition';
import { PLAN_PRESETS, emptyMeals, fitMealsToKcal, presetMeals, toPlanMeals, type DraftMeal } from '@/domain/planPresets';
import { FoodPicker } from '@/features/FoodPicker';
import { itemAmount } from '@/features/PlanCard';
import { useClientOverview, useClients, useLibrary, usePlan, useSavePlan } from '@/features/queries';
import { kg, parseNumber } from '@/lib/format';
import { useAppTheme } from '@/theme/theme';
import { Avatar, Button, Card, Chips, ErrorState, Icon, IconButton, Input, ListRow, MacroBar, ModalScreen, Pill, ScalePressable, Segmented, Skeleton, Text } from '@/ui';

export default function EditPlan() {
  const params = useLocalSearchParams<{ id?: string; clientId?: string }>();
  const plan = usePlan(params.id);
  const [picked, setPicked] = useState<string | undefined>(params.clientId);
  const clientId = params.id ? plan.data?.clientId : picked;

  if (params.id && plan.isError)
    return (
      <ModalScreen title="Plan">
        <ErrorState error={plan.error} onRetry={plan.refetch} />
      </ModalScreen>
    );
  if (!clientId) return params.id ? <Loading /> : <PickClient onPick={setPicked} />;
  return <LoadedEditor key={clientId} clientId={clientId} plan={plan.data} />;
}

function Loading() {
  return (
    <ModalScreen title="Plan">
      <Skeleton height={120} radius={20} />
      <Skeleton height={220} radius={20} />
    </ModalScreen>
  );
}

function PickClient({ onPick }: { onPick: (id: string) => void }) {
  const [search, setSearch] = useState('');
  const clients = useClients(useDeferredValue(search), 'active');
  return (
    <ModalScreen title="Plan hazırla" subtitle="Plan hangi danışan için?">
      <Input icon="search" placeholder="İsim veya telefon ara" accessibilityLabel="Danışan ara" value={search} onChangeText={setSearch} autoCorrect={false} />
      {clients.isError ? <ErrorState error={clients.error} onRetry={clients.refetch} /> : null}
      {clients.isLoading ? <Skeleton height={240} radius={20} /> : null}
      {clients.data?.length ? (
        <Card style={{ paddingVertical: 4 }}>
          {clients.data.map((c, i) => (
            <ListRow
              key={c.id}
              divider={i < clients.data.length - 1}
              leading={<Avatar name={`${c.firstName} ${c.lastName}`} size={40} />}
              title={`${c.firstName} ${c.lastName}`}
              subtitle={`${kg(c.currentWeightKg)} kg, hedef ${kg(c.targetWeightKg)} kg`}
              onPress={() => onPick(c.id)}
            />
          ))}
        </Card>
      ) : null}
    </ModalScreen>
  );
}

function LoadedEditor({ clientId, plan }: { clientId: string; plan?: Plan }) {
  const overview = useClientOverview(clientId);
  if (overview.isError && !overview.data)
    return (
      <ModalScreen title="Plan">
        <ErrorState error={overview.error} onRetry={overview.refetch} />
      </ModalScreen>
    );
  return overview.data ? <Editor client={overview.data.client} plan={plan} /> : <Loading />;
}

const DAY = 86_400_000;

function Editor({ client, plan }: { client: Client; plan?: Plan }) {
  const { colors } = useAppTheme();
  const library = useLibrary();
  const save = useSavePlan();
  const needs = useMemo(() => energyNeeds(client), [client]);
  const [title, setTitle] = useState(plan?.title ?? '');
  const [weeks, setWeeks] = useState(plan ? String(Math.max(1, Math.round((Date.parse(plan.endDate) - Date.parse(plan.startDate)) / (7 * DAY)))) : '4');
  const [weeksTouched, setWeeksTouched] = useState(false);
  const [kcalText, setKcal] = useState(String(plan?.kcal ?? (needs.suggested || 1700)));
  const [macros, setMacros] = useState({ p: String(plan?.proteinPct ?? 25), c: String(plan?.carbPct ?? 45), f: String(plan?.fatPct ?? 30) });
  const [meals, setMeals] = useState<DraftMeal[]>(() => plan?.meals.map((m) => ({ ...m, items: m.items ?? [] })) ?? emptyMeals(5));
  const [notes, setNotes] = useState(plan?.notes ?? '');
  const [status, setStatus] = useState<'active' | 'draft'>(plan && plan.status !== 'active' ? 'draft' : 'active');
  const stash = useRef(new Map<string, DraftMeal>());
  const [adding, setAdding] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const foods = useMemo(() => library.data?.foods ?? [], [library.data]);
  const byId = useMemo(() => new Map(foods.map((f) => [f.id, f])), [foods]);
  const kcal = parseNumber(kcalText) ?? 0;
  const summary = summarizeMeals(toPlanMeals(meals, kcal));
  const hasItems = meals.some((m) => m.items.length);
  const diff = summary.kcal - kcal;
  const macroValues = [macros.p, macros.c, macros.f].map((v) => parseNumber(v) ?? 0) as [number, number, number];
  const macroTotal = macroValues.reduce((a, b) => a + b, 0);
  const allergies = client.allergies ?? [];
  const conflicts = meals.flatMap((m) => m.items.filter((i) => allergenHits(byId.get(i.foodId), allergies).length).map((i) => i.name));

  useEffect(() => setError(null), [title, weeks, kcalText, macros, meals]);

  const editItem = (meal: number, index: number, change: (item: MealFoodItem) => MealFoodItem | null) =>
    setMeals((list) => list.map((m, i) => (i === meal ? { ...m, items: m.items.flatMap((x, j) => (j === index ? (change(x) ?? []) : x)) } : m)));

  const applyPreset = (key: string) => {
    const preset = PLAN_PRESETS.find((p) => p.key === key)!;
    setMeals(fitMealsToKcal(presetMeals(preset, foods), kcal));
    setMacros({ p: String(preset.macros[0]), c: String(preset.macros[1]), f: String(preset.macros[2]) });
    if (!title.trim() || PLAN_PRESETS.some((p) => p.title === title)) setTitle(preset.title);
  };

  /** Meals left out by a smaller layout are remembered, so switching back restores their foods. */
  const resizeMeals = (count: string) => {
    for (const m of meals) stash.current.set(`${m.name} ${m.time}`, m);
    setMeals(emptyMeals(Number(count)).map((m) => stash.current.get(`${m.name} ${m.time}`) ?? m));
  };

  /** Swaps conflicting foods for the closest safe food of the same exchange group; drops them when there is none. */
  const fixConflicts = () =>
    setMeals((list) =>
      list.map((m) => ({
        ...m,
        items: m.items.flatMap((item) => {
          if (!allergenHits(byId.get(item.foodId), allergies).length) return item;
          const safe = equivalentFoods(item, foods, [], foods.length).find((e) => !allergenHits(e.food, allergies).length);
          return safe ? { ...swapMealItem(item, safe), alternative: undefined } : [];
        }),
      })),
    );

  const submit = async () => {
    const w = parseNumber(weeks);
    if (!title.trim()) return setError('Plana bir ad verin.');
    if (!w || w < 1 || w > 104) return setError('Süreyi hafta olarak girin (1 ile 104 arası).');
    if (kcal < 800 || kcal > 6000) return setError('Günlük enerji hedefi 800 ile 6000 kcal arasında olmalı.');
    if (macroTotal !== 100) return setError(`Makro oranlarının toplamı %100 olmalı (şu an %${macroTotal}).`);
    const startDate = plan?.startDate.slice(0, 10) ?? isoDate(new Date());
    const [y, mo, d] = startDate.split('-').map(Number) as [number, number, number];
    try {
      await save.mutateAsync({
        id: plan?.id,
        input: {
          clientId: client.id,
          title: title.trim(),
          startDate,
          endDate: plan && !weeksTouched ? plan.endDate.slice(0, 10) : isoDate(new Date(y, mo - 1, d + Math.round(w * 7))),
          kcal: Math.round(kcal),
          proteinPct: macroValues[0],
          carbPct: macroValues[1],
          fatPct: macroValues[2],
          meals: toPlanMeals(meals, kcal),
          status: status === 'draft' && plan?.status === 'completed' ? 'completed' : status,
          notes: notes.trim(),
        },
      });
      router.back();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Plan kaydedilemedi.');
    }
  };

  return (
    <ModalScreen
      title={plan ? 'Planı düzenle' : 'Plan hazırla'}
      subtitle={`${client.firstName} ${client.lastName}, ${kg(client.currentWeightKg)} kg, hedef ${kg(client.targetWeightKg)} kg`}
      footer={
        <View style={{ gap: 10 }}>
          {error ? (
            <Text variant="caption" color={colors.danger} weight="semibold" accessibilityLiveRegion="polite">
              {error}
            </Text>
          ) : null}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <View style={{ flex: 1 }}>
              <Text variant="title" weight="extrabold">
                {summary.kcal.toLocaleString('tr-TR')} <Text variant="caption" tone="muted">kcal</Text>
              </Text>
              <Text variant="caption" color={!hasItems || Math.abs(diff) <= 100 ? colors.textMuted : colors.warning}>
                {hasItems ? (Math.abs(diff) <= 100 ? 'Hedefe uygun' : `Hedeften ${Math.abs(diff)} kcal ${diff > 0 ? 'fazla' : 'az'}`) : 'Henüz besin eklenmedi'}
              </Text>
            </View>
            <Button label={status === 'active' ? 'Kaydet ve yayınla' : 'Kaydet'} loading={save.isPending} onPress={submit} />
          </View>
        </View>
      }
    >
      {allergies.length || client.conditions?.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {allergies.map((a) => (
            <Pill key={a} label={`Alerji: ${a}`} tone="danger" icon="alert-circle-outline" />
          ))}
          {client.conditions?.map((c) => <Pill key={c} label={c} tone="info" />)}
        </View>
      ) : null}

      <View style={{ gap: 8 }}>
        <Text variant="heading">Şablondan başla</Text>
        {library.isError ? <ErrorState error={library.error} onRetry={library.refetch} /> : null}
        {library.isLoading ? <Skeleton height={150} radius={14} /> : null}
        {library.data
          ? PLAN_PRESETS.map((p) => (
              <ScalePressable key={p.key} onPress={() => applyPreset(p.key)} scaleTo={0.985} accessibilityLabel={`${p.title} şablonunu uygula`}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 14, borderWidth: 1, borderColor: title === p.title ? colors.primary : colors.border, backgroundColor: colors.card, paddingHorizontal: 14, paddingVertical: 10 }}>
                  <View style={{ flex: 1 }}>
                    <Text variant="bodyStrong">{p.title}</Text>
                    <Text variant="caption" tone="muted">
                      {p.hint}, P %{p.macros[0]} K %{p.macros[1]} Y %{p.macros[2]}
                    </Text>
                  </View>
                  <Icon name={title === p.title ? 'checkmark-circle' : 'add-circle-outline'} size={22} color={colors.primaryText} />
                </View>
              </ScalePressable>
            ))
          : null}
        <Text variant="caption" tone="muted">
          Şablon öğünleri doldurur ve porsiyonları enerji hedefine göre ayarlar. Mevcut besinlerin yerine geçer.
        </Text>
      </View>

      <Card style={{ gap: 14 }}>
        <Input label="Plan adı" value={title} onChangeText={setTitle} placeholder="Ör. Kilo verme, 1. faz" maxLength={160} />
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <View style={{ flex: 1.3 }}>
            <Input label="Günlük enerji" suffix="kcal" keyboardType="number-pad" value={kcalText} onChangeText={setKcal} />
          </View>
          <View style={{ flex: 1 }}>
            <Input
              label="Süre"
              suffix="hafta"
              keyboardType="number-pad"
              value={weeks}
              onChangeText={(v) => {
                setWeeks(v);
                setWeeksTouched(true);
              }}
            />
          </View>
        </View>
        {needs.suggested ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Text variant="caption" tone="muted" style={{ flex: 1 }}>
              Günlük ihtiyaç {needs.tdee} kcal, programa göre öneri {needs.suggested} kcal.
              {needs.ageAssumed ? ` Doğum tarihi olmadığı için ${needs.age} yaş varsayıldı.` : ''}
            </Text>
            {kcal !== needs.suggested ? <Button label="Uygula" variant="secondary" onPress={() => setKcal(String(needs.suggested))} /> : null}
          </View>
        ) : null}
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {([['p', 'Protein'], ['c', 'Karbonhidrat'], ['f', 'Yağ']] as const).map(([key, label]) => (
            <View key={key} style={{ flex: 1 }}>
              <Input label={label} suffix="%" keyboardType="number-pad" value={macros[key]} onChangeText={(v) => setMacros((m) => ({ ...m, [key]: v }))} error={macroTotal !== 100 && key === 'p' ? `Toplam %${macroTotal}` : undefined} />
            </View>
          ))}
        </View>
      </Card>

      {conflicts.length ? (
        <Card style={{ backgroundColor: colors.dangerSoft, borderColor: colors.danger, gap: 10 }}>
          <Text color={colors.danger} weight="semibold">
            Danışanın alerjisiyle çakışan besinler: {conflicts.join(', ')}
          </Text>
          <Button label="Güvenli eşdeğeriyle değiştir" variant="secondary" onPress={fixConflicts} />
        </Card>
      ) : null}

      <View style={{ gap: 10 }}>
        <Text variant="heading">Öğünler</Text>
        <Segmented value={String(meals.length)} onChange={resizeMeals} options={['3', '4', '5', '6'].map((n) => ({ value: n, label: `${n} öğün` }))} />
      </View>
      {meals.map((m, mi) => {
        const mealKcal = m.items.reduce((s, i) => s + i.kcal, 0);
        return (
          <Card key={`${m.time}-${mi}`} style={{ gap: 4 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Text variant="caption" tone="muted" weight="semibold" style={{ minWidth: 44 }} numberOfLines={1}>
                {m.time}
              </Text>
              <Text variant="heading" style={{ flex: 1 }}>
                {m.name}
              </Text>
              {mealKcal || m.kcal ? (
                <Text variant="caption" tone="muted" weight="semibold">
                  {mealKcal || m.kcal} kcal
                </Text>
              ) : null}
              <IconButton icon="add" label={`${m.name} öğününe besin ekle`} tone="primary" size={36} onPress={() => setAdding(mi)} />
            </View>
            {m.note ? (
              <Text variant="caption" tone="muted">
                {m.note}
              </Text>
            ) : null}
            {m.items.map((item, ii) => {
              const conflict = allergenHits(byId.get(item.foodId), allergies).length > 0;
              return (
                <View key={`${item.foodId}-${ii}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8, borderTopWidth: 1, borderTopColor: colors.border }}>
                  <View style={{ flex: 1 }}>
                    <Text weight="medium" color={conflict ? colors.danger : undefined}>
                      {item.name}
                    </Text>
                    <Text variant="caption" tone="muted">
                      {itemAmount(item)}, {item.kcal} kcal
                    </Text>
                  </View>
                  <IconButton
                    icon={item.portions <= 0.5 ? 'trash-outline' : 'remove'}
                    label={item.portions <= 0.5 ? `${item.name} sil` : `${item.name} porsiyonunu azalt`}
                    size={36}
                    onPress={() => editItem(mi, ii, (x) => (x.portions <= 0.5 ? null : changePortions(x, x.portions - 0.5)))}
                  />
                  <Text variant="bodyStrong" align="center" style={{ width: 28 }}>
                    {item.portions.toLocaleString('tr-TR')}
                  </Text>
                  <IconButton icon="add" label={`${item.name} porsiyonunu artır`} size={36} onPress={() => editItem(mi, ii, (x) => changePortions(x, x.portions + 0.5))} />
                </View>
              );
            })}
          </Card>
        );
      })}

      {hasItems ? (
        <Card style={{ gap: 12 }}>
          <Text variant="heading">Menünün gerçek dağılımı</Text>
          <MacroBar protein={summary.proteinPct} carb={summary.carbPct} fat={summary.fatPct} />
          <Text variant="caption" tone="muted">
            Protein {summary.proteinG.toLocaleString('tr-TR')} g ({(summary.proteinG / Math.max(1, client.currentWeightKg)).toLocaleString('tr-TR', { maximumFractionDigits: 1 })} g/kg), karbonhidrat {summary.carbG.toLocaleString('tr-TR')} g, yağ {summary.fatG.toLocaleString('tr-TR')} g, lif {summary.fiberG.toLocaleString('tr-TR')} g
          </Text>
        </Card>
      ) : null}

      <Input label="Danışana not" value={notes} onChangeText={setNotes} multiline maxLength={5000} placeholder="Ör. Günde en az 2,5 litre su için." />
      <View style={{ gap: 8 }}>
        <Text variant="caption" tone="muted" weight="semibold">
          Durum
        </Text>
        <Chips value={status} onChange={setStatus} options={[{ value: 'active', label: 'Danışana yayınla' }, { value: 'draft', label: plan?.status === 'completed' ? 'Tamamlandı olarak kalsın' : 'Taslak olarak sakla' }]} />
        {status === 'active' && plan?.status !== 'active' ? (
          <Text variant="caption" tone="muted">
            Danışanın varsa mevcut aktif planı tamamlandı olarak işaretlenir.
          </Text>
        ) : null}
      </View>

      <FoodPicker
        mealName={adding === null ? null : meals[adding]!.name}
        foods={foods}
        allergies={allergies}
        onClose={() => setAdding(null)}
        onPick={(food) => setMeals((list) => list.map((m, i) => (i === adding ? { ...m, items: [...m.items, scaleFoodItem(food, 1)] } : m)))}
      />
    </ModalScreen>
  );
}
