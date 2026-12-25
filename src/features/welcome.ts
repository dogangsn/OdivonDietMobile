import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';

const KEY = 'odivon.welcomed';

interface WelcomeState {
  ready: boolean;
  /** The introduction was finished or skipped on this phone. */
  seen: boolean;
  /** The opening animation is over and the screen below is visible. */
  revealed: boolean;
  load: () => Promise<void>;
  markSeen: () => void;
  reveal: () => void;
}

export const useWelcome = create<WelcomeState>((set) => ({
  ready: false,
  seen: false,
  revealed: false,
  load: async () => {
    const stored = await AsyncStorage.getItem(KEY).catch(() => null);
    set({ ready: true, seen: stored !== null });
  },
  markSeen: () => {
    set({ seen: true });
    AsyncStorage.setItem(KEY, '1').catch(() => undefined);
  },
  reveal: () => set({ revealed: true }),
}));
