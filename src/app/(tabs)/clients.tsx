import { router } from 'expo-router';
import { useDeferredValue, useState } from 'react';
import { View } from 'react-native';
import { useClients } from '@/features/queries';
import { kg, PROGRAM_LABELS } from '@/lib/format';
import { Avatar, Card, Chips, EmptyState, IconButton, Input, Pill, ProgressRing, Screen, Skeleton, Text } from '@/ui';

const FILTERS = [
  { value: '', label: 'Tümü' },
  { value: 'active', label: 'Aktif' },
  { value: 'paused', label: 'Duraklatıldı' },
  { value: 'archived', label: 'Arşiv' },
] as const;

export default function Clients() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<(typeof FILTERS)[number]['value']>('');
  const deferred = useDeferredValue(search);
  const { data, isLoading, refetch, isRefetching } = useClients(deferred, status || undefined);

  return (
    <Screen
      tabBar
      title="Danışanlar"
      subtitle={data ? `${data.length} danışan` : ' '}
      refreshing={isRefetching}
      onRefresh={refetch}
      right={<IconButton icon="person-add-outline" label="Yeni danışan" tone="primary" onPress={() => router.push('/client/new')} />}
    >
      <Input icon="search" placeholder="İsim veya telefon ara" value={search} onChangeText={setSearch} autoCorrect={false} clearButtonMode="while-editing" />
      <Chips scroll value={status} options={FILTERS} onChange={setStatus} />
      {isLoading ? (
        <View style={{ gap: 12 }}>
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} height={128} radius={28} />
          ))}
        </View>
      ) : data && data.length ? (
        data.map((c) => {
          const name = `${c.firstName} ${c.lastName}`;
          const diff = Math.round((c.currentWeightKg - c.startWeightKg) * 10) / 10;
          return (
            <Card key={c.id} onPress={() => router.push(`/client/${c.id}`)} style={{ gap: 14 }} accessibilityLabel={name}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
                <Avatar name={name} size={56} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Text variant="heading" numberOfLines={1}>
                    {name}
                  </Text>
                  <Text variant="caption" tone="muted" numberOfLines={1}>
                    {PROGRAM_LABELS[c.program]}
                  </Text>
                </View>
                {c.status !== 'active' ? <Pill label={c.status === 'paused' ? 'Duraklatıldı' : 'Arşiv'} tone="neutral" /> : <ProgressRing value={c.goalProgressPct ?? 0} size={62} />}
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Text variant="title">
                  {kg(c.currentWeightKg)} <Text variant="caption" tone="muted">kg</Text>
                </Text>
                {diff ? <Pill label={`${diff > 0 ? '+' : ''}${kg(diff)} kg`} tone={diff < 0 ? 'positive' : 'info'} /> : null}
                <Text variant="caption" tone="muted" align="right" style={{ flex: 1 }}>
                  Hedef {kg(c.targetWeightKg)} kg
                </Text>
              </View>
            </Card>
          );
        })
      ) : (
        <EmptyState icon="people-outline" title={search ? 'Sonuç bulunamadı' : 'Henüz danışan yok'} body={search ? 'Farklı bir isim deneyin.' : 'Sağ üstteki butonla ilk danışanınızı ekleyin.'} />
      )}
    </Screen>
  );
}
