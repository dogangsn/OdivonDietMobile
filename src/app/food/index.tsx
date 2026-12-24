import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { EXCHANGE_GROUP_LABELS, FOOD_CATEGORY_LABELS, GI_LABELS, type FoodCategory } from '@/domain/nutrition';
import { searchFoods } from '@/features/FoodPicker';
import { FoodRow } from '@/features/FoodRow';
import { useCan, useLibrary } from '@/features/queries';
import { Card, Chips, EmptyState, ErrorState, IconButton, Input, Pill, Screen, Skeleton, Text } from '@/ui';

const CATEGORIES: { value: FoodCategory | ''; label: string }[] = [
  { value: '', label: 'Tümü' },
  ...(Object.keys(FOOD_CATEGORY_LABELS) as FoodCategory[]).map((value) => ({ value, label: FOOD_CATEGORY_LABELS[value] })),
];

export default function Foods() {
  const library = useLibrary();
  const can = useCan();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<FoodCategory | ''>('');
  const [open, setOpen] = useState<string | null>(null);
  const foods = useMemo(() => searchFoods(library.data?.foods ?? [], query).filter((f) => !category || f.category === category), [library.data, query, category]);

  return (
    <Screen
      back
      title="Besinler"
      subtitle="Web paneliyle ortak besin kütüphanesi"
      refreshing={library.isRefetching}
      onRefresh={library.refetch}
      right={can('dietClinical', 'create') ? <IconButton icon="add" label="Besin ekle" tone="primary" onPress={() => router.push('/food/new')} /> : null}
    >
      <Input icon="search" placeholder="Besin ara" accessibilityLabel="Besin ara" value={query} onChangeText={setQuery} autoCorrect={false} />
      <Chips scroll value={category} options={CATEGORIES} onChange={setCategory} />
      {library.isLoading ? (
        <Skeleton height={320} radius={28} />
      ) : library.isError ? (
        <ErrorState error={library.error} onRetry={library.refetch} />
      ) : foods.length ? (
        <Card style={{ paddingVertical: 4 }}>
          {foods.map((f) => (
            <View key={f.id}>
              <FoodRow food={f} onPress={() => setOpen(open === f.id ? null : f.id)} />
              {open === f.id ? (
                <View style={{ paddingVertical: 12, gap: 8 }}>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                    <Pill label={EXCHANGE_GROUP_LABELS[f.exchange]} tone="primary" />
                    <Pill label={GI_LABELS[f.gi]} tone={f.gi === 'low' ? 'positive' : f.gi === 'medium' ? 'warning' : 'danger'} />
                    <Pill label={`Lif ${f.fiberG.toLocaleString('tr-TR')} g`} />
                    {f.isCustom ? <Pill label="Kliniğe ait" tone="info" /> : null}
                  </View>
                  <Text variant="caption" tone="muted">
                    {f.allergens.length ? `Alerjen: ${f.allergens.join(', ')}` : 'Kayıtlı alerjen yok'}
                  </Text>
                </View>
              ) : null}
            </View>
          ))}
        </Card>
      ) : (
        <EmptyState icon="nutrition-outline" title="Besin bulunamadı" body="Aramayı değiştirin ya da yeni besin ekleyin." />
      )}
    </Screen>
  );
}
