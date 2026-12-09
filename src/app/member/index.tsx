import { useQueryClient } from '@tanstack/react-query';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Linking, View } from 'react-native';
import { useSession } from '@/auth/session';
import {
  useAddWeight,
  useCompleteTask,
  useConsentForm,
  useLoyalty,
  useMemberMe,
  useMemberMeasurements,
  useMemberTasks,
  usePendingSurvey,
  useSubmitSurvey,
} from '@/features/memberQueries';
import { CHANNEL, TASK_CATEGORY, dayMonth, greeting, kg, longDate, time, untilLabel } from '@/lib/format';
import { useAppTheme } from '@/theme/theme';
import { Button, Card, Icon, IconButton, IconTile, Input, ListRow, ProgressRing, ScalePressable, Screen, SectionHeader, Skeleton, Text, TrendChart } from '@/ui';

export const WEB_URL = process.env.EXPO_PUBLIC_WEB_URL ?? 'https://diet.odivon.com';

function SurveyCard({ consultationId }: { consultationId: string }) {
  const { colors } = useAppTheme();
  const submit = useSubmitSurvey();
  const [score, setScore] = useState(0);
  const [comment, setComment] = useState('');
  const [reviewUrl, setReviewUrl] = useState<string | null | undefined>(undefined);

  if (reviewUrl !== undefined) {
    return (
      <Card style={{ gap: 10 }}>
        <Text variant="heading">Teşekkürler! 💜</Text>
        <Text tone="muted">Görüşünüz diyetisyeninize iletildi.</Text>
        {reviewUrl ? <Button label="Google'da da değerlendir" icon="star-outline" variant="secondary" onPress={() => Linking.openURL(reviewUrl)} /> : null}
      </Card>
    );
  }
  return (
    <Card style={{ gap: 12 }}>
      <Text variant="heading">Son görüşmeniz nasıldı?</Text>
      <View style={{ flexDirection: 'row', gap: 6 }} accessibilityRole="radiogroup" accessibilityLabel="Puan">
        {[1, 2, 3, 4, 5].map((n) => (
          <ScalePressable key={n} onPress={() => setScore(n)} accessibilityRole="radio" accessibilityState={{ checked: score === n }} accessibilityLabel={`${n} yıldız`} hitSlop={6}>
            <Icon name={n <= score ? 'star' : 'star-outline'} size={34} color={n <= score ? colors.warning : colors.textSubtle} />
          </ScalePressable>
        ))}
      </View>
      <Input label="Yorumunuz (isteğe bağlı)" value={comment} onChangeText={setComment} multiline maxLength={1000} />
      <Button
        label="Gönder"
        disabled={!score}
        loading={submit.isPending}
        onPress={() =>
          submit.mutate(
            { score, comment: comment.trim() || undefined, consultationId },
            {
              onSuccess: (r) => setReviewUrl(r.googleReviewUrl),
              onError: (e) => Alert.alert('Gönderilemedi', e instanceof Error ? e.message : 'Lütfen tekrar deneyin.'),
            },
          )
        }
      />
    </Card>
  );
}

