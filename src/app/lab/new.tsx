import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { LAB_FIELDS, type LabField } from '@/domain/labFields';
import { isoDate, type LabPanel } from '@/domain/nutrition';
import { useSaveLab } from '@/features/queries';
import { parseNumber } from '@/lib/format';
import { useAppTheme } from '@/theme/theme';
import { Button, Input, ModalScreen, Text } from '@/ui';

/** "23.12.2026" → "2026-12-23"; null when it is not a real, past date. */
function parseDate(text: string): string | null {
  const m = /^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/.exec(text.trim());
  if (!m) return null;
  const date = new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
  if (date.getDate() !== Number(m[1]) || date.getMonth() !== Number(m[2]) - 1 || date.getTime() > Date.now()) return null;
  return isoDate(date);
}

export default function NewLab() {
  const { clientId } = useLocalSearchParams<{ clientId: string }>();
  const { colors } = useAppTheme();
  const save = useSaveLab();
  const [date, setDate] = useState(() => isoDate(new Date()).split('-').reverse().join('.'));
  const [values, setValues] = useState<Partial<Record<LabField, string>>>({});
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    const day = parseDate(date);
    if (!day) return setError('Tarihi gün.ay.yıl olarak girin (ör. 05.12.2026).');
    const parsed = Object.fromEntries(LAB_FIELDS.map((f) => [f.key, parseNumber(values[f.key] ?? '')])) as Record<LabField, number | null>;
    const wrong = LAB_FIELDS.find((f) => (values[f.key] ?? '').trim() && (parsed[f.key] === null || parsed[f.key]! < 0));
    if (wrong) return setError(`${wrong.label} değerini kontrol edin.`);
    if (LAB_FIELDS.every((f) => parsed[f.key] === null)) return setError('En az bir değer girin.');
    setError(null);
    const panel: LabPanel = { ...parsed, id: `lab-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, clientId, date: day, ...(note.trim() ? { note: note.trim() } : {}) };
    try {
      await save.mutateAsync(panel);
      router.back();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Tahlil kaydedilemedi.');
    }
  };

  return (
    <ModalScreen
      title="Tahlil ekle"
      subtitle="Elinizdeki değerleri girin, gerisi boş kalabilir."
      footer={
        <View style={{ gap: 8 }}>
          {error ? (
            <Text variant="caption" color={colors.danger} accessibilityLiveRegion="polite">
              {error}
            </Text>
          ) : null}
          <Button label="Tahlili kaydet" size="lg" full loading={save.isPending} onPress={submit} />
        </View>
      }
    >
      <Input label="Tahlil tarihi" icon="calendar-outline" keyboardType="numbers-and-punctuation" value={date} onChangeText={setDate} placeholder="GG.AA.YYYY" />
      {LAB_FIELDS.map((f) => (
        <Input key={f.key} label={f.label} suffix={f.unit} keyboardType="decimal-pad" value={values[f.key] ?? ''} onChangeText={(v) => setValues((s) => ({ ...s, [f.key]: v }))} />
      ))}
      <Input label="Not" value={note} onChangeText={setNote} multiline maxLength={1000} />
    </ModalScreen>
  );
}
