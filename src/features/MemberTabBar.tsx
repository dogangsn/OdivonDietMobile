import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { useMemberMe } from './memberQueries';
import { TabBarBase, type TabMeta } from './TabBarBase';

const TABS: TabMeta = {
  index: { label: 'Bugün', icon: 'sunny-outline', active: 'sunny' },
  plan: { label: 'Planım', icon: 'restaurant-outline', active: 'restaurant' },
  meals: { label: 'Öğünlerim', icon: 'camera-outline', active: 'camera' },
  chat: { label: 'Mesajlar', icon: 'chatbubbles-outline', active: 'chatbubbles' },
};

/** Bottom bar for the client (danışan) screens. */
export function MemberTabBar(props: BottomTabBarProps) {
  const unread = useMemberMe().data?.unreadMessages ?? 0;
  return <TabBarBase {...props} tabs={TABS} badges={{ chat: unread }} />;
}
