import { useMemo, useState } from 'react';
import { FlatList, Modal, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { allergenHits, type FoodItem } from '@/domain/nutrition';
import { useAppTheme } from '@/theme/theme';
import { EmptyState, IconButton, Input, Text } from '@/ui';
import { FoodRow } from './FoodRow';

export function searchFoods(foods: readonly FoodItem[], query: string): FoodItem[] {
  const q = query.trim().toLocaleLowerCase('tr');
  return q ? foods.filter((f) => `${f.name} ${f.brand ?? ''}`.toLocaleLowerCase('tr').includes(q)) : [...foods];
}

/** Full-screen food search for one meal. Stays open so several foods can be added in a row. */
export function FoodPicker({ mealName, foods, allergies, onPick, onClose }: { mealName: string | null; foods: readonly FoodItem[]; allergies: readonly string[]; onPick: (food: FoodItem) => void; onClose: () => void }) {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');
  const [added, setAdded] = useState<Record<string, number>>({});
  const results = useMemo(() => searchFoods(foods, query), [foods, query]);
  const close = () => {
    setQuery('');
    setAdded({});
    onClose();
  };
  const count = Object.values(added).reduce((a, b) => a + b, 0);
  return (
    <Modal visible={mealName !== null} animationType="slide" onRequestClose={close}>
      <View style={{ flex: 1, backgroundColor: colors.bg, paddingTop: insets.top + 12 }}>
        <View style={{ paddingHorizontal: 20, gap: 12, paddingBottom: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ flex: 1 }}>
              <Text variant="title" accessibilityRole="header">
                {mealName}
              </Text>
              <Text variant="caption" tone="muted">
                {count ? `${count} besin eklendi` : 'Eklemek için besine dokunun'}
              </Text>
            </View>
            <IconButton icon="checkmark" label="Bitti" tone="primary" onPress={close} />
          </View>
          <Input icon="search" placeholder="Besin ara" value={query} onChangeText={setQuery} autoCorrect={false} accessibilityLabel="Besin ara" />
        </View>
        <FlatList
          data={results}
          keyExtractor={(f) => f.id}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: insets.bottom + 24 }}
          ListEmptyComponent={<EmptyState icon="search" title="Besin bulunamadı" body="Farklı bir ad deneyin ya da kütüphaneye ekleyin." />}
          renderItem={({ item }) => (
            <FoodRow
              food={item}
              warning={allergenHits(item, allergies).join(', ')}
              added={added[item.id]}
              onPress={() => {
                onPick(item);
                setAdded((a) => ({ ...a, [item.id]: (a[item.id] ?? 0) + 1 }));
              }}
            />
          )}
        />
      </View>
    </Modal>
  );
}
