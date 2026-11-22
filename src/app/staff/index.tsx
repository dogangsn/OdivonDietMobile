import { router } from 'expo-router';
import { Alert, Share, View } from 'react-native';
import type { StaffMember } from '@/api/types';
import { useResendStaffInvite, useStaff, useUpdateStaff } from '@/features/queries';
import { Avatar, Button, Card, EmptyState, IconButton, Pill, Screen, Skeleton, Text } from '@/ui';
import { STAFF_ROLES } from '@/features/staffRoles';

/** Clinic team: the manager adds staff, changes their role or turns their account off. */
export default function Staff() {
  const { data, isLoading, refetch, isRefetching } = useStaff();
  const update = useUpdateStaff();
  const resend = useResendStaffInvite();

  const fail = (e: unknown) => Alert.alert('İşlem yapılamadı', e instanceof Error ? e.message : 'Lütfen tekrar deneyin.');

  const changeRole = (m: StaffMember) =>
    Alert.alert(`${m.displayName} · rol`, 'Yeni rolü seçin.', [
      ...STAFF_ROLES.filter((r) => r.key !== m.roleKey).map((r) => ({
        text: r.label,
        onPress: () => update.mutate({ uid: m.uid, role: r.key }, { onError: fail }),
      })),
      { text: 'Vazgeç', style: 'cancel' as const },
    ]);

  const toggleActive = (m: StaffMember) =>
    Alert.alert(
      m.status === 'active' ? 'Hesap pasifleştirilsin mi?' : 'Hesap yeniden açılsın mı?',
      m.status === 'active' ? `${m.displayName} artık giriş yapamayacak.` : `${m.displayName} yeniden giriş yapabilecek.`,
      [
        { text: 'Vazgeç', style: 'cancel' },
        {
          text: m.status === 'active' ? 'Pasifleştir' : 'Aç',
          style: m.status === 'active' ? 'destructive' : 'default',
          onPress: () => update.mutate({ uid: m.uid, status: m.status === 'active' ? 'inactive' : 'active' }, { onError: fail }),
        },
      ],
    );

  const resendInvite = (m: StaffMember) =>
    resend.mutate(m.uid, {
      onSuccess: (r) =>
        Alert.alert(r.emailSent ? 'Davet yeniden gönderildi' : 'Bağlantı hazır', `${m.email} için şifre belirleme bağlantısı oluşturuldu.`, [
          { text: 'Bağlantıyı paylaş', onPress: () => Share.share({ message: `OdivonDiet şifrenizi belirlemek için: ${r.setPasswordLink}` }) },
          { text: 'Tamam', style: 'cancel' },
        ]),
      onError: fail,
    });

  const actions = (m: StaffMember) =>
    Alert.alert(m.displayName, m.email, [
      { text: 'Rolü değiştir', onPress: () => changeRole(m) },
      { text: 'Şifre bağlantısı gönder', onPress: () => resendInvite(m) },
      { text: m.status === 'active' ? 'Hesabı pasifleştir' : 'Hesabı aç', style: 'destructive', onPress: () => toggleActive(m) },
      { text: 'Kapat', style: 'cancel' },
    ]);

  return (
    <Screen
      back
      eyebrow="Yönetici"
      title="Ekip"
      subtitle="Personel ekleyin, rol ve erişimi yönetin"
      refreshing={isRefetching}
      onRefresh={refetch}
      right={<IconButton icon="person-add-outline" label="Personel ekle" onPress={() => router.push('/staff/new')} />}
    >
      {isLoading ? (
        [0, 1, 2].map((i) => <Skeleton key={i} height={72} radius={22} />)
      ) : data && data.length ? (
        <Card padded={false} style={{ paddingVertical: 4 }}>
          {data.map((m, i) => (
            <Card
              key={m.uid}
              padded={false}
              onPress={m.isOwner || m.isMe ? undefined : () => actions(m)}
              accessibilityLabel={m.displayName}
              style={{ borderWidth: 0, shadowOpacity: 0, elevation: 0, borderRadius: 0, backgroundColor: 'transparent', opacity: m.status === 'inactive' ? 0.55 : 1 }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 12, borderTopWidth: i ? 1 : 0, borderTopColor: 'rgba(127,127,127,0.12)' }}>
                <Avatar name={m.displayName} size={44} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Text variant="bodyStrong" numberOfLines={1}>
                    {m.displayName}
                    {m.isMe ? <Text variant="caption" tone="subtle"> (siz)</Text> : null}
                  </Text>
                  <Text variant="caption" tone="muted" numberOfLines={1}>
                    {m.email}
                  </Text>
                </View>
                <Pill label={m.status === 'inactive' ? 'Pasif' : m.roleLabel} tone={m.isOwner ? 'primary' : m.status === 'inactive' ? 'neutral' : 'info'} />
              </View>
            </Card>
          ))}
        </Card>
      ) : (
        <EmptyState icon="people-outline" title="Henüz personel yok" />
      )}
      <Button label="Personel ekle" icon="person-add-outline" variant="secondary" full onPress={() => router.push('/staff/new')} />
      <Text variant="caption" tone="subtle" align="center">
        Yeni personel davet e-postasındaki bağlantıyla şifresini belirler, sonra bu uygulamaya ve web panele aynı e-postayla girer.
      </Text>
    </Screen>
  );
}
