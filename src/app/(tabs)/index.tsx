import { router, type Href } from 'expo-router';
import { View } from 'react-native';
import { useCan, useDashboard, useMe, useStaffMealLogs } from '@/features/queries';
import { CHANNEL, ago, greeting, longDate, time, untilLabel } from '@/lib/format';
import { useAppTheme } from '@/theme/theme';
import { palette, radius, tiles } from '@/theme/tokens';
import {
  Avatar,
  Card,
  EmptyState,
  ErrorState,
  Glass,
  Icon,
  IconButton,
  IconTile,
  ListRow,
  Pill,
  Pop,
  ProgressRing,
  ScalePressable,
  Screen,
  SectionHeader,
  Skeleton,
  Text,
  Tile,
  type IconName,
} from '@/ui';

const TOOLS: { icon: IconName; label: string; to: Href; needs: string }[] = [
  { icon: 'restaurant', label: 'Planlar', to: '/plan', needs: 'dietClinical' },
  { icon: 'camera', label: 'Öğünler', to: '/meal-logs', needs: 'dietClinical' },
  { icon: 'nutrition', label: 'Besinler', to: '/food', needs: 'dietClinical' },
  { icon: 'bar-chart', label: 'Raporlar', to: '/reports', needs: 'dietReports' },
];

const TOOL_COLORS = [tiles.violet, tiles.lime, tiles.peach, tiles.sky] as const;

function Tools() {
  const { colors } = useAppTheme();
  const can = useCan();
  const pending = (useStaffMealLogs().data ?? []).filter((l) => !l.rating).length;
  const tools = TOOLS.filter((t) => can(t.needs));
  if (!tools.length) return null;
  return (
    <View style={{ flexDirection: 'row' }}>
      {tools.map((t, i) => {
        const badge = t.to === '/meal-logs' ? pending : 0;
        const [bg, fg] = TOOL_COLORS[i]!;
        return (
          <ScalePressable key={t.label} onPress={() => router.push(t.to)} scaleTo={0.9} accessibilityLabel={badge ? `${t.label}, ${badge} yeni` : t.label} style={{ flex: 1, alignItems: 'center', gap: 8 }}>
            <Pop delay={250 + i * 70}>
              <View style={{ width: 62, height: 62, borderRadius: 31, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name={t.icon} size={26} color={fg} />
              </View>
              {badge ? (
                <View style={{ position: 'absolute', top: -2, right: -2, minWidth: 22, height: 22, borderRadius: 11, paddingHorizontal: 5, backgroundColor: colors.text, alignItems: 'center', justifyContent: 'center' }}>
                  <Text color={colors.bg} weight="bold" style={{ fontSize: 11, lineHeight: 14 }}>
                    {badge > 9 ? '9+' : badge}
                  </Text>
                </View>
              ) : null}
            </Pop>
            <Text variant="caption" weight="bold" numberOfLines={1}>
              {t.label}
            </Text>
          </ScalePressable>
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
            <Avatar name={me.data?.displayName ?? 'O D'} size={46} />
          </ScalePressable>
        </>
      }
      hero={
        <ScalePressable onPress={() => (next ? router.push(`/client/${next.clientId}`) : router.push('/consultation/new'))} scaleTo={0.97} accessibilityLabel={next ? `Sıradaki görüşme: ${next.clientName}, ${time(next.at)}` : 'Görüşme planla'}>
          <Glass style={{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 18 }}>
            <View style={{ flex: 1, gap: 3 }}>
              <Text variant="caption" color="rgba(255,255,255,0.85)" weight="semibold">
                {next ? `Sıradaki görüşme, ${untilLabel(next.at) === time(next.at) ? 'bugün' : untilLabel(next.at)}` : 'Sıradaki görüşme'}
              </Text>
              {isLoading ? (
                <Skeleton height={40} width="70%" />
              ) : next ? (
                <>
                  <Text variant="metric" color="#FFFFFF">
                    {time(next.at)}
                  </Text>
                  <Text variant="heading" color="#FFFFFF" numberOfLines={1}>
                    {next.clientName}
                  </Text>
                  <Text variant="caption" color="rgba(255,255,255,0.85)">
                    {CHANNEL[next.channel].label}, bugün {remaining} görüşme kaldı
                  </Text>
                </>
              ) : (
                <>
                  <Text variant="title" color="#FFFFFF">
                    Bugün başka görüşme yok
                  </Text>
                  <Text variant="caption" color="rgba(255,255,255,0.85)">
                    Yeni görüşme planlayın
                  </Text>
                </>
              )}
            </View>
            <View style={{ width: 54, height: 54, borderRadius: 27, backgroundColor: palette.lime, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name={next ? 'arrow-forward' : 'add'} size={26} color={palette.ink} />
            </View>
          </Glass>
        </ScalePressable>
      }
    >
      {isError && !data ? <ErrorState error={error} onRetry={refetch} /> : null}
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <ScalePressable onPress={() => router.push('/reports')} scaleTo={0.96} accessibilityLabel={`Ortalama hedef ilerlemesi yüzde ${data?.avgGoalProgressPct ?? 0}`} style={{ flex: 1.12, borderRadius: radius.xl, backgroundColor: tiles.violet[0], padding: 18, gap: 14, alignItems: 'center', justifyContent: 'space-between' }}>
          <Text variant="bodyStrong" weight="bold" color="#FFFFFF" style={{ alignSelf: 'flex-start' }}>
            Hedef ilerlemesi
          </Text>
          <ProgressRing onNavy value={data?.avgGoalProgressPct ?? null} size={128} />
          <Text variant="caption" weight="semibold" color="rgba(255,255,255,0.9)">
            {data?.activeClients ?? 0} danışan ortalaması
          </Text>
        </ScalePressable>
        <View style={{ flex: 1, gap: 12 }}>
          <Tile color="lime" icon="chatbubbles" label="Mesaj" value={data?.unreadMessages ?? 0} onPress={() => router.push('/(tabs)/messages')} />
          <Tile color="peach" icon="mail-unread" label="Talep" value={data?.openRequests ?? 0} onPress={() => router.push('/(tabs)/tasks')} />
        </View>
      </View>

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
