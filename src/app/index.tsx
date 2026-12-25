import { Redirect } from 'expo-router';
import { useSession } from '@/auth/session';
import { useWelcome } from '@/features/welcome';

export default function Index() {
  const mode = useSession((s) => s.mode);
  const welcomed = useWelcome((s) => s.seen);
  return <Redirect href={mode === 'member' ? '/member' : mode ? '/(tabs)' : welcomed ? '/login' : '/welcome'} />;
}