export default function MemberToday() {
  const { colors } = useAppTheme();
  const qc = useQueryClient();
  const signOut = useSession((s) => s.signOut);
  const me = useMemberMe();
  const measurements = useMemberMeasurements();
  const tasks = useMemberTasks();
  const survey = usePendingSurvey();
  const consent = useConsentForm();
  const loyalty = useLoyalty();
  const addWeight = useAddWeight();
  const complete = useCompleteTask();
  const [weight, setWeight] = useState('');

  const client = me.data?.client;
  const next = me.data?.nextConsultation;
  const openTasks = (tasks.data ?? []).filter((t) => t.status === 'open');
  const points = [...(measurements.data ?? [])]
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-12)
    .map((m) => ({ label: dayMonth(m.date), value: m.weightKg }));

  const refresh = () => qc.invalidateQueries({ queryKey: ['m'] });

  const saveWeight = () => {
    const value = Number(weight.replace(',', '.'));
    if (!Number.isFinite(value) || value < 25 || value > 350) {
      Alert.alert('Kilo geçersiz', 'Lütfen kilonuzu kg olarak girin (ör. 72,4).');
      return;
    }
    addWeight.mutate(value, {
      onSuccess: () => {
        setWeight('');
        Alert.alert('Kaydedildi', 'Kilonuz diyetisyeninize iletildi.');
      },
      onError: (e) => Alert.alert('Kaydedilemedi', e instanceof Error ? e.message : 'Lütfen tekrar deneyin.'),
    });
  };

  const confirmSignOut = () =>
    Alert.alert('Çıkış yap', 'Hesabınızdan çıkış yapılsın mı?', [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Çıkış yap',
        style: 'destructive',
        onPress: async () => {
          router.replace('/login');
          await signOut();
          qc.clear();
        },
      },
    ]);

  return (
    <Screen
      tabBar
      eyebrow={longDate()}
      title={`${greeting()}${client ? `, ${client.firstName}` : ''}`}
      subtitle={me.data ? `${me.data.clinic.name}${me.data.dietitian ? ` · ${me.data.dietitian.name}` : ''}` : undefined}
      refreshing={me.isRefetching}
      onRefresh={refresh}
      right={<IconButton icon="log-out-outline" label="Çıkış yap" onPress={confirmSignOut} />}
    >
      {me.isError ? (
        <Card style={{ backgroundColor: colors.dangerSoft }}>
          <Text color={colors.danger}>{me.error instanceof Error ? me.error.message : 'Bilgiler alınamadı.'}</Text>
        </Card>
      ) : null}

      <LinearGradient colors={colors.heroGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: 28, padding: 20, gap: 10, overflow: 'hidden' }}>
        <Text variant="caption" color="rgba(255,255,255,0.85)" weight="bold">
          {next ? 'Sıradaki görüşmeniz' : 'Yaklaşan görüşme yok'}
        </Text>
        {me.isLoading ? (
          <Skeleton height={28} width="60%" />
        ) : next ? (
          <>
            <Text variant="title" color="#FFFFFF">
              {new Date(next.at).toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' })} · {time(next.at)}
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Icon name={CHANNEL[next.channel].icon} size={16} color="#FFFFFF" />
              <Text color="rgba(255,255,255,0.9)">
                {CHANNEL[next.channel].label} · {next.durationMin} dk · {untilLabel(next.at)}
              </Text>
            </View>
          </>
        ) : (
          <Text color="rgba(255,255,255,0.9)">Randevu için diyetisyeninize mesaj yazabilirsiniz.</Text>
        )}
      </LinearGradient>

      {consent.data && !consent.data.signed ? (
        <Card onPress={() => Linking.openURL(`${WEB_URL}/portal`)} style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }} accessibilityLabel="Onam formunu imzala">
          <IconTile name="create-outline" tone="warning" />
          <View style={{ flex: 1 }}>
            <Text variant="bodyStrong">Onam formunu imzalayın</Text>
            <Text variant="caption" tone="muted">
              {consent.data.title} · danışan portalında imzalanır
            </Text>
          </View>
          <Icon name="open-outline" size={18} color={colors.textSubtle} />
        </Card>
      ) : null}

      {survey.data ? <SurveyCard consultationId={survey.data.consultationId} /> : null}

      <SectionHeader title="İlerlemem" />
      <Card style={{ gap: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
          <ProgressRing value={client?.goalProgressPct ?? null} size={72} label="hedef" />
          <View style={{ flex: 1, gap: 2 }}>
            <Text variant="caption" tone="muted">
              Güncel kilo
            </Text>
            <Text variant="metric">{client?.currentWeightKg ? `${kg(client.currentWeightKg)} kg` : '—'}</Text>
            {client?.targetWeightKg ? (
              <Text variant="caption" tone="muted">
                Hedef {kg(client.targetWeightKg)} kg · başlangıç {kg(client.startWeightKg)} kg
              </Text>
            ) : null}
          </View>
        </View>
        {points.length > 1 ? <TrendChart points={points} target={client?.targetWeightKg} /> : null}
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 10 }}>
          <View style={{ flex: 1 }}>
            <Input label="Bugünkü kilonuz" suffix="kg" keyboardType="decimal-pad" value={weight} onChangeText={setWeight} placeholder="72,4" />
          </View>
          <Button label="Kaydet" loading={addWeight.isPending} disabled={!weight.trim()} onPress={saveWeight} />
        </View>
      </Card>

      {loyalty.data?.rules.enabled ? (
        <>
          <SectionHeader title="Sadakat kartım" />
          <Card style={{ gap: 10 }}>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }} accessible accessibilityLabel={`${loyalty.data.card.stamps} / ${loyalty.data.rules.stampsForReward} damga`}>
              {Array.from({ length: loyalty.data.rules.stampsForReward }, (_, i) => (
                <View
                  key={i}
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: 15,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: i < loyalty.data!.card.stamps ? colors.primary : colors.cardMuted,
                  }}
                >
                  {i < loyalty.data!.card.stamps ? <Icon name="checkmark" size={16} color="#FFFFFF" /> : null}
                </View>
              ))}
            </View>
            <Text variant="caption" tone="muted">
              {loyalty.data.card.points} puan · Kart dolunca: {loyalty.data.rules.rewardText}
            </Text>
          </Card>
        </>
      ) : null}

      <SectionHeader title="Görevlerim" />
      {openTasks.length ? (
        <Card style={{ paddingVertical: 6 }}>
          {openTasks.map((t, i) => (
            <ListRow
              key={t.id}
              divider={i < openTasks.length - 1}
              leading={<IconTile name={TASK_CATEGORY[t.category].icon} tone={TASK_CATEGORY[t.category].tone} size={38} />}
              title={t.title}
              subtitle={t.dueDate ? `Son gün ${dayMonth(t.dueDate)}` : t.description || undefined}
              trailing={
                <Button
                  label="Yaptım"
                  variant="secondary"
                  loading={complete.isPending && complete.variables === t.id}
                  onPress={() => complete.mutate(t.id, { onError: (e) => Alert.alert('Kaydedilemedi', e instanceof Error ? e.message : '') })}
                />
              }
              chevron={false}
            />
          ))}
        </Card>
      ) : (
        <Card muted>
          <Text tone="muted">Açık göreviniz yok. Harika gidiyorsunuz! 🎉</Text>
        </Card>
      )}
    </Screen>
  );
}
