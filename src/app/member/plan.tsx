import { View } from 'react-native';
import { useMemberPlans } from '@/features/memberQueries';
import { dayMonth } from '@/lib/format';
import { useAppTheme } from '@/theme/theme';
import { Card, EmptyState, Pill, Screen, SectionHeader, Skeleton, Text } from '@/ui';

export default function MemberPlan() {
  const { colors } = useAppTheme();
  const { data, isLoading, refetch, isRefetching } = useMemberPlans();
  const plans = data ?? [];
  const active = plans.find((p) => p.status === 'active') ?? plans[0];
  const meals = [...(active?.meals ?? [])].sort((a, b) => a.time.localeCompare(b.time));

  return (
    <Screen tabBar eyebrow="Beslenme planım" title={active?.title ?? 'Planım'} refreshing={isRefetching} onRefresh={refetch}>
      {isLoading ? (
        <View style={{ gap: 12 }}>
          <Skeleton height={90} />
          <Skeleton height={90} />
        </View>
      ) : !active ? (
        <EmptyState icon="restaurant-outline" title="Henüz planınız yok" body="Diyetisyeniniz planınızı hazırladığında burada görünecek." />
      ) : (
        <>
          <Card style={{ gap: 8 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <Pill label={active.status === 'active' ? 'Aktif' : active.status === 'completed' ? 'Tamamlandı' : 'Taslak'} tone={active.status === 'active' ? 'positive' : 'neutral'} />
              <Text variant="caption" tone="muted">
                {dayMonth(active.startDate)} – {dayMonth(active.endDate)}
              </Text>
            </View>
            <Text variant="metric">{active.kcal.toLocaleString('tr-TR')} kcal</Text>
            <Text variant="caption" tone="muted">
              Protein %{active.proteinPct} · Karbonhidrat %{active.carbPct} · Yağ %{active.fatPct}
            </Text>
            {active.notes ? <Text style={{ marginTop: 4 }}>{active.notes}</Text> : null}
          </Card>

          <SectionHeader title="Öğünler" />
          {meals.map((m, i) => (
            <Card key={`${m.time}-${i}`} style={{ flexDirection: 'row', gap: 14 }}>
              <View style={{ width: 56, alignItems: 'center', paddingTop: 2 }}>
                <Text variant="bodyStrong" color={colors.primaryText}>
                  {m.time}
                </Text>
              </View>
              <View style={{ flex: 1, gap: 4 }}>
                <Text variant="bodyStrong">{m.name}</Text>
                <Text variant="caption" tone="muted">
                  {m.kcal} kcal{m.proteinG ? ` · P ${m.proteinG} g` : ''}{m.carbG ? ` · K ${m.carbG} g` : ''}{m.fatG ? ` · Y ${m.fatG} g` : ''}
                </Text>
                {m.note ? <Text>{m.note}</Text> : null}
              </View>
            </Card>
          ))}
          <Text variant="caption" tone="subtle" align="center">
            Bir besini yiyemiyorsanız eşdeğerini danışan portalından seçebilir ya da diyetisyeninize yazabilirsiniz.
          </Text>
        </>
      )}
    </Screen>
  );
}
