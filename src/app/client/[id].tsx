import { router, useLocalSearchParams } from 'expo-router';
import { Linking, View } from 'react-native';
import { PortalCard } from '@/features/PortalCard';
import { PlanCard } from '@/features/PlanCard';
import { useCan, useClientOverview } from '@/features/queries';
import { adherenceLabel, bmi, bmiLabel, CHANNEL, dayMonth, kg, PROGRAM_LABELS, time } from '@/lib/format';
import { useAppTheme } from '@/theme/theme';
import { palette, tiles } from '@/theme/tokens';
import type { IconName } from '@/ui/Icon';
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  CountUp,
  Glass,
  Icon,
  IconButton,
  IconTile,
  ListRow,
  Pill,
  ProgressRing,
  ScalePressable,
  Screen,
  SectionHeader,
  Skeleton,
  Text,
  TrendChart,
  type TileColor,
} from '@/ui';

function Action({ icon, label, color, onPress, badge }: { icon: IconName; label: string; color: TileColor; onPress: () => void; badge?: number }) {
  const { colors } = useAppTheme();
  const [bg, fg] = tiles[color];
  return (
    <ScalePressable onPress={onPress} scaleTo={0.9} accessibilityLabel={label} style={{ flex: 1, alignItems: 'center', gap: 8 }}>
      <View style={{ width: 62, height: 62, borderRadius: 31, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} size={26} color={fg} />
        {badge ? (
          <View style={{ position: 'absolute', top: -2, right: -2, minWidth: 22, height: 22, paddingHorizontal: 5, borderRadius: 11, backgroundColor: colors.text, alignItems: 'center', justifyContent: 'center' }}>
            <Text color={colors.bg} weight="bold" style={{ fontSize: 11, lineHeight: 14 }}>
              {badge}
            </Text>
          </View>
        ) : null}
      </View>
      <Text variant="caption" weight="bold" align="center">
        {label}
      </Text>
    </ScalePressable>
  );
}

export default function ClientDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const can = useCan();
  const { data, isLoading, isError, error, refetch, isRefetching } = useClientOverview(id);

  if (isError && !data)
    return (
      <Screen back>
        <ErrorState error={error} onRetry={refetch} />
      </Screen>
    );
  if (isLoading || !data)
    return (
      <Screen back>
        <Skeleton height={180} radius={28} />
        <Skeleton height={80} radius={28} />
        <Skeleton height={200} radius={28} />
      </Screen>
    );

  const c = data.client;
  const name = `${c.firstName} ${c.lastName}`;
  const b = bmi(c.currentWeightKg, c.heightCm);
  const bl = bmiLabel(b);
  const diff = Math.round((c.currentWeightKg - c.startWeightKg) * 10) / 10;
  const points = [...data.measurements].reverse().map((m) => ({ label: dayMonth(m.date), value: m.weightKg }));

  return (
    <Screen
      back
      title={name}
      subtitle={`${PROGRAM_LABELS[c.program]}${c.status === 'paused' ? ', duraklatıldı' : c.status === 'archived' ? ', arşivde' : ''}`}
      refreshing={isRefetching}
      onRefresh={refetch}
      right={c.phone ? <IconButton icon="call" label="Ara" onPress={() => Linking.openURL(`tel:${c.phone.replace(/\s/g, '')}`)} /> : null}
      hero={
        <>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 20 }}>
            <ProgressRing onNavy value={c.goalProgressPct ?? 0} size={124} />
            <View style={{ flex: 1 }}>
              <Text variant="caption" weight="semibold" color="rgba(255,255,255,0.8)">
                Güncel kilo
              </Text>
              <CountUp value={c.currentWeightKg} format={kg} variant="metric" color="#FFFFFF" style={{ fontSize: 50, lineHeight: 57 }} />
              <Text variant="bodyStrong" weight="bold" color={palette.lime}>
                {diff > 0 ? '+' : ''}
                {kg(diff)} kg
              </Text>
            </View>
          </View>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {[
              { label: 'Hedef', value: kg(c.targetWeightKg) },
              { label: 'Başlangıç', value: kg(c.startWeightKg) },
              { label: `BKİ, ${bl.label.toLocaleLowerCase('tr')}`, value: b.toLocaleString('tr-TR') },
            ].map((s) => (
              <Glass key={s.label} style={{ flex: 1, paddingHorizontal: 12, paddingVertical: 12, borderRadius: 20 }}>
                <Text variant="title" color="#FFFFFF">
                  {s.value}
                </Text>
                <Text variant="caption" color="rgba(255,255,255,0.85)" style={{ fontSize: 12 }}>
                  {s.label}
                </Text>
              </Glass>
            ))}
          </View>
        </>
      }
    >
      <View style={{ flexDirection: 'row', paddingVertical: 4 }}>
        <Action icon="scale" color="violet" label="Ölçüm ekle" onPress={() => router.push(`/measure/${c.id}`)} />
        <Action icon="chatbubbles" color="lime" label="Mesaj" badge={data.unreadMessages} onPress={() => router.push(`/chat/${c.id}`)} />
        <Action icon="checkbox" color="peach" label="Görev ver" onPress={() => router.push({ pathname: '/task/new', params: { clientId: c.id } })} />
        <Action icon="calendar" color="sky" label="Görüşme" onPress={() => router.push({ pathname: '/consultation/new', params: { clientId: c.id } })} />
      </View>

      <SectionHeader title="Kilo grafiği" />
      <Card style={{ gap: 12 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View>
            <Text variant="caption" tone="muted">
              Son {data.measurements.length} ölçüm
            </Text>
            <Text variant="title" style={{ marginTop: 2 }}>
              {diff <= 0 ? `${kg(Math.abs(diff))} kg verdi` : `${kg(diff)} kg aldı`}
            </Text>
          </View>
          <IconTile name={diff <= 0 ? 'trending-down' : 'trending-up'} tone="positive" size={40} />
        </View>
        <TrendChart points={points} target={c.targetWeightKg} />
      </Card>

      {can('dietClinical') ? (
        <>
          <SectionHeader
            title="Beslenme planı"
            action={data.activePlan ? 'Düzenle' : undefined}
            onAction={() => router.push({ pathname: '/plan/edit', params: { id: data.activePlan!.id } })}
          />
          {data.activePlan ? (
            <PlanCard plan={data.activePlan} />
          ) : (
            <Card style={{ gap: 12 }}>
              <Text tone="muted">Aktif plan yok. Hazır şablondan başlayıp besinleri düzenleyebilirsiniz.</Text>
              <Button label="Plan hazırla" icon="restaurant-outline" onPress={() => router.push({ pathname: '/plan/edit', params: { clientId: c.id } })} />
            </Card>
          )}
          <Card style={{ paddingVertical: 4 }}>
            <ListRow divider leading={<IconTile name="camera-outline" size={38} />} title="Öğün günlüğü" subtitle="Gönderdiği öğünler ve değerlendirmeniz" onPress={() => router.push({ pathname: '/meal-logs', params: { clientId: c.id } })} />
            <ListRow divider leading={<IconTile name="flask-outline" size={38} />} title="Tahliller" subtitle="Kan değerleri, HOMA-IR, TG/HDL" onPress={() => router.push(`/lab/${c.id}`)} />
            <ListRow leading={<IconTile name="document-text-outline" size={38} />} title="Tüm planlar" subtitle="Taslak ve önceki planlar" onPress={() => router.push({ pathname: '/plan', params: { clientId: c.id } })} />
          </Card>
        </>
      ) : null}

      <SectionHeader title="Görüşmeler" action="Planla" onAction={() => router.push({ pathname: '/consultation/new', params: { clientId: c.id } })} />
      <Card style={{ paddingVertical: 6 }}>
        {data.nextConsultation ? (
          <ListRow
            highlight
            leading={<IconTile name={CHANNEL[data.nextConsultation.channel].icon} tone="positive" size={38} />}
            title={`${dayMonth(data.nextConsultation.at)} · ${time(data.nextConsultation.at)}`}
            subtitle={`${CHANNEL[data.nextConsultation.channel].label} · ${data.nextConsultation.durationMin} dk`}
            trailing={<Pill label="Yaklaşan" tone="positive" />}
          />
        ) : null}
        {data.recentConsultations.slice(0, 4).map((k, i, arr) => (
          <ListRow
            key={k.id}
            divider={i < arr.length - 1}
            leading={<IconTile name={CHANNEL[k.channel].icon} tone={k.status === 'cancelled' ? 'neutral' : CHANNEL[k.channel].tone} size={38} />}
            title={`${dayMonth(k.at)} · ${time(k.at)}`}
            subtitle={k.notes || CHANNEL[k.channel].label}
            trailing={k.status === 'done' ? <Pill label={k.adherence != null ? `Uyum ${adherenceLabel(k.adherence)}` : 'Yapıldı'} tone="positive" /> : k.status === 'cancelled' ? <Pill label="İptal" /> : null}
          />
        ))}
        {!data.nextConsultation && !data.recentConsultations.length ? <EmptyState icon="calendar-outline" title="Görüşme kaydı yok" /> : null}
      </Card>

      {(c.conditions?.length || c.allergies?.length) ? (
        <>
          <SectionHeader title="Sağlık bilgileri" />
          <Card style={{ gap: 12 }}>
            {c.conditions?.length ? (
              <View style={{ gap: 8 }}>
                <Text variant="caption" tone="muted" weight="semibold">
                  Tanılar
                </Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                  {c.conditions.map((x) => (
                    <Pill key={x} label={x} tone="info" />
                  ))}
                </View>
              </View>
            ) : null}
            {c.allergies?.length ? (
              <View style={{ gap: 8 }}>
                <Text variant="caption" tone="muted" weight="semibold">
                  Alerjiler
                </Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                  {c.allergies.map((x) => (
                    <Pill key={x} label={x} tone="danger" icon="alert-circle-outline" />
                  ))}
                </View>
              </View>
            ) : null}
          </Card>
        </>
      ) : null}

      <SectionHeader title="Portal erişimi" />
      <PortalCard client={c} />

      <SectionHeader title="İletişim" />
      <Card style={{ paddingVertical: 6 }}>
        <ListRow divider leading={<IconTile name="call-outline" tone="positive" size={38} />} title={c.phone || '—'} subtitle="Telefon" onPress={c.phone ? () => Linking.openURL(`tel:${c.phone.replace(/\s/g, '')}`) : undefined} />
        <ListRow leading={<IconTile name="mail-outline" tone="info" size={38} />} title={c.email || '—'} subtitle="E-posta" onPress={c.email ? () => Linking.openURL(`mailto:${c.email}`) : undefined} />
      </Card>
    </Screen>
  );
}
