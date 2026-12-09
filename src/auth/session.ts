import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { create } from 'zustand';
import { createDemoApi } from '@/api/demo';
import { ApiError, createHttpApi } from '@/api/http';
import { createMemberApi, type MemberApi } from '@/api/member';
import type { DietApi } from '@/api/port';
import { refreshIdToken, signInWithPassword, type FirebaseTokens } from './firebase';

const KEY = 'odivon.session';

type Mode = 'demo' | 'live' | 'member';

interface StoredSession {
  mode: Mode;
  tokens?: FirebaseTokens;
}

interface SessionState {
  ready: boolean;
  mode: Mode | null;
  api: DietApi | null;
  /** Client (danışan) account: only `/diet/portal/*`. */
  memberApi: MemberApi | null;
  hydrate: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  startDemo: () => Promise<void>;
  signOut: () => Promise<void>;
}

async function save(value: StoredSession | null) {
  try {
    if (Platform.OS === 'web') {
      if (value) localStorage.setItem(KEY, JSON.stringify(value));
      else localStorage.removeItem(KEY);
      return;
    }
    if (value) await SecureStore.setItemAsync(KEY, JSON.stringify(value));
    else await SecureStore.deleteItemAsync(KEY);
  } catch {
    // Storage can be unavailable (private browsing); the session then lasts until the app closes.
  }
}

async function load(): Promise<StoredSession | null> {
  try {
    const raw = Platform.OS === 'web' ? localStorage.getItem(KEY) : await SecureStore.getItemAsync(KEY);
    return raw ? (JSON.parse(raw) as StoredSession) : null;
  } catch {
    return null;
  }
}

function tokenProvider(initial: FirebaseTokens, mode: Mode): () => Promise<string> {
  let tokens = initial;
  return async () => {
    if (Date.now() > tokens.expiresAt - 60_000) {
      tokens = await refreshIdToken(tokens.refreshToken);
      await save({ mode, tokens });
    }
    return tokens.idToken;
  };
}

function liveApi(initial: FirebaseTokens): DietApi {
  return createHttpApi(tokenProvider(initial, 'live'));
}

export const useSession = create<SessionState>((set) => ({
  ready: false,
  mode: null,
  api: null,
  memberApi: null,
  hydrate: async () => {
    const stored = await load();
    if (stored?.mode === 'demo') set({ ready: true, mode: 'demo', api: createDemoApi() });
    else if (stored?.mode === 'live' && stored.tokens) set({ ready: true, mode: 'live', api: liveApi(stored.tokens) });
    else if (stored?.mode === 'member' && stored.tokens)
      set({ ready: true, mode: 'member', memberApi: createMemberApi(tokenProvider(stored.tokens, 'member')) });
    else set({ ready: true });
  },
  signIn: async (email, password) => {
    const tokens = await signInWithPassword(email, password);
    const api = liveApi(tokens);
    // Make sure MainAPI accepts this account (tenant, diet module, verified e-mail) before entering the app.
    let me;
    try {
      me = await api.me();
    } catch (e) {
      throw new Error(describeApiError(e));
    }
    if (me.accountType === 'diet_member') {
      // Danışan: the app switches to the client screens (plan, öğün günlüğü, mesajlar).
      const memberApi = createMemberApi(tokenProvider(tokens, 'member'));
      try {
        await memberApi.me();
      } catch (e) {
        throw new Error(describeApiError(e));
      }
      await save({ mode: 'member', tokens });
      set({ mode: 'member', memberApi, api: null });
      return;
    }
    if (me.accountType === 'gym_member') {
      throw new Error('Bu hesap bir spor salonu üyeliğine ait. OdivonDiet danışan hesabınızla giriş yapın.');
    }
    try {
      await api.dashboard();
    } catch (e) {
      throw new Error(describeApiError(e));
    }
    await save({ mode: 'live', tokens });
    set({ mode: 'live', api, memberApi: null });
  },
  startDemo: async () => {
    await save({ mode: 'demo' });
    set({ mode: 'demo', api: createDemoApi() });
  },
  signOut: async () => {
    await save(null);
    set({ mode: null, api: null, memberApi: null });
  },
}));

/** Used while signed out: screens still mounted during the sign-out transition must not crash. */
const signedOutApi = new Proxy({} as DietApi, {
  get: () => () => Promise.reject(new Error('Oturum kapalı')),
});

const signedOutMemberApi = new Proxy({} as MemberApi, {
  get: () => () => Promise.reject(new Error('Oturum kapalı')),
});

export function useMemberApi(): MemberApi {
  const api = useSession((s) => s.memberApi);
  return api ?? signedOutMemberApi;
}

export function useApi(): DietApi {
  const api = useSession((s) => s.api);
  return api ?? signedOutApi;
}

const API_MESSAGES: Record<string, string> = {
  TENANT_NOT_FOUND: 'Hesabınız MainAPI\'de bir işletmeye bağlı değil. Yöneticinizden sizi personel olarak eklemesini isteyin.',
  EMAIL_NOT_VERIFIED: 'E-posta adresiniz doğrulanmamış. Gelen kutunuzdaki doğrulama bağlantısına tıklayın.',
  FORBIDDEN_MODULE: 'İşletmenizde OdivonDiet ürünü açık değil.',
  SUBSCRIPTION_REQUIRED: 'İşletmenizin aboneliği aktif değil. Web panelden aboneliği yenileyin.',
  FORBIDDEN_PERMISSION: 'Bu uygulamayı kullanma yetkiniz yok. Yöneticinizden rol atamasını isteyin.',
  FORBIDDEN_ROLE: 'Bu uygulamayı kullanma yetkiniz yok. Yöneticinizden rol atamasını isteyin.',
  INVALID_TOKEN: 'Oturum doğrulanamadı (Firebase projesi uyuşmuyor olabilir).',
  AUTH_REQUIRED: 'Oturum doğrulanamadı.',
  CLIENT_UPGRADE_REQUIRED: 'Uygulamanın yeni sürümünü yükleyin.',
  DIET_PORTAL_FORBIDDEN: 'Danışan erişiminiz kapalı. Diyetisyeninizle iletişime geçin.',
};

function describeApiError(e: unknown): string {
  if (e instanceof ApiError) {
    const text = API_MESSAGES[e.code] ?? e.message;
    return `${text} (kod: ${e.code}, ${e.status})`;
  }
  return 'MainAPI\'ye ulaşılamadı. İnternet bağlantınızı kontrol edin.';
}
