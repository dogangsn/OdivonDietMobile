import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { MEAL_RATING_LABELS, MEAL_RATING_TONES, MEAL_SLOT_LABELS, type MealRating, type StaffMealLog } from '@/api/member';
import { useCan, useClients, useReviewMealLog, useStaffMealLogs } from '@/features/queries';
import { dayMonth } from '@/lib/format';
import { useAppTheme } from '@/theme/theme';
import { Avatar, Button, Card, Chips, EmptyState, ErrorState, Input, Pill, ScalePressable, Screen, Segmented, Skeleton, Text } from '@/ui';

const RATINGS = (Object.keys(MEAL_RATING_LABELS) as MealRating[]).map((value) => ({ value, label: MEAL_RATING_LABELS[value] }));

/** Client meal photos and notes, with the dietitian's rating. */
export default function MealLogs() {
  const { clientId } = useLocalSearchParams<{ clientId?: string }>();
  const logs = useStaffMealLogs(clientId);
  const clients = useClients();
  const [tab, setTab] = useState<'pending' | 'done'>('pending');
  const names = new Map((clients.data ?? []).map((c) => [c.id, `${c.firstName} ${c.lastName}`]));
  const all = logs.data ?? [];
  const pending = all.filter((l) => !l.rating);
  const shown = tab === 'pending' ? pending : all.filter((l) => l.rating);

  return (
    <Screen back title="Öğün günlüğü" subtitle={clientId ? names.get(clientId) : 'Danışanlarınızın gönderdiği öğünler'} refreshing={logs.isRefetching} onRefresh={logs.refetch}>
      <Segmented value={tab} onChange={setTab} options={[{ value: 'pending', label: 'Bekleyen', count: pending.length }, { value: 'done', label: 'Değerlendirilen' }]} />
      {logs.isLoading ? (
        [0, 1].map((i) => <Skeleton key={i} height={200} radius={20} />)
      ) : logs.isError ? (
        <ErrorState error={logs.error} onRetry={logs.refetch} />
      ) : shown.length ? (
        shown.map((l) => <LogCard key={l.id} log={l} clientName={names.get(l.clientId) ?? 'Danışan'} />)
      ) : (
        <EmptyState icon="camera-outline" title={tab === 'pending' ? 'Bekleyen öğün yok' : 'Değerlendirilen öğün yok'} body={tab === 'pending' ? 'Danışanlarınız öğün gönderdiğinde burada görünür.' : undefined} />
      )}
    </Screen>
  );
}

function LogCard({ log, clientName }: { log: StaffMealLog; clientName: string }) {
  const { colors } = useAppTheme();
  const can = useCan();
  const review = useReviewMealLog();
  const [rating, setRating] = useState<MealRating | ''>('');
  const [comment, setComment] = useState('');
  return (
    <Card padded={false} style={{ overflow: 'hidden' }}>
      {log.photo ? <Image source={{ uri: log.photo }} style={{ width: '100%', aspectRatio: 4 / 3 }} contentFit="cover" accessibilityLabel={`${clientName}, ${MEAL_SLOT_LABELS[log.slot]} fotoğrafı`} /> : null}
      <View style={{ padding: 16, gap: 12 }}>
        <ScalePressable onPress={() => router.push(`/client/${log.clientId}`)} accessibilityLabel={`${clientName} profilini aç`}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Avatar name={clientName} size={40} />
            <View style={{ flex: 1 }}>
              <Text variant="bodyStrong">{clientName}</Text>
              <Text variant="caption" tone="muted">
                {MEAL_SLOT_LABELS[log.slot]}, {dayMonth(log.date)} {log.time ?? ''}
              </Text>
            </View>
            {log.rating ? <Pill label={MEAL_RATING_LABELS[log.rating]} tone={MEAL_RATING_TONES[log.rating]} /> : null}
          </View>
        </ScalePressable>
        {log.note ? <Text>{log.note}</Text> : null}
        {log.comment ? (
          <Text variant="caption" tone="muted">
            Yorumunuz: {log.comment}
          </Text>
        ) : null}
        {!log.rating && can('dietClinical', 'update') ? (
          <>
            <Chips<MealRating | ''> value={rating} options={RATINGS} onChange={setRating} />
            {rating ? (
              <>
                <Input value={comment} onChangeText={setComment} placeholder="Yorum ekleyin (isteğe bağlı)" accessibilityLabel="Yorum" multiline maxLength={500} />
                <Button label="Değerlendirmeyi gönder" loading={review.isPending} onPress={() => review.mutate({ id: log.id, rating, comment: comment.trim() || undefined })} />
              </>
            ) : null}
            {review.isError ? (
              <Text variant="caption" color={colors.danger}>
                {review.error.message}
              </Text>
            ) : null}
          </>
        ) : null}
      </View>
    </Card>
  );
}
