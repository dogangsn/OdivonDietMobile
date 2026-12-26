import { router, type Href } from 'expo-router';
import { View } from 'react-native';
import { useCan, useDashboard, useMe, useStaffMealLogs } from '@/features/queries';
import { CHANNEL, ago, greeting, longDate, time, untilLabel } from '@/lib/format';
import { useAppTheme } from '@/theme/theme';
import {
  Avatar,
  Card,
  EmptyState,
  ErrorState,
  HeroPanel,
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
  type IconName,
} from '@/ui';

const TOOLS: { icon: IconName; label: string; to: Href; needs: string }[] = [
  { icon: 'restaurant-outline', label: 'Planlar', to: '/plan', needs: 'dietClinical' },
  { icon: 'camera-outline', label: 'Öğünler', to: '/meal-logs', needs: 'dietClinical' },
  { icon: 'nutrition-outline', label: 'Besinler', to: '/food', needs: 'dietClinical' },
  { icon: 'bar-chart-outline', label: 'Raporlar', to: '/reports', needs: 'dietReports' },
];

function Stat({ value, label, onPress, first }: { value: number | undefined; label: string; onPress: () => void; first?: boolean }) {
  const { colors } = useAppTheme();
  return (
    <ScalePressable onPress={onPress} accessibilityLabel={`${label}: ${value ?? 'yükleniyor'}`} style={{ flex: 1, alignItems: 'center', gap: 2, borderLeftWidth: first ? 0 : 1, borderLeftColor: colors.border }}>
      <Text variant="title" weight="extrabold" style={{ fontSize: 22 }}>
        {value ?? '–'}
      </Text>
      <Text variant="caption" tone="muted" style={{ fontSize: 12 }}>
        {label}
      </Text>
    </ScalePressable>
  );
}

function Tools() {
  const { colors } = useAppTheme();
  const can = useCan();
  const pending = (useStaffMealLogs().data ?? []).filter((l) => !l.rating).length;
  const tools = TOOLS.filter((t) => can(t.needs));
  if (!tools.length) return null;
  return (
    <View style={{ flexDirection: 'row', gap: 10 }}>
      {tools.map((t) => {
        const badge = t.to === '/meal-logs' ? pending : 0;
        return (
          <Card key={t.label} onPress={() => router.push(t.to)} accessibilityLabel={badge ? `${t.label}, ${badge} yeni` : t.label} style={{ flex: 1, alignItems: 'center', gap: 6, paddingVertical: 14, paddingHorizontal: 4 }}>
            <Icon name={t.icon} size={24} color={colors.primaryText} />
            <Text variant="caption" weight="semibold" numberOfLines={1}>
              {t.label}
            </Text>
            {badge ? (
              <View style={{ position: 'absolute', top: 8, right: 14, minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 4, backgroundColor: colors.danger, alignItems: 'center', justifyContent: 'center' }}>
                <Text color="#FFF" weight="bold" style={{ fontSize: 10, lineHeight: 12 }}>
                  {badge > 9 ? '9+' : badge}
                </Text>
              </View>
            ) : null}
          </Card>
        );
      })}
    </View>
  );
}

