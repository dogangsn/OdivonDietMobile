import { router, type Href } from 'expo-router';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppTheme } from '@/theme/theme';
import { tiles } from '@/theme/tokens';
import { Icon, Rise, ScalePressable, Text, type IconName, type TileColor } from '@/ui';

const ACTIONS: { icon: IconName; tone: TileColor; title: string; to: Href }[] = [
  { icon: 'person-add', tone: 'violet', title: 'Yeni danışan', to: '/client/new' },
  { icon: 'calendar', tone: 'sky', title: 'Görüşme planla', to: '/consultation/new' },
  { icon: 'scale', tone: 'lime', title: 'Ölçüm gir', to: '/(tabs)/clients' },
  { icon: 'chatbubbles', tone: 'peach', title: 'Mesaj gönder', to: '/(tabs)/messages' },
  { icon: 'restaurant', tone: 'violet', title: 'Plan hazırla', to: '/plan/edit' },
  { icon: 'nutrition', tone: 'lime', title: 'Besin ekle', to: '/food/new' },
];

export default function Quick() {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, justifyContent: 'flex-end' }}>
      <Pressable style={{ position: 'absolute', inset: 0, backgroundColor: colors.overlay }} onPress={() => router.back()} accessibilityLabel="Kapat" />
      <Rise distance={420} style={{ backgroundColor: colors.bg, borderTopLeftRadius: 36, borderTopRightRadius: 36, padding: 20, paddingBottom: insets.bottom + 32, marginBottom: -16, gap: 14 }}>
        <View style={{ alignItems: 'center', marginBottom: 4 }}>
          <View style={{ width: 40, height: 5, borderRadius: 3, backgroundColor: colors.borderStrong }} />
        </View>
        <Text variant="title">Ne yapmak istersiniz?</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 }}>
          {ACTIONS.map((a, i) => (
            <Rise key={a.title} index={i + 2} style={{ width: '48.2%' }}>
              <ScalePressable
                onPress={() => {
                  router.back();
                  setTimeout(() => router.push(a.to), 60);
                }}
                accessibilityLabel={a.title}
                style={{ height: 118, borderRadius: 28, padding: 16, justifyContent: 'space-between', backgroundColor: tiles[a.tone][0] }}
              >
                <Icon name={a.icon} size={28} color={tiles[a.tone][1]} />
                <Text variant="heading" color={tiles[a.tone][1]}>
                  {a.title}
                </Text>
              </ScalePressable>
            </Rise>
          ))}
        </View>
        <ScalePressable onPress={() => router.back()} accessibilityLabel="Vazgeç" style={{ alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 6, padding: 10 }}>
          <Icon name="close" size={18} color={colors.textMuted} />
          <Text tone="muted" weight="semibold">
            Vazgeç
          </Text>
        </ScalePressable>
      </Rise>
    </View>
  );
}
