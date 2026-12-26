import { Redirect, router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ScrollView, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { firebaseConfigured } from '@/auth/firebase';
import { requestPasswordReset } from '@/auth/password-reset';
import { useSession } from '@/auth/session';
import { useAppTheme } from '@/theme/theme';
import { Button, Card, HeroPanel, Icon, Input, Logo, ScalePressable, Text, KeyboardSafe, useKeyboardHeight } from '@/ui';

export default function Login() {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const mode = useSession((s) => s.mode);
  const signIn = useSession((s) => s.signIn);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState<'login' | 'reset' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const scroll = useRef<ScrollViewInstance>(null);
  const keyboard = useKeyboardHeight();

  // Bring the form above the keyboard as soon as it opens.
  useEffect(() => {
    if (keyboard > 0) setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 60);
  }, [keyboard]);

  if (mode) return <Redirect href="/(tabs)" />;

  const submit = async () => {
    setError(null);
    setInfo(null);
    if (!email.includes('@') || password.length < 6) {
      setError('E-posta adresinizi ve en az 6 karakterli şifrenizi girin.');
      return;
    }
    setBusy('login');
    try {
      await signIn(email, password);
      router.replace(useSession.getState().mode === 'member' ? '/member' : '/(tabs)');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Giriş yapılamadı.');
    } finally {
      setBusy(null);
    }
  };

  const reset = async () => {
    setError(null);
    setInfo(null);
    if (!email.includes('@')) {
      setError('Şifre bağlantısı için önce e-posta adresinizi yazın.');
      return;
    }
    setBusy('reset');
    try {
      await requestPasswordReset(email);
      setInfo('Bu adrese ait bir hesap varsa şifre sıfırlama bağlantısını gönderdik.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Bağlantı istenemedi.');
    } finally {
      setBusy(null);
    }
  };

  return (
    <KeyboardSafe style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView ref={scroll} contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled" bounces={false}>
        <HeroPanel ring={420} style={{ borderRadius: 0, paddingTop: insets.top + 28, paddingHorizontal: 24, paddingBottom: 84 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Logo size={48} />
            <Text variant="title" color="#FFFFFF">
              OdivonDiet
            </Text>
          </View>
          <Text variant="display" color="#FFFFFF" style={{ marginTop: 22, fontSize: 32, lineHeight: 38 }}>
            Danışanlarınız{'\n'}cebinizde.
          </Text>
          <Text color="rgba(255,255,255,0.8)">Randevular, beslenme planları, öğün günlüğü ve mesajlar tek uygulamada.</Text>
        </HeroPanel>

        <View style={{ paddingHorizontal: 20, marginTop: -56, paddingBottom: insets.bottom + 24, gap: 16 }}>
          <Card style={{ gap: 14, padding: 22 }}>
            <View style={{ gap: 4 }}>
              <Text variant="title">Tekrar hoş geldiniz</Text>
              <Text tone="muted">Diyetisyenseniz web paneldeki hesabınızla, danışansanız diyetisyeninizin davet e-postasında belirlediğiniz şifreyle giriş yapın.</Text>
            </View>
            <Input
              label="E-posta"
              icon="mail-outline"
              placeholder="ornek@klinik.com"
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
              textContentType="emailAddress"
              value={email}
              onChangeText={setEmail}
              returnKeyType="next"
            />
            <Input
              label="Şifre"
              icon="lock-closed-outline"
              placeholder="••••••••"
              secureTextEntry={!show}
              autoComplete="password"
              textContentType="password"
              value={password}
              onChangeText={setPassword}
              onSubmitEditing={submit}
              returnKeyType="go"
              right={
                <ScalePressable onPress={() => setShow((v) => !v)} accessibilityLabel={show ? 'Şifreyi gizle' : 'Şifreyi göster'} hitSlop={10}>
                  <Icon name={show ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.textSubtle} />
                </ScalePressable>
              }
            />
            {error ? (
              <View style={{ flexDirection: 'row', gap: 8, backgroundColor: colors.dangerSoft, padding: 12, borderRadius: 14 }}>
                <Icon name="alert-circle-outline" size={18} color={colors.danger} />
                <Text variant="caption" color={colors.danger} style={{ flex: 1 }}>
                  {error}
                </Text>
              </View>
            ) : null}
            {info ? <Text tone="muted">{info}</Text> : null}
            <Button label="Giriş yap" size="lg" full loading={busy === 'login'} disabled={busy === 'reset'} onPress={submit} />
            <Button label="Şifremi unuttum" variant="ghost" full loading={busy === 'reset'} disabled={busy === 'login'} onPress={reset} />
            {!firebaseConfigured ? (
              <Text variant="caption" tone="subtle" align="center">
                Giriş henüz yapılandırılmadı. Lütfen yöneticinize başvurun.
              </Text>
            ) : null}
          </Card>

          <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6, marginTop: 4 }}>
            <Icon name="shield-checkmark-outline" size={14} color={colors.textSubtle} />
            <Text variant="caption" tone="subtle">
              Verileriniz KVKK uyumlu olarak şifrelenir
            </Text>
          </View>
        </View>
      </ScrollView>
    </KeyboardSafe>
  );
}
