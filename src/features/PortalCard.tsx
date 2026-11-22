import { Alert, Share, View } from 'react-native';
import type { Client } from '@/api/types';
import { dayMonth } from '@/lib/format';
import { Button, Card, IconTile, Pill, Text } from '@/ui';
import { useDisablePortal, useInvitePortal } from './queries';

const STATUS = {
  invited: { label: 'Davet gönderildi', tone: 'warning' },
  active: { label: 'Aktif', tone: 'positive' },
  disabled: { label: 'Kapalı', tone: 'neutral' },
} as const;

/**
 * Client portal access: the dietitian invites the client, who receives a set-password e-mail and
 * then signs in to the web portal (plan, measurements, tasks, messages).
 */
export function PortalCard({ client }: { client: Client }) {
  const invite = useInvitePortal(client.id);
  const disable = useDisablePortal(client.id);
  const portal = client.portal ?? null;
  const name = `${client.firstName} ${client.lastName}`;

  const sendInvite = () =>
    invite.mutate(undefined, {
      onSuccess: (result) => {
        const message = `Merhaba ${client.firstName}, OdivonDiet danışan portalınız hazır. Şifrenizi belirlemek için: ${result.setPasswordLink}`;
        Alert.alert(
          result.emailSent ? 'Davet gönderildi' : 'Hesap hazır',
          result.emailSent
            ? `${result.portal.email} adresine şifre belirleme bağlantısı gönderildi.`
            : 'E-posta gönderilemedi. Bağlantıyı WhatsApp veya SMS ile paylaşabilirsiniz.',
          [
            { text: 'Bağlantıyı paylaş', onPress: () => Share.share({ message }) },
            { text: 'Tamam', style: 'cancel' },
          ],
        );
      },
      onError: (e) => Alert.alert('Davet gönderilemedi', e instanceof Error ? e.message : 'Lütfen tekrar deneyin.'),
    });

  const confirmDisable = () =>
    Alert.alert('Portal erişimi kapatılsın mı?', `${name} artık portala giriş yapamayacak. Daha sonra yeniden davet edebilirsiniz.`, [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Kapat',
        style: 'destructive',
        onPress: () =>
          disable.mutate(undefined, {
            onError: (e) => Alert.alert('İşlem yapılamadı', e instanceof Error ? e.message : 'Lütfen tekrar deneyin.'),
          }),
      },
    ]);

  const status = portal ? STATUS[portal.status] : null;
  const detail = !client.email
    ? 'Davet için önce danışanın e-posta adresini ekleyin.'
    : !portal
      ? 'Danışan planını, ölçümlerini ve görevlerini görür, size mesaj yazar.'
      : portal.status === 'active'
        ? `${portal.email} ile giriş yapıyor${portal.activatedAt ? ` · ${dayMonth(portal.activatedAt)} tarihinden beri` : ''}`
        : portal.status === 'invited'
          ? `${portal.email} · ${dayMonth(portal.invitedAt)} tarihinde davet edildi`
          : 'Erişim kapatıldı. Yeniden davet ederek açabilirsiniz.';

  return (
    <Card style={{ gap: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <IconTile name="phone-portrait-outline" tone="primary" size={42} />
        <View style={{ flex: 1, gap: 2 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Text variant="heading">Danışan portalı</Text>
            {status ? <Pill label={status.label} tone={status.tone} /> : null}
          </View>
          <Text variant="caption" tone="muted">
            {detail}
          </Text>
        </View>
      </View>
      {client.email ? (
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Button
            label={!portal || portal.status === 'disabled' ? 'Davet gönder' : 'Daveti yeniden gönder'}
            icon="paper-plane-outline"
            variant={portal?.status === 'active' ? 'secondary' : 'primary'}
            loading={invite.isPending}
            onPress={sendInvite}
            style={{ flex: 1 }}
          />
          {portal && portal.status !== 'disabled' ? (
            <Button label="Kapat" variant="danger" loading={disable.isPending} onPress={confirmDisable} />
          ) : null}
        </View>
      ) : null}
    </Card>
  );
}
