import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect } from 'react';
import { create } from 'zustand';
import { isoDate } from '@/domain/nutrition';

/** Small documents the client keeps on this phone only (like the web portal's localStorage). */
const useDocs = create<{ docs: Record<string, unknown> }>(() => ({ docs: {} }));

/** `value` is `fallback` until the stored document is read. Screens that use the same key stay in step. */
export function useLocalDoc<T>(key: string | null, fallback: T): [T, (next: T) => void] {
  const value = useDocs((s) => (key ? (s.docs[key] as T | undefined) : undefined));

  useEffect(() => {
    if (!key || key in useDocs.getState().docs) return;
    AsyncStorage.getItem(key)
      .then((raw) => {
        const stored = raw ? (JSON.parse(raw) as T) : null;
        // A change made while reading wins over the stored copy.
        if (stored) useDocs.setState((s) => (key in s.docs ? s : { docs: { ...s.docs, [key]: stored } }));
      })
      .catch(() => undefined);
  }, [key]);

  const set = useCallback(
    (next: T) => {
      if (!key) return;
      useDocs.setState((s) => ({ docs: { ...s.docs, [key]: next } }));
      AsyncStorage.setItem(key, JSON.stringify(next)).catch(() => undefined);
    },
    [key],
  );
  return [value ?? fallback, set];
}

export type Mood = 'great' | 'good' | 'tired';
export interface DailyHabits {
  waterGlasses: number;
  /** Indexes into the active plan's meals. */
  completedMeals: number[];
  mood: Mood | null;
}
const NO_HABITS: DailyHabits = { waterGlasses: 0, completedMeals: [], mood: null };

export function useDailyHabits(clientId: string | undefined) {
  const [habits, set] = useLocalDoc(clientId ? `odivon:portal-habit:${clientId}:${isoDate(new Date())}` : null, NO_HABITS);
  return {
    habits,
    addWater: (delta: number) => set({ ...habits, waterGlasses: Math.max(0, Math.min(24, habits.waterGlasses + delta)) }),
    toggleMeal: (index: number) =>
      set({ ...habits, completedMeals: habits.completedMeals.includes(index) ? habits.completedMeals.filter((i) => i !== index) : [...habits.completedMeals, index] }),
    setMood: (mood: Mood) => set({ ...habits, mood: habits.mood === mood ? null : mood }),
  };
}

const NO_SWAPS: Record<string, string> = {};
/** The client's own replacements: "mealIndex-itemIndex-foodId" to the chosen food id, per plan. */
export const useSwaps = (clientId: string | undefined, planId: string | undefined) =>
  useLocalDoc(clientId && planId ? `odivon:swaps:${clientId}:${planId}` : null, NO_SWAPS);

const NO_CHECKS: string[] = [];
export const useGroceryChecks = (clientId: string | undefined, planId: string | undefined) =>
  useLocalDoc(clientId && planId ? `odivon:grocery:${clientId}:${planId}` : null, NO_CHECKS);
