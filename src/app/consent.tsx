import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, View } from 'react-native';
import { useConsentForm, useMemberMe, useSignConsent } from '@/features/memberQueries';
import { SignaturePad } from '@/features/SignaturePad';
import { inkLength, signaturePng, type Point } from '@/lib/signaturePng';
import { useAppTheme } from '@/theme/theme';
import { Button, Card, Icon, Input, ModalScreen, ScalePressable, Skeleton, Text } from '@/ui';

/** Client signs the clinic's consent form (KVKK / informed consent) with a finger signature. */
export default function ConsentScreen() {
  const { colors } = useAppTheme();
  const form = useConsentForm();
  const me = useMemberMe();
  const sign = useSignConsent();
  const [fullName, setFullName] = useState('');
  const [strokes, setStrokes] = useState<Point[][]>([]);
  const [size, setSize] = useState({ width: 1, height: 1 });
  const [accepted, setAccepted] = useState(false);

  useEffect(() => {
    const c = me.data?.client;
    if (c && !fullName) setFullName(`${c.firstName} ${c.lastName}`.trim());
  }, [me.data, fullName]);

  const data = form.data;
  const signed = data?.signed;
  const ready = !!data && !signed && fullName.trim().length >= 3 && accepted && inkLength(strokes) >= 30;

  const submit = async () => {
    if (!data || !ready) return;
    try {
      await sign.mutateAsync({
        fullName: fullName.trim(),
        signature: signaturePng(strokes, size.width, size.height),
        formVersion: data.version,
      });
      Alert.alert('Teşekkürler', 'Onam formunu imzaladınız. Bir kopyası diyetisyeninizde saklanır.');
      router.back();
    } catch (e) {
      Alert.alert('İmzalanamadı', e instanceof Error ? e.message : 'Lütfen tekrar deneyin.');
      form.refetch();
    }
  };

  return (
    <ModalScreen
      title={data?.title ?? 'Onam formu'}
      subtitle={signed ? 'Bu formu imzaladınız.' : 'Okuyun, adınızı yazın ve imzalayın.'}
      footer={
        data && !signed ? (
          <View style={{ gap: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Text variant="bodyStrong">İmzanız</Text>
              {strokes.length ? (
                <Button label="Temizle" variant="ghost" icon="refresh" onPress={() => setStrokes([])} />
              ) : null}
            </View>
            <SignaturePad
              strokes={strokes}
              height={150}
              onChange={(next, s) => {
                setStrokes(next);
                setSize(s);
              }}
            />
            <ScalePressable
              onPress={() => setAccepted((a) => !a)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: accepted }}
              accessibilityLabel="Formu okudum ve kabul ediyorum"
              style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}
            >
              <View style={{ width: 24, height: 24, borderRadius: 8, borderWidth: 2, borderColor: accepted ? colors.primary : colors.borderStrong, backgroundColor: accepted ? colors.primary : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                {accepted ? <Icon name="checkmark" size={16} color="#FFFFFF" /> : null}
              </View>
              <Text style={{ flex: 1 }}>Formu okudum, anladım ve kabul ediyorum.</Text>
            </ScalePressable>
            <Button label="İmzala ve gönder" icon="create-outline" size="lg" full disabled={!ready} loading={sign.isPending} onPress={submit} />
          </View>
        ) : undefined
      }
    >
      {form.isLoading ? (
        <Skeleton height={220} radius={20} />
      ) : !data ? (
        <Card>
          <Text>Onam formu şu an açılamadı. Lütfen daha sonra tekrar deneyin.</Text>
        </Card>
      ) : (
        <>
          <Card>
            <Text style={{ lineHeight: 22 }}>{data.text}</Text>
          </Card>
          {signed ? (
            <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Icon name="checkmark-circle" size={22} color={colors.positive} />
              <Text style={{ flex: 1 }}>
                {new Date(signed.signedAt).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })} tarihinde imzaladınız.
              </Text>
            </Card>
          ) : (
            <Input label="Ad soyad" value={fullName} onChangeText={setFullName} autoCapitalize="words" maxLength={120} />
          )}
        </>
      )}
    </ModalScreen>
  );
}
