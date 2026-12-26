import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import type { Plan } from '@/api/types';
import { useCan, useClients, usePlans } from '@/features/queries';
import { dayMonth } from '@/lib/format';
import type { Tone } from '@/theme/tokens';
import { Button, Card, EmptyState, ErrorState, IconButton, MacroBar, Pill, Screen, Segmented, Skeleton, Text } from '@/ui';

const STATUS: Record<Plan['status'], { label: string; tone: Tone }> = {
  active: { label: 'Aktif', tone: 'positive' },
  draft: { label: 'Taslak', tone: 'warning' },
  completed: { label: 'Tamamlandı', tone: 'neutral' },
};

export default function Plans() {
  const { clientId } = useLocalSearchParams<{ clientId?: string }>();
  const plans = usePlans(clientId);
  const clients = useClients();
  const can = useCan();
  const [status, setStatus] = useState<Plan['status']>('active');
  const names = new Map((clients.data ?? []).map((c) => [c.id, `${c.firstName} ${c.lastName}`]));
  const all = plans.data ?? [];
  // One client's history is short enough to show whole.
  const shown = clientId ? all : all.filter((p) => p.status === status);
  const create = () => router.push({ pathname: '/plan/edit', params: clientId ? { clientId } : {} });

  return (
    <Screen
      back
      title={clientId ? `${names.get(clientId) ?? 'Danışan'} planları` : 'Beslenme planları'}
      refreshing={plans.isRefetching}
      onRefresh={plans.refetch}
      right={can('dietClinical', 'create') ? <IconButton icon="add" label="Plan hazırla" tone="primary" onPress={create} /> : null}
    >
      {clientId ? null : (
        <Segmented value={status} onChange={setStatus} options={(Object.keys(STATUS) as Plan['status'][]).map((value) => ({ value, label: STATUS[value].label, count: all.filter((p) => p.status === value).length }))} />
      )}
      {plans.isLoading ? (
        [0, 1, 2].map((i) => <Skeleton key={i} height={120} radius={20} />)
      ) : plans.isError ? (
        <ErrorState error={plans.error} onRetry={plans.refetch} />
      ) : shown.length ? (
        shown.map((p) => (
          <Card key={p.id} onPress={() => router.push({ pathname: '/plan/edit', params: { id: p.id } })} accessibilityLabel={`${p.title}, ${names.get(p.clientId) ?? ''}`} style={{ gap: 12 }}>
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <View style={{ flex: 1, gap: 2 }}>
                <Text variant="heading" numberOfLines={1}>
                  {clientId ? p.title : (names.get(p.clientId) ?? 'Danışan')}
                </Text>
                <Text variant="caption" tone="muted" numberOfLines={1}>
                  {clientId ? '' : `${p.title}, `}
                  {dayMonth(p.startDate)} – {dayMonth(p.endDate)}
                </Text>
              </View>
              <View style={{ alignItems: 'flex-end', gap: 4 }}>
                <Text variant="bodyStrong" weight="bold">
                  {p.kcal.toLocaleString('tr-TR')} kcal
                </Text>
                {clientId ? <Pill {...STATUS[p.status]} /> : null}
              </View>
            </View>
            <MacroBar protein={p.proteinPct} carb={p.carbPct} fat={p.fatPct} />
          </Card>
        ))
      ) : (
        <View style={{ alignItems: 'center' }}>
          <EmptyState icon="restaurant-outline" title={clientId ? 'Henüz plan yok' : `${STATUS[status].label} plan yok`} body="Şablondan başlayıp besinleri düzenleyerek dakikalar içinde plan hazırlayın." />
          {can('dietClinical', 'create') ? <Button label="Plan hazırla" icon="add" onPress={create} /> : null}
        </View>
      )}
    </Screen>
  );
}
