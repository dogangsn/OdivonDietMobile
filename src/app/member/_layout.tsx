import { Redirect } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { useSession } from '@/auth/session';
import { MemberTabBar } from '@/features/MemberTabBar';
import { useAppTheme } from '@/theme/theme';

export default function MemberLayout() {
  const mode = useSession((s) => s.mode);
  const { colors } = useAppTheme();
  if (!mode) return <Redirect href="/login" />;
  if (mode !== 'member') return <Redirect href="/(tabs)" />;
  return (
    <Tabs tabBar={(props) => <MemberTabBar {...props} />} screenOptions={{ headerShown: false, animation: 'shift', sceneStyle: { backgroundColor: colors.bg } }}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="plan" />
      <Tabs.Screen name="meals" />
      <Tabs.Screen name="chat" />
    </Tabs>
  );
}
