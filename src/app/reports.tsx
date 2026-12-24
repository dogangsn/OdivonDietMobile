import { router } from 'expo-router';
import { View } from 'react-native';
import { useClients, useConsultations } from '@/features/queries';
import { adherenceLabel, kg, PROGRAM_LABELS } from '@/lib/format';
import { useAppTheme } from '@/theme/theme';
import { palette } from '@/theme/tokens';
import { Avatar, Card, EmptyState, CountUp, ErrorState, ProgressBar, ProgressRing, Screen, SectionHeader, Skeleton, Text } from '@/ui';

/** Progress of every active client, best first (web panel "Raporlar"). */
export default function Reports() {
  const { colors } = useAppTheme();
  const clients = useClients(undefined, 'active');
  const consultations = useConsultations();

  const rows = (clients.data ?? [])
    .map((c) => {
      const change = Math.round((c.currentWeightKg - c.startWeightKg) * 10) / 10;
      const wantsLoss = c.targetWeightKg < c.startWeightKg;
      const done = (consultations.data ?? []).filter((k) => k.clientId === c.id && k.status === 'done');
      const lastScore = done.filter((k) => k.adherence != null).sort((a, b) => b.at.localeCompare(a.at))[0]?.adherence ?? null;
      return { c, change, good: wantsLoss ? change <= 0 : change >= 0, sessions: done.length, lastScore };
    })
    .sort((a, b) => (b.c.goalProgressPct ?? 0) - (a.c.goalProgressPct ?? 0));
  const lost = rows.reduce((s, r) => s + Math.max(0, -r.change), 0);
  const withGoal = rows.filter((r) => r.c.goalProgressPct !== null);
  const average = withGoal.length ? Math.round(withGoal.reduce((s, r) => s + r.c.goalProgressPct!, 0) / withGoal.length) : null;
  const reached = withGoal.filter((r) => r.c.goalProgressPct! >= 100).length;

  return (
    <Screen
      back
      title="Raporlar"
      hero={
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 18 }}>
          <View style={{ flex: 1 }}>
            <Text variant="bodyStrong" color="rgba(255,255,255,0.85)">
              Danışanlarınız toplam
            </Text>
            <CountUp value={lost} format={kg} variant="metric" color="#FFFFFF" style={{ fontSize: 58, lineHeight: 66 }} />
            <Text variant="bodyStrong" weight="bold" color={palette.lime}>
              kilo verdi
            </Text>
            <Text variant="caption" color="rgba(255,255,255,0.85)" style={{ marginTop: 6 }}>
              {rows.length} aktif danışan, {reached} hedefe ulaştı
            </Text>
          </View>
          <ProgressRing onNavy value={average} size={124} />
        </View>
      }
      refreshing={clients.isRefetching}
      onRefresh={() => {
        clients.refetch();
        consultations.refetch();
      }}
    >
      {clients.isLoading ? (
        <>
          <Skeleton height={130} radius={28} />
          <Skeleton height={320} radius={28} />
        </>
      ) : clients.isError ? (
        <ErrorState error={clients.error} onRetry={clients.refetch} />
      ) : !rows.length ? (
        <EmptyState icon="bar-chart-outline" title="Aktif danışan yok" body="Danışan ekledikçe ilerlemeleri burada görünür." />
      ) : (
        <>
          <SectionHeader title="Danışan ilerlemesi" />
          <Card style={{ paddingVertical: 4 }}>
            {rows.map((r, i) => {
              const name = `${r.c.firstName} ${r.c.lastName}`;
              return (
                <View key={r.c.id} style={{ flexDirection: 'row', gap: 12, paddingVertical: 14, borderTopWidth: i ? 1 : 0, borderTopColor: colors.border }}>
                  <Avatar name={name} size={40} />
                  <View style={{ flex: 1, gap: 6 }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                      <Text variant="bodyStrong" numberOfLines={1} style={{ flex: 1 }} accessibilityRole="link" onPress={() => router.push(`/client/${r.c.id}`)}>
                        {name}
                      </Text>
                      <Text variant="bodyStrong" weight="bold" color={r.good ? colors.positive : colors.warning}>
                        {r.change > 0 ? '+' : ''}
                        {kg(r.change)} kg
                      </Text>
                    </View>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                      <View style={{ flex: 1 }}>
                        <ProgressBar value={r.c.goalProgressPct ?? 0} />
                      </View>
                      <Text variant="caption" weight="bold">
                        %{r.c.goalProgressPct ?? 0}
                      </Text>
                    </View>
                    <Text variant="caption" tone="muted">
                      {PROGRAM_LABELS[r.c.program]}
                      {r.sessions ? `, ${r.sessions} görüşme` : ''}
                      {r.lastScore !== null ? `, son uyum ${adherenceLabel(r.lastScore)}` : ''}
                    </Text>
                  </View>
                </View>
              );
            })}
          </Card>
        </>
      )}
    </Screen>
  );
}
