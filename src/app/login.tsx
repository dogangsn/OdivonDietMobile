import { Redirect, router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { ScrollView, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { firebaseConfigured } from '@/auth/firebase';
import { useSession } from '@/auth/session';
import { useWelcome } from '@/features/welcome';
import { useAppTheme } from '@/theme/theme';
import { Aurora, Button, Icon, Input, Pop, Rise, ScalePressable, Text, TurningO, KeyboardSafe, useKeyboardHeight } from '@/ui';

export default function Login() {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const mode = useSession((s) => s.mode);
  const welcomed = useWelcome((s) => s.seen);
  const signIn = useSession((s) => s.signIn);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState<'login' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const scroll = useRef<ScrollViewInstance>(null);
  const keyboard = useKeyboardHeight();

  // Bring the form above the keyboard as soon as it opens.
  useEffect(() => {
    if (keyboard > 0) setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 60);
  }, [keyboard]);

  if (mode) return <Redirect href="/(tabs)" />;
  if (!welcomed) return <Redirect href="/welcome" />;

  const submit = async () => {
    setError(null);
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

  return (
    <KeyboardSafe style={{ flex: 1, backgroundColor: colors.bg }}>
      <StatusBar style="light" />
      <Aurora ring={460} />
      <ScrollView ref={scroll} contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled" bounces={false}>
        <View style={{ flexGrow: 1, justifyContent: 'center', alignItems: 'center', paddingTop: insets.top + 36, paddingBottom: 36, paddingHorizontal: 24, gap: 22 }}>
          <Pop>
            <TurningO size={148} duration={14000} />
          </Pop>
          <Rise index={2} style={{ gap: 8 }}>
            <Text variant="display" color="#FFFFFF" align="center" style={{ fontSize: 42, lineHeight: 50 }}>
              OdivonDiet
            </Text>
            <Text color="rgba(255,255,255,0.88)" align="center">
              Planınız, öğünleriniz ve diyetisyeniniz bir arada.
            </Text>
          </Rise>
        </View>

        <Rise index={4} distance={160} style={{ backgroundColor: colors.bg, borderTopLeftRadius: 36, borderTopRightRadius: 36, paddingHorizontal: 24, paddingTop: 28, paddingBottom: insets.bottom + 40, marginBottom: -16 }}>
          <View style={{ gap: 16 }}>
            <View style={{ gap: 4 }}>
              <Text variant="title">Giriş yapın</Text>
              <Text variant="caption" tone="muted">
                Diyetisyenler web paneldeki hesabını, danışanlar davet e-postasında belirlediği şifreyi kullanır.
              </Text>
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
              <View style={{ flexDirection: 'row', gap: 8, backgroundColor: colors.dangerSoft, padding: 12, borderRadius: 18 }}>
                <Icon name="alert-circle-outline" size={18} color={colors.danger} />
                <Text variant="caption" color={colors.danger} style={{ flex: 1 }}>
                  {error}
                </Text>
              </View>
            ) : null}
            <Button label="Giriş yap" size="lg" full loading={busy === 'login'} onPress={submit} />
            {!firebaseConfigured ? (
              <Text variant="caption" tone="subtle" align="center">
                Giriş henüz yapılandırılmadı. Lütfen yöneticinize başvurun.
              </Text>
            ) : null}
          </View>

          <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6, marginTop: 4 }}>
            <Icon name="shield-checkmark-outline" size={14} color={colors.textSubtle} />
            <Text variant="caption" tone="subtle">
              Verileriniz KVKK uyumlu olarak şifrelenir
            </Text>
          </View>
        </Rise>
      </ScrollView>
    </KeyboardSafe>
  );
}
