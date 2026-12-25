import { BricolageGrotesque_700Bold, BricolageGrotesque_800ExtraBold } from '@expo-google-fonts/bricolage-grotesque';
import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/plus-jakarta-sans';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useSession } from '@/auth/session';
import { Opening } from '@/features/Opening';
import { useWelcome } from '@/features/welcome';
import { AppThemeProvider, useAppTheme } from '@/theme/theme';

SplashScreen.preventAutoHideAsync().catch(() => undefined);

function RootStack() {
  const { colors, isDark } = useAppTheme();
  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg }, animation: 'slide_from_right' }}>
        <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
        <Stack.Screen name="member" options={{ animation: 'fade' }} />
        <Stack.Screen name="welcome" options={{ animation: 'fade' }} />
        <Stack.Screen name="login" options={{ animation: 'fade' }} />
        <Stack.Screen name="quick" options={{ presentation: 'transparentModal', animation: 'fade' }} />
        <Stack.Screen name="client/new" options={{ presentation: 'modal' }} />
        <Stack.Screen name="measure/[id]" options={{ presentation: 'modal' }} />
        <Stack.Screen name="consultation/new" options={{ presentation: 'modal' }} />
        <Stack.Screen name="task/new" options={{ presentation: 'modal' }} />
        <Stack.Screen name="chat/new" options={{ presentation: 'modal' }} />
        <Stack.Screen name="staff/new" options={{ presentation: 'modal' }} />
        <Stack.Screen name="plan/edit" options={{ presentation: 'modal' }} />
        <Stack.Screen name="food/new" options={{ presentation: 'modal' }} />
        <Stack.Screen name="lab/new" options={{ presentation: 'modal' }} />
        <Stack.Screen name="my-requests/new" options={{ presentation: 'modal' }} />
        <Stack.Screen name="consent" options={{ presentation: 'modal' }} />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
    BricolageGrotesque_700Bold,
    BricolageGrotesque_800ExtraBold,
  });
  const ready = useSession((s) => s.ready);
  const hydrate = useSession((s) => s.hydrate);
  const welcomeReady = useWelcome((s) => s.ready);
  const loadWelcome = useWelcome((s) => s.load);
  // The long opening, with the name, is for people who are not signed in.
  const signedOut = useSession((s) => s.mode === null);
  const [queryClient] = useState(
    () => new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, retry: 1 } } }),
  );

  useEffect(() => {
    hydrate();
    loadWelcome();
  }, [hydrate, loadWelcome]);

  // `Opening` hides the native splash screen once it is drawn.
  if (!fontsLoaded || !ready || !welcomeReady) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <AppThemeProvider>
            <RootStack />
            <Opening full={signedOut} />
          </AppThemeProvider>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
