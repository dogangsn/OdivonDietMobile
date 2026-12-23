import { router } from 'expo-router';
import { View } from 'react-native';
import { useMemberRequests } from '@/features/memberQueries';
import { dayMonth, REQUEST_STATUS, REQUEST_TYPE } from '@/lib/format';
import { useAppTheme } from '@/theme/theme';
import { Button, Card, EmptyState, ErrorState, IconTile, Pill, Screen, Skeleton, Text } from '@/ui';

/** The client's requests and the dietitian's answers (web portal "Taleplerim"). */
export default function MyRequests() {
  const { colors } = useAppTheme();
  const { data, isLoading, isError, error, refetch, isRefetching } = useMemberRequests();
  const items = [...(data ?? [])].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return (
    <Screen back title="Taleplerim" refreshing={isRefetching} onRefresh={refetch}>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}>
          <Button label="Randevu iste" icon="calendar-outline" full onPress={() => router.push({ pathname: '/my-requests/new', params: { type: 'appointment' } })} />
        </View>
        <View style={{ flex: 1 }}>
          <Button label="Yeni talep" variant="secondary" icon="add" full onPress={() => router.push('/my-requests/new')} />
        </View>
      </View>
      {isLoading ? (
        <Skeleton height={140} radius={20} />
      ) : isError ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : items.length ? (
        items.map((r) => (
          <Card key={r.id} style={{ gap: 10 }}>
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <IconTile name={REQUEST_TYPE[r.type].icon} size={40} />
              <View style={{ flex: 1, gap: 2 }}>
                <Text variant="bodyStrong">{r.subject}</Text>
                <Text variant="caption" tone="muted">
                  {REQUEST_TYPE[r.type].label}, {dayMonth(r.createdAt)}
                </Text>
              </View>
              <Pill label={REQUEST_STATUS[r.status].label} tone={REQUEST_STATUS[r.status].tone} />
            </View>
            {r.preferredDate ? (
              <Text variant="caption" tone="muted">
                İstediğiniz zaman: {dayMonth(r.preferredDate)} {r.preferredTime ?? ''}
              </Text>
            ) : null}
            {r.detail ? <Text>{r.detail}</Text> : null}
            {r.response ? (
              <View style={{ backgroundColor: colors.primarySoft, borderRadius: 12, padding: 12, gap: 4 }}>
                <Text variant="caption" weight="bold" color={colors.primaryText}>
                  Diyetisyeninizin yanıtı
                </Text>
                <Text>{r.response}</Text>
              </View>
            ) : null}
          </Card>
        ))
      ) : (
        <EmptyState icon="file-tray-outline" title="Henüz talebiniz yok" body="Oluşturduğunuz taleplerin durumunu buradan izlersiniz." />
      )}
    </Screen>
  );
}
