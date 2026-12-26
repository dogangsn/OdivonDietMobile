import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { LAB_FIELDS } from '@/domain/labFields';
import { atherogenicIndex, homaIr } from '@/domain/nutrition';
import { useCan, useClientOverview, useLibrary } from '@/features/queries';
import { useAppTheme } from '@/theme/theme';
import type { Tone } from '@/theme/tokens';
import { Button, Card, EmptyState, ErrorState, IconButton, Pill, Screen, Skeleton, Text } from '@/ui';

const fullDate = (iso: string) => new Date(iso).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });

function Index({ name, value, label, tone, advice }: { name: string; value: number | null; label: string; tone: Tone; advice: string }) {
  if (value === null) return null;
  return (
    <Card style={{ gap: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
        <Text variant="heading">{name}</Text>
        <Text variant="title" weight="extrabold">
          {value.toLocaleString('tr-TR')}
        </Text>
      </View>
      <Pill label={label} tone={tone} />
      <Text variant="caption" tone="muted">
        {advice}
      </Text>
    </Card>
  );
}

export default function ClientLabs() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useAppTheme();
  const can = useCan();
  const library = useLibrary();
  const client = useClientOverview(id).data?.client;
  const panels = (library.data?.labs ?? []).filter((l) => l.clientId === id).sort((a, b) => b.date.localeCompare(a.date));
  const latest = panels[0];
  const homa = homaIr(latest?.fastingGlucoseMgDl, latest?.fastingInsulinUiuMl);
  const tgHdl = atherogenicIndex(latest?.triglyceridesMgDl, latest?.hdlMgDl);
  const add = () => router.push({ pathname: '/lab/new', params: { clientId: id } });

  return (
    <Screen
      back
      title="Tahliller"
      subtitle={client ? `${client.firstName} ${client.lastName}` : undefined}
      refreshing={library.isRefetching}
      onRefresh={library.refetch}
      right={can('dietClinical', 'create') ? <IconButton icon="add" label="Tahlil ekle" tone="primary" onPress={add} /> : null}
    >
      {library.isLoading ? (
        <Skeleton height={260} radius={20} />
      ) : library.isError ? (
        <ErrorState error={library.error} onRetry={library.refetch} />
      ) : !latest ? (
        <View style={{ alignItems: 'center' }}>
          <EmptyState icon="flask-outline" title="Tahlil kaydı yok" body="Kan değerlerini girin, HOMA-IR ve TG/HDL oranı kendiliğinden hesaplansın." />
          {can('dietClinical', 'create') ? <Button label="Tahlil ekle" icon="add" onPress={add} /> : null}
        </View>
      ) : (
        <>
          <Index name="HOMA-IR" value={homa.value} label={homa.label} tone={homa.tone} advice={homa.recommendation} />
          <Index name="TG/HDL oranı" value={tgHdl.ratio} label={tgHdl.label} tone={tgHdl.tone} advice={tgHdl.recommendation} />
          {panels.map((panel) => {
            const filled = LAB_FIELDS.filter((f) => panel[f.key] !== null && panel[f.key] !== undefined);
            return (
              <Card key={panel.id} style={{ gap: 4 }}>
                <Text variant="heading" style={{ marginBottom: 4 }}>
                  {fullDate(panel.date)}
                </Text>
                {filled.map((f, i) => (
                  <View key={f.key} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 9, borderTopWidth: i ? 1 : 0, borderTopColor: colors.border }}>
                    <Text tone="muted">{f.label}</Text>
                    <Text variant="bodyStrong">
                      {panel[f.key]!.toLocaleString('tr-TR')} <Text variant="caption" tone="muted">{f.unit}</Text>
                    </Text>
                  </View>
                ))}
                {panel.note ? (
                  <Text variant="caption" tone="muted">
                    {panel.note}
                  </Text>
                ) : null}
              </Card>
            );
          })}
        </>
      )}
    </Screen>
  );
}
