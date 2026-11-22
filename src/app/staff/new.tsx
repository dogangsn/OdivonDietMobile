import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Share, View } from 'react-native';
import type { StaffRoleKey } from '@/api/types';
import { useInviteStaff } from '@/features/queries';
import { useAppTheme } from '@/theme/theme';
import { Button, Icon, IconTile, Input, ModalScreen, ScalePressable, Text } from '@/ui';
import { STAFF_ROLES } from '@/features/staffRoles';

/**
 * Invite a team member. No password is typed here: the new member gets an e-mail with a
 * "set your password" link, then signs in to this app and the web panel with that password.
 */
export default function NewStaff() {
  const { colors } = useAppTheme();
  const invite = useInviteStaff();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<StaffRoleKey>('diet-dietitian');
  const [error, setError] = useState<string | null>(null);

  const submit = () => {
    setError(null);
    if (name.trim().length < 2 || !/^\S+@\S+\.\S+$/.test(email.trim())) {
      setError('Ad soyad ve geçerli bir e-posta adresi girin.');
      return;
    }
    invite.mutate(
      { displayName: name.trim(), email: email.trim().toLowerCase(), role },
      {
        onSuccess: (result) => {
          router.back();
          const message = `Merhaba ${result.staff.displayName}, OdivonDiet ekibine eklendiniz. Şifrenizi belirlemek için: ${result.setPasswordLink}`;
          Alert.alert(
            result.emailSent ? 'Davet gönderildi' : 'Hesap açıldı',
            result.emailSent
              ? `${result.staff.email} adresine şifre belirleme bağlantısı gönderildi. Şifresini belirledikten sonra bu e-postayla giriş yapabilir.`
              : 'E-posta gönderilemedi. Şifre belirleme bağlantısını WhatsApp veya SMS ile paylaşabilirsiniz.',
            [
              { text: 'Bağlantıyı paylaş', onPress: () => Share.share({ message }) },
              { text: 'Tamam', style: 'cancel' },
            ],
          );
        },
        onError: (e) => setError(e instanceof Error ? e.message : 'Davet gönderilemedi.'),
      },
    );
  };

  return (
    <ModalScreen
      title="Personel ekle"
      subtitle="Davet e-postasındaki bağlantıyla kendi şifresini belirler."
      footer={<Button label="Davet gönder" icon="paper-plane-outline" size="lg" full loading={invite.isPending} onPress={submit} />}
    >
      <Input label="Ad soyad" icon="person-outline" placeholder="Dyt. Ayşe Yılmaz" value={name} onChangeText={setName} autoCapitalize="words" />
      <Input
        label="E-posta"
        icon="mail-outline"
        placeholder="ayse@klinik.com"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
      />
      <Text variant="caption" tone="muted" weight="semibold">
        Rol
      </Text>
      <View style={{ gap: 10 }}>
        {STAFF_ROLES.map((r) => {
          const active = r.key === role;
          return (
            <ScalePressable
              key={r.key}
              onPress={() => setRole(r.key)}
              accessibilityLabel={r.label}
              accessibilityState={{ selected: active }}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 20, borderWidth: 1.5, borderColor: active ? colors.primary : colors.border, backgroundColor: active ? colors.primarySoft : colors.card }}
            >
              <IconTile name={r.icon} tone={active ? 'primary' : 'neutral'} size={40} />
              <View style={{ flex: 1, gap: 2 }}>
                <Text variant="bodyStrong">{r.label}</Text>
                <Text variant="caption" tone="muted">
                  {r.hint}
                </Text>
              </View>
              {active ? <Icon name="checkmark-circle" size={22} color={colors.primary} /> : null}
            </ScalePressable>
          );
        })}
      </View>
      {error ? (
        <View style={{ flexDirection: 'row', gap: 8, backgroundColor: colors.dangerSoft, padding: 12, borderRadius: 14 }}>
          <Icon name="alert-circle-outline" size={18} color={colors.danger} />
          <Text variant="caption" color={colors.danger} style={{ flex: 1 }}>
            {error}
          </Text>
        </View>
      ) : null}
    </ModalScreen>
  );
}
