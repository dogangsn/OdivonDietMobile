import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { EXCHANGE_GROUP_LABELS, FOOD_CATEGORY_LABELS, GI_LABELS, round1, type ExchangeGroup, type FoodCategory, type GlycemicIndex } from '@/domain/nutrition';
import { useSaveFood } from '@/features/queries';
import { parseNumber } from '@/lib/format';
import { useAppTheme } from '@/theme/theme';
import { Button, Chips, Input, ModalScreen, Segmented, Text } from '@/ui';

const options = <T extends string>(labels: Record<T, string>) => (Object.keys(labels) as T[]).map((value) => ({ value, label: labels[value] }));

export default function NewFood() {
  const { colors } = useAppTheme();
  const save = useSaveFood();
  const [form, setForm] = useState({ name: '', unit: '1 porsiyon', grams: '100', protein: '', carb: '', fat: '', fiber: '', allergens: '' });
  const [category, setCategory] = useState<FoodCategory>('yemek');
  const [exchange, setExchange] = useState<ExchangeGroup>('serbest');
  const [gi, setGi] = useState<GlycemicIndex>('low');
  const [error, setError] = useState<string | null>(null);
  const set = (key: keyof typeof form) => (value: string) => setForm((f) => ({ ...f, [key]: value }));
  const macro = (v: string) => (v.trim() ? parseNumber(v) : 0);
  const p = macro(form.protein);
  const c = macro(form.carb);
  const f = macro(form.fat);
  const fiber = macro(form.fiber);
  const valid = [p, c, f, fiber].every((v) => v !== null && v >= 0 && v <= 1000);
  const kcal = valid ? Math.round(p! * 4 + c! * 4 + f! * 9) : 0;

  const submit = async () => {
    const grams = parseNumber(form.grams);
    if (!form.name.trim()) return setError('Besin adını yazın.');
    if (!grams || grams <= 0) return setError('Porsiyonun gramını yazın.');
    if (!valid) return setError('Protein, karbonhidrat, yağ ve lif değerlerini kontrol edin.');
    setError(null);
    try {
      await save.mutateAsync({
        id: `f-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
        name: form.name.trim(),
        category,
        exchange,
        unit: form.unit.trim() || '1 porsiyon',
        grams: Math.round(grams),
        kcal,
        proteinG: round1(p!),
        carbG: round1(c!),
        fatG: round1(f!),
        fiberG: round1(fiber!),
        gi,
        allergens: form.allergens.split(',').map((a) => a.trim()).filter(Boolean),
        isCustom: true,
      });
      router.back();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Besin kaydedilemedi.');
    }
  };

  return (
    <ModalScreen
      title="Yeni besin"
      subtitle="Değerleri bir porsiyon için girin."
      footer={
        <View style={{ gap: 8 }}>
          {error ? (
            <Text variant="caption" color={colors.danger} accessibilityLiveRegion="polite">
              {error}
            </Text>
          ) : null}
          <Button label="Besini kaydet" size="lg" full loading={save.isPending} onPress={submit} />
        </View>
      }
    >
      <Input label="Besin adı" value={form.name} onChangeText={set('name')} placeholder="Ör. Fırında kabak mücver" />
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <View style={{ flex: 1.4 }}>
          <Input label="Porsiyon" value={form.unit} onChangeText={set('unit')} />
        </View>
        <View style={{ flex: 1 }}>
          <Input label="Ağırlık" suffix="g" keyboardType="decimal-pad" value={form.grams} onChangeText={set('grams')} />
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <View style={{ flex: 1 }}>
          <Input label="Protein" suffix="g" keyboardType="decimal-pad" value={form.protein} onChangeText={set('protein')} placeholder="0" />
        </View>
        <View style={{ flex: 1 }}>
          <Input label="Karbonhidrat" suffix="g" keyboardType="decimal-pad" value={form.carb} onChangeText={set('carb')} placeholder="0" />
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <View style={{ flex: 1 }}>
          <Input label="Yağ" suffix="g" keyboardType="decimal-pad" value={form.fat} onChangeText={set('fat')} placeholder="0" />
        </View>
        <View style={{ flex: 1 }}>
          <Input label="Lif" suffix="g" keyboardType="decimal-pad" value={form.fiber} onChangeText={set('fiber')} placeholder="0" />
        </View>
      </View>
      <Text variant="heading">{kcal} kcal</Text>
      <Text variant="caption" tone="muted" style={{ marginTop: -12 }}>
        Protein, karbonhidrat ve yağdan hesaplanır.
      </Text>
      <Input label="Alerjenler (virgülle ayırın)" value={form.allergens} onChangeText={set('allergens')} placeholder="Ör. Gluten, Yumurta" />
      <View style={{ gap: 8 }}>
        <Text variant="caption" tone="muted" weight="semibold">
          Kategori
        </Text>
        <Chips scroll value={category} options={options(FOOD_CATEGORY_LABELS)} onChange={setCategory} />
      </View>
      <View style={{ gap: 8 }}>
        <Text variant="caption" tone="muted" weight="semibold">
          Değişim grubu
        </Text>
        <Chips scroll value={exchange} options={options(EXCHANGE_GROUP_LABELS)} onChange={setExchange} />
      </View>
      <View style={{ gap: 8 }}>
        <Text variant="caption" tone="muted" weight="semibold">
          Glisemik indeks
        </Text>
        <Segmented value={gi} options={options(GI_LABELS)} onChange={setGi} />
      </View>
    </ModalScreen>
  );
}
