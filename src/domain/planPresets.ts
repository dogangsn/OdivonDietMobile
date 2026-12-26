import { changePortions, round1, scaleFoodItem, type FoodItem, type MealFoodItem } from './nutrition';

export interface DraftMeal {
  name: string;
  time: string;
  items: MealFoodItem[];
  note?: string;
  /** Kept when the meal has no items (plans written as notes). */
  kcal?: number;
  proteinG?: number;
  carbG?: number;
  fatG?: number;
  fiberG?: number;
}

/** Meal name, time and share of the daily energy (same layouts as the web plan form). */
export const MEAL_LAYOUTS: Record<number, readonly (readonly [string, string, number])[]> = {
  3: [['Kahvaltı', '08:00', 0.3], ['Öğle', '13:00', 0.35], ['Akşam', '19:00', 0.35]],
  4: [['Kahvaltı', '08:00', 0.25], ['Öğle', '13:00', 0.3], ['Ara öğün', '16:00', 0.15], ['Akşam', '19:00', 0.3]],
  5: [['Kahvaltı', '08:00', 0.25], ['Ara öğün', '10:30', 0.1], ['Öğle', '13:00', 0.3], ['Ara öğün', '16:00', 0.1], ['Akşam', '19:00', 0.25]],
  6: [['Kahvaltı', '08:00', 0.2], ['Ara öğün', '10:30', 0.1], ['Öğle', '13:00', 0.25], ['Ara öğün', '16:00', 0.1], ['Akşam', '19:00', 0.25], ['Gece', '21:30', 0.1]],
};

export function emptyMeals(count: number): DraftMeal[] {
  return MEAL_LAYOUTS[count]!.map(([name, time]) => ({ name, time, items: [] }));
}

export interface PlanPreset {
  key: string;
  title: string;
  hint: string;
  macros: readonly [number, number, number];
  /** Food id and portions for each of the five meals. */
  menu: readonly (readonly (readonly [string, number])[])[];
}

export const PLAN_PRESETS: readonly PlanPreset[] = [
  {
    key: 'mediterranean',
    title: 'Akdeniz dengeli plan',
    hint: 'Zeytinyağlı ve balık ağırlıklı',
    macros: [25, 45, 30],
    menu: [
      [['f-egg', 1], ['f-feta', 1], ['f-sourdough', 1.5], ['f-olive', 1]],
      [['f-apple', 1], ['f-almonds', 1]],
      [['f-lentil-soup', 1], ['f-chicken', 1], ['f-basmati', 1], ['f-greens', 1]],
      [['f-kefir', 1], ['f-walnuts', 1]],
      [['f-salmon', 1], ['f-broccoli', 1], ['f-yogurt', 1]],
    ],
  },
  {
    key: 'low-gi',
    title: 'Düşük Gİ, insülin direnci',
    hint: 'Yüksek lif, düşük glisemik indeks',
    macros: [30, 35, 35],
    menu: [
      [['f-omelet', 1], ['f-avocado', 1], ['f-sourdough', 1]],
      [['f-apple', 1], ['f-almonds', 1]],
      [['f-chicken', 1], ['f-quinoa-salad', 1], ['f-greens', 1]],
      [['f-yogurt', 1], ['f-walnuts', 1]],
      [['f-salmon', 1], ['f-artichoke', 1]],
    ],
  },
  {
    key: 'athlete',
    title: 'Yüksek protein, sporcu',
    hint: 'Antrenman günlerini destekler',
    macros: [30, 45, 25],
    menu: [
      [['f-omelet', 1.5], ['f-oats', 2], ['f-banana', 1], ['f-peanut-butter', 1]],
      [['f-yogurt', 1.5], ['f-walnuts', 1]],
      [['f-chicken', 1.5], ['f-basmati', 2], ['f-kefir', 1], ['f-greens', 1]],
      [['f-whey', 1], ['f-banana', 1], ['f-protein-bar', 1]],
      [['f-meatballs', 1.5], ['f-quinoa-salad', 1.5], ['f-kefir', 1]],
    ],
  },
  {
    key: 'gluten-free',
    title: 'Glutensiz plan',
    hint: 'Karabuğday ve kinoa bazlı',
    macros: [25, 40, 35],
    menu: [
      [['f-egg', 2], ['f-feta', 1], ['f-buckwheat-bread', 1.5], ['f-avocado', 1]],
      [['f-apple', 1], ['f-almonds', 1]],
      [['f-chicken', 1], ['f-quinoa-salad', 1], ['f-greens', 1]],
      [['f-berries', 1], ['f-walnuts', 1]],
      [['f-salmon', 1], ['f-artichoke', 1]],
    ],
  },
];

/** Fills five meals from a preset. Foods the clinic removed from its library are left out. */
export function presetMeals(preset: PlanPreset, foods: readonly FoodItem[]): DraftMeal[] {
  const byId = new Map(foods.map((f) => [f.id, f]));
  return MEAL_LAYOUTS[5]!.map(([name, time], i) => ({
    name,
    time,
    items: preset.menu[i]!.flatMap(([id, portions]) => {
      const food = byId.get(id);
      return food ? [scaleFoodItem(food, portions)] : [];
    }),
  }));
}

/** Scales every portion (in half steps) so the menu comes close to the energy target. */
export function fitMealsToKcal(meals: readonly DraftMeal[], targetKcal: number): DraftMeal[] {
  const total = meals.reduce((s, m) => s + m.items.reduce((k, i) => k + i.kcal, 0), 0);
  if (!total || !targetKcal) return [...meals];
  const factor = targetKcal / total;
  return meals.map((m) => ({ ...m, items: m.items.map((i) => changePortions(i, Math.max(0.5, Math.round(i.portions * factor * 2) / 2))) }));
}

/** API meals for a draft: totals from the items, or the stored / shared energy when there are none. */
export function toPlanMeals(meals: readonly DraftMeal[], targetKcal: number) {
  const layout = MEAL_LAYOUTS[meals.length];
  return meals.map((m, i) => {
    const { items, ...rest } = m;
    if (!items.length) return { ...rest, kcal: m.kcal ?? Math.round(targetKcal * (layout?.[i]?.[2] ?? 1 / meals.length)) };
    const sum = (pick: (item: MealFoodItem) => number) => round1(items.reduce((s, x) => s + pick(x), 0));
    return {
      ...rest,
      kcal: Math.round(sum((x) => x.kcal)),
      proteinG: sum((x) => x.proteinG),
      carbG: sum((x) => x.carbG),
      fatG: sum((x) => x.fatG),
      fiberG: sum((x) => x.fiberG),
      items,
    };
  });
}
