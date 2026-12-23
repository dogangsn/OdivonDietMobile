import { router } from 'expo-router';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { View } from 'react-native';
import { useAppTheme } from '@/theme/theme';
import { radius } from '@/theme/tokens';
import { Icon } from '@/ui/Icon';
import { ScalePressable } from '@/ui/Pressable';
import { useConversations, useTasks } from './queries';
import { TabBarBase, type TabMeta } from './TabBarBase';

const TABS: TabMeta = {
  index: { label: 'Bugün', icon: 'sunny-outline', active: 'sunny' },
  clients: { label: 'Danışanlar', icon: 'people-outline', active: 'people' },
  messages: { label: 'Mesajlar', icon: 'chatbubbles-outline', active: 'chatbubbles' },
  tasks: { label: 'İşler', icon: 'checkbox-outline', active: 'checkbox' },
};

export function TabBar(props: BottomTabBarProps) {
  const { colors } = useAppTheme();
  const unread = (useConversations().data ?? []).reduce((s, c) => s + c.unreadForStaff, 0);
  const openTasks = useTasks('open').data?.length ?? 0;
  return (
    <TabBarBase
      {...props}
      tabs={TABS}
      badges={{ messages: unread, tasks: openTasks }}
      center={
        <ScalePressable onPress={() => router.push('/quick')} accessibilityLabel="Hızlı ekle" scaleTo={0.92}>
          <View style={{ width: 52, height: 46, borderRadius: radius.lg, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primary }}>
            <Icon name="add" size={28} color="#FFFFFF" />
          </View>
        </ScalePressable>
      }
    />
  );
}