export default function Today() {
  const { colors } = useAppTheme();
  const me = useMe();
  const { data, isLoading, isError, error, refetch, isRefetching } = useDashboard();
  const firstName = (me.data?.displayName ?? '').replace(/^Dyt\.\s*/, '').split(' ')[0];
  const next = data?.nextConsultation;
  const remaining = data?.todayConsultations.filter((c) => c.status === 'scheduled').length ?? 0;
  const nowIso = new Date().toISOString();

  return (
    <Screen
      tabBar
      eyebrow={longDate()}
      title={firstName ? `${greeting()}, ${firstName}` : greeting()}
      refreshing={isRefetching}
      onRefresh={refetch}
      right={
        <>
          <IconButton icon="calendar-outline" label="Takvim" onPress={() => router.push('/calendar')} />
          <ScalePressable onPress={() => router.push('/profile')} accessibilityLabel="Profil ve ayarlar">
            <Avatar name={me.data?.displayName ?? 'O D'} size={42} />
          </ScalePressable>
        </>
      }
    >
      {isError && !data ? <ErrorState error={error} onRetry={refetch} /> : null}
      <ScalePressable onPress={() => (next ? router.push(`/client/${next.clientId}`) : router.push('/consultation/new'))} scaleTo={0.985} accessibilityLabel={next ? `Sıradaki görüşme: ${next.clientName}, ${time(next.at)}` : 'Görüşme planla'}>
        <HeroPanel>
          <Text variant="caption" color="rgba(255,255,255,0.75)" weight="semibold">
            {next ? `Sıradaki görüşme, ${untilLabel(next.at) === time(next.at) ? 'bugün' : untilLabel(next.at)}` : 'Sıradaki görüşme'}
          </Text>
          {isLoading ? (
            <View style={{ gap: 8 }}>
              <Skeleton height={28} width="60%" />
              <Skeleton height={16} width="40%" />
            </View>
          ) : next ? (
            <>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 12 }}>
                <Text variant="metric" color="#FFFFFF">
                  {time(next.at)}
                </Text>
                <Text variant="title" color="#FFFFFF" numberOfLines={1} style={{ flex: 1 }}>
                  {next.clientName}
                </Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Icon name={CHANNEL[next.channel].icon} size={15} color="rgba(255,255,255,0.8)" />
                <Text variant="caption" color="rgba(255,255,255,0.8)">
                  {CHANNEL[next.channel].label}, bugün {remaining} görüşme kaldı
                </Text>
              </View>
            </>
          ) : (
            <View style={{ gap: 4 }}>
              <Text variant="title" color="#FFFFFF">
                Bugün için planlı görüşme kalmadı
              </Text>
              <Text color="rgba(255,255,255,0.8)">Yeni bir görüşme planlamak için dokunun.</Text>
            </View>
          )}
        </HeroPanel>
      </ScalePressable>

      <Card style={{ flexDirection: 'row', paddingHorizontal: 6 }}>
        <Stat first value={data?.activeClients} label="Danışan" onPress={() => router.push('/(tabs)/clients')} />
        <Stat value={data?.unreadMessages} label="Mesaj" onPress={() => router.push('/(tabs)/messages')} />
        <Stat value={data?.openRequests} label="Talep" onPress={() => router.push('/(tabs)/tasks')} />
        <Stat value={data?.openTasks} label="Görev" onPress={() => router.push('/(tabs)/tasks')} />
      </Card>

      <Tools />

      <SectionHeader title="Bugünkü program" action="Takvim" onAction={() => router.push('/calendar')} />
      <Card style={{ paddingVertical: 6 }}>
        {isLoading ? (
          <View style={{ gap: 12, paddingVertical: 12 }}>
            <Skeleton height={44} />
            <Skeleton height={44} />
          </View>
        ) : data && data.todayConsultations.length ? (
          data.todayConsultations.map((c, i) => {
            const isNext = next?.id === c.id;
            const done = c.status === 'done';
            const past = c.at < nowIso && !done;
            return (
              <View key={c.id} style={{ flexDirection: 'row', gap: 12 }}>
                <View style={{ alignItems: 'center', width: 46, paddingTop: 14 }}>
                  <Text variant="caption" weight="bold" color={isNext ? colors.positive : done ? colors.textSubtle : colors.text}>
                    {time(c.at)}
                  </Text>
                  {i < data.todayConsultations.length - 1 ? <View style={{ flex: 1, width: 2, borderRadius: 1, backgroundColor: colors.border, marginTop: 6 }} /> : null}
                </View>
                <View style={{ flex: 1, marginVertical: 4 }}>
                  <ListRow
                    highlight={isNext}
                    onPress={() => router.push(`/client/${c.clientId}`)}
                    leading={<Avatar name={c.clientName} size={38} />}
                    title={c.clientName}
                    subtitle={CHANNEL[c.channel].label}
                    trailing={done ? <Pill label="Tamamlandı" tone="positive" icon="checkmark" /> : isNext ? <Pill label="Sıradaki" tone="positive" /> : past ? <Pill label="Bekliyor" tone="warning" /> : null}
                    chevron={false}
                  />
                </View>
              </View>
            );
          })
        ) : (
          <EmptyState icon="calendar-outline" title="Bugün görüşme yok" body="Yeni bir görüşme planlamak için + butonunu kullanın." />
        )}
      </Card>

      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
        <ProgressRing value={data?.avgGoalProgressPct ?? null} size={76} />
        <View style={{ flex: 1, gap: 3 }}>
          <Text variant="heading">Ortalama hedef ilerlemesi</Text>
          <Text variant="caption" tone="muted">
            Aktif danışanların başlangıç kilosundan hedefe aldığı yol. Bu ay {data?.newClientsThisMonth ?? 0} yeni danışan.
          </Text>
        </View>
      </Card>

      {data && data.attentionClients.length ? (
        <>
          <SectionHeader title="İlgilenmeniz gerekenler" />
          <Card style={{ paddingVertical: 6 }}>
            {data.attentionClients.slice(0, 4).map((c, i, arr) => (
              <ListRow
                key={c.id}
                divider={i < arr.length - 1}
                onPress={() => router.push(`/client/${c.id}`)}
                leading={<IconTile name="scale-outline" tone="warning" size={38} />}
                title={c.name}
                subtitle={c.lastMeasuredAt ? `Son ölçüm ${ago(c.lastMeasuredAt)}` : 'Henüz ölçüm yok'}
                trailing={<Pill label="Ölçüm al" tone="warning" />}
              />
            ))}
          </Card>
        </>
      ) : null}
    </Screen>
  );
}
