import { Image } from 'expo-image';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { Alert, View } from 'react-native';
import { MEAL_RATING_LABELS, MEAL_SLOT_LABELS, type MealRating, type MealSlot } from '@/api/member';
import { useAddMealLog, useMealLogs } from '@/features/memberQueries';
import { dayMonth } from '@/lib/format';
import { useAppTheme } from '@/theme/theme';
import type { Tone } from '@/theme/tokens';
import { Button, Card, Chips, EmptyState, Input, Pill, Screen, SectionHeader, Text } from '@/ui';

const RATING_TONE: Record<MealRating, Tone> = { great: 'positive', ok: 'warning', attention: 'danger' };
const SLOTS = Object.entries(MEAL_SLOT_LABELS).map(([value, label]) => ({ value: value as MealSlot, label }));

function today(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function nowTime(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function guessSlot(): MealSlot {
  const h = new Date().getHours();
  if (h < 10) return 'breakfast';
  if (h < 12) return 'snack_am';
  if (h < 15) return 'lunch';
  if (h < 18) return 'snack_pm';
  if (h < 21) return 'dinner';
  return 'night';
}

/** Small JPEG data URL so the photo fits in one MainAPI record. */
async function toDataUrl(uri: string, width?: number): Promise<string> {
  const ctx = ImageManipulator.manipulate(uri);
  if (width && width > 1024) ctx.resize({ width: 1024 });
  const image = await ctx.renderAsync();
  const saved = await image.saveAsync({ compress: 0.6, format: SaveFormat.JPEG, base64: true });
  return `data:image/jpeg;base64,${saved.base64}`;
}

export default function MemberMeals() {
  const { colors } = useAppTheme();
  const logs = useMealLogs();
  const add = useAddMealLog();
  const [slot, setSlot] = useState<MealSlot>(guessSlot());
  const [note, setNote] = useState('');
  const [photo, setPhoto] = useState<string | null>(null);
  const [preparing, setPreparing] = useState(false);

  const pick = async (camera: boolean) => {
    const permission = camera ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('İzin gerekli', camera ? 'Fotoğraf çekmek için kamera iznini açın.' : 'Fotoğraf seçmek için galeri iznini açın.');
      return;
    }
    const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.8, allowsEditing: true, aspect: [4, 3] };
    const result = camera ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
    const asset = result.canceled ? null : result.assets[0];
    if (!asset) return;
    setPreparing(true);
    try {
      setPhoto(await toDataUrl(asset.uri, asset.width));
    } catch {
      Alert.alert('Fotoğraf hazırlanamadı', 'Lütfen başka bir fotoğraf deneyin.');
    } finally {
      setPreparing(false);
    }
  };

  const save = () => {
    if (!photo && !note.trim()) {
      Alert.alert('Eksik bilgi', 'Bir fotoğraf ekleyin ya da ne yediğinizi yazın.');
      return;
    }
    add.mutate(
      { date: today(), slot, time: nowTime(), note: note.trim() || undefined, photo: photo ?? undefined },
      {
        onSuccess: () => {
          setNote('');
          setPhoto(null);
          Alert.alert('Gönderildi', 'Öğününüz diyetisyeninize iletildi.');
        },
        onError: (e) => Alert.alert('Gönderilemedi', e instanceof Error ? e.message : 'Lütfen tekrar deneyin.'),
      },
    );
  };

  return (
    <Screen tabBar eyebrow="Fotoğraflı öğün günlüğü" title="Öğünlerim" subtitle="Tabağınızın fotoğrafını çekin, diyetisyeniniz değerlendirsin." refreshing={logs.isRefetching} onRefresh={logs.refetch}>
      <Card style={{ gap: 12 }}>
        <Chips<MealSlot> value={slot} onChange={setSlot} options={SLOTS} />
        {photo ? (
          <Image source={{ uri: photo }} style={{ width: '100%', aspectRatio: 4 / 3, borderRadius: 16 }} contentFit="cover" accessibilityLabel="Seçilen öğün fotoğrafı" />
        ) : null}
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Button label="Fotoğraf çek" icon="camera-outline" variant="secondary" loading={preparing} onPress={() => pick(true)} style={{ flex: 1 }} />
          <Button label="Galeriden" icon="images-outline" variant="secondary" disabled={preparing} onPress={() => pick(false)} style={{ flex: 1 }} />
        </View>
        <Input label="Not (isteğe bağlı)" placeholder="Ör. ızgara tavuk, bulgur pilavı, salata" value={note} onChangeText={setNote} multiline maxLength={500} />
        <Button label="Diyetisyenime gönder" icon="send-outline" full loading={add.isPending} onPress={save} />
      </Card>

      <SectionHeader title="Geçmiş" />
      {(logs.data ?? []).length === 0 ? (
        <EmptyState icon="camera-outline" title="Henüz öğün yok" body="İlk öğün fotoğrafınızı gönderin." />
      ) : (
        (logs.data ?? []).map((l) => (
          <Card key={l.id} padded={false} style={{ overflow: 'hidden' }}>
            {l.photo ? <Image source={{ uri: l.photo }} style={{ width: '100%', aspectRatio: 4 / 3 }} contentFit="cover" accessibilityLabel={`${MEAL_SLOT_LABELS[l.slot]} fotoğrafı`} /> : null}
            <View style={{ padding: 14, gap: 6 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <Text variant="bodyStrong">
                  {MEAL_SLOT_LABELS[l.slot]} · {dayMonth(l.date)}
                  {l.time ? ` ${l.time}` : ''}
                </Text>
                {l.rating ? <Pill label={MEAL_RATING_LABELS[l.rating]} tone={RATING_TONE[l.rating]} /> : <Pill label="Bekliyor" tone="neutral" />}
              </View>
              {l.note ? <Text tone="muted">{l.note}</Text> : null}
              {l.comment ? (
                <Text style={{ backgroundColor: colors.primarySoft, padding: 10, borderRadius: 12, overflow: 'hidden' }} color={colors.primaryText}>
                  “{l.comment}”
                </Text>
              ) : null}
            </View>
          </Card>
        ))
      )}
    </Screen>
  );
}
