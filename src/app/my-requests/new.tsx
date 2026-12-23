import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import type { Channel, RequestType } from '@/api/types';
import { isoDate } from '@/domain/nutrition';
import { useCreateMemberRequest } from '@/features/memberQueries';
import { CHANNEL, REQUEST_TYPE } from '@/lib/format';
import { useAppTheme } from '@/theme/theme';
import { Button, Chips, Input, ModalScreen, Text } from '@/ui';

const TYPES = (Object.keys(REQUEST_TYPE) as RequestType[]).map((value) => ({ value, label: REQUEST_TYPE[value].label }));
const CHANNELS = (['video', 'clinic', 'phone'] as Channel[]).map((value) => ({ value, label: CHANNEL[value].label }));
const TIMES = Array.from({ length: 18 }, (_, i) => `${String(9 + Math.floor(i / 2)).padStart(2, '0')}:${i % 2 ? '30' : '00'}`);
const HINTS: Record<RequestType, string> = {
  appointment: 'Eklemek istediğiniz bir şey varsa yazın.',
  plan_change: 'Hangi öğün veya besinle ilgili değişiklik istiyorsunuz?',
  question: 'Sorunuzu yazın.',
  document: 'Hangi rapor veya belgeye, ne amaçla ihtiyacınız var?',
  other: 'Talebinizi açıklayın.',
};

/** The next two weeks without Sundays, from tomorrow: same-day visits are arranged by message. */
function days() {
  const list: { value: string; label: string }[] = [];
  for (let i = 1; i <= 14; i++) {
    const d = new Date();
    d.setDate(d.getDate() + i);
    if (d.getDay() !== 0) list.push({ value: isoDate(d), label: d.toLocaleDateString('tr-TR', { weekday: 'short', day: 'numeric', month: 'short' }) });
  }
  return list;
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: 8 }}>
      <Text variant="caption" tone="muted" weight="semibold">
        {label}
      </Text>
      {children}
    </View>
  );
}

export default function NewRequest() {
  const params = useLocalSearchParams<{ type?: string }>();
  const { colors } = useAppTheme();
  const create = useCreateMemberRequest();
  const [dates] = useState(days);
  const [type, setType] = useState<RequestType>(params.type && params.type in REQUEST_TYPE ? (params.type as RequestType) : 'question');
  const [subject, setSubject] = useState('');
  const [detail, setDetail] = useState('');
  const [date, setDate] = useState(dates[0].value);
  const [time, setTime] = useState('14:00');
  const [channel, setChannel] = useState<Channel>('video');
  const [error, setError] = useState<string | null>(null);
  const appointment = type === 'appointment';

  const submit = async () => {
    const day = new Date(`${date}T12:00:00`).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
    const title = appointment ? `Randevu talebi · ${day} ${time} (${CHANNEL[channel].label})` : subject.trim();
    if (!title) return setError('Konu yazın.');
    setError(null);
    try {
      await create.mutateAsync({
        type,
        subject: title,
        ...(detail.trim() ? { detail: detail.trim() } : {}),
        ...(appointment ? { preferredDate: date, preferredTime: time, preferredChannel: channel } : {}),
      });
      router.back();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Talep gönderilemedi.');
    }
  };

  return (
    <ModalScreen
      title={appointment ? 'Randevu iste' : 'Yeni talep'}
      subtitle={appointment ? 'Diyetisyeniniz onayladığında randevunuz kesinleşir.' : undefined}
      footer={
        <View style={{ gap: 8 }}>
          {error ? (
            <Text variant="caption" color={colors.danger} accessibilityLiveRegion="polite">
              {error}
            </Text>
          ) : null}
          <Button label="Gönder" size="lg" full loading={create.isPending} onPress={submit} />
        </View>
      }
    >
      <Field label="Talep türü">
        <Chips value={type} options={TYPES} onChange={setType} />
      </Field>
      {appointment ? (
        <>
          <Field label="Görüşme şekli">
            <Chips value={channel} options={CHANNELS} onChange={setChannel} />
          </Field>
          <Field label="Gün">
            <Chips scroll value={date} options={dates} onChange={setDate} />
          </Field>
          <Field label="Saat">
            <Chips value={time} options={TIMES.map((t) => ({ value: t, label: t }))} onChange={setTime} />
          </Field>
        </>
      ) : (
        <Input label="Konu" value={subject} onChangeText={setSubject} maxLength={120} placeholder="Kısaca talebiniz" />
      )}
      <Input label="Açıklama (isteğe bağlı)" value={detail} onChangeText={setDetail} multiline maxLength={2000} placeholder={HINTS[type]} />
    </ModalScreen>
  );
}
