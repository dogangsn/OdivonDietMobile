import type { Client, Meal, Program } from '@/api/types';
import type { Tone } from '@/theme/tokens';

/**
 * Nutrition domain shared with the web panel (OdivonDiet `diet.models.ts` / `diet-calc.ts`).
 * Keep names, ids and formulas identical: both apps read and write the same plans.
 */

export type FoodCategory =
  | 'kahvaltilik'
  | 'sut_urunleri'
  | 'et_balik_tavuk'
  | 'tahil_ekmek'
  | 'kurubaklagil'
  | 'sebze'
  | 'meyve'
  | 'yag_kuruyemis'
  | 'yemek'
  | 'icecek'
  | 'paketli';

export type ExchangeGroup =
  | 'sut'
  | 'et'
  | 'ekmek'
  | 'sebze'
  | 'meyve'
  | 'yag'
  | 'kurubaklagil'
  | 'serbest';

export type GlycemicIndex = 'low' | 'medium' | 'high';

export interface FoodItem {
  readonly id: string;
  readonly name: string;
  readonly brand?: string;
  readonly category: FoodCategory;
  readonly exchange: ExchangeGroup;
  readonly unit: string;
  readonly grams: number;
  readonly kcal: number;
  readonly proteinG: number;
  readonly carbG: number;
  readonly fatG: number;
  readonly fiberG: number;
  readonly gi: GlycemicIndex;
  readonly allergens: readonly string[];
  readonly isCustom?: boolean;
}

export interface MealFoodItem {
  readonly foodId: string;
  readonly name: string;
  readonly unit: string;
  readonly portions: number;
  readonly grams: number;
  readonly kcal: number;
  readonly proteinG: number;
  readonly carbG: number;
  readonly fatG: number;
  readonly fiberG: number;
  readonly exchange: ExchangeGroup;
  readonly alternative?: string;
}

export interface LabPanel {
  readonly id: string;
  readonly clientId: string;
  readonly date: string;
  readonly fastingGlucoseMgDl: number | null;
  readonly fastingInsulinUiuMl: number | null;
  readonly hba1cPct: number | null;
  readonly triglyceridesMgDl: number | null;
  readonly hdlMgDl: number | null;
  readonly ldlMgDl: number | null;
  readonly ferritinNgMl: number | null;
  readonly vitaminDNgMl: number | null;
  readonly vitaminB12PgMl: number | null;
  readonly tshMiuL: number | null;
  readonly uricAcidMgDl: number | null;
  readonly crpMgL: number | null;
  readonly note?: string;
}

export const FOOD_CATEGORY_LABELS: Record<FoodCategory, string> = {
  kahvaltilik: 'Kahvaltılık & Yumurta',
  sut_urunleri: 'Süt, Yoğurt & Peynir',
  et_balik_tavuk: 'Et, Tavuk & Balık',
  tahil_ekmek: 'Tahıl, Ekmek & Yulaf',
  kurubaklagil: 'Kurubaklagiller',
  sebze: 'Sebze & Salata',
  meyve: 'Taze & Kuru Meyveler',
  yag_kuruyemis: 'Sağlıklı Yağ & Kuruyemiş',
  yemek: 'Ev & Klinik Yemekleri',
  icecek: 'İçecek & Fonksiyonel Destek',
  paketli: 'Paketli & Sporcu Ürünleri',
};

export const EXCHANGE_GROUP_LABELS: Record<ExchangeGroup, string> = {
  sut: 'Süt Değişimi',
  et: 'Et / Peynir Değişimi',
  ekmek: 'Ekmek / Tahıl Değişimi',
  sebze: 'Sebze Değişimi',
  meyve: 'Meyve Değişimi',
  yag: 'Yağ / Kuruyemiş Değişimi',
  kurubaklagil: 'Kurubaklagil Değişimi',
  serbest: 'Serbest Grup',
};

export const GI_LABELS: Record<GlycemicIndex, string> = {
  low: 'Düşük Gİ',
  medium: 'Orta Gİ',
  high: 'Yüksek Gİ',
};

export function ageFrom(birthDate: string, today = new Date()): number {
  if (!birthDate) return 0;
  const birth = new Date(birthDate);
  if (Number.isNaN(birth.getTime())) return 0;
  let age = today.getFullYear() - birth.getFullYear();
  const beforeBirthday =
    today.getMonth() < birth.getMonth() ||
    (today.getMonth() === birth.getMonth() && today.getDate() < birth.getDate());
  if (beforeBirthday) age--;
  return Math.max(0, age);
}

/** Mifflin-St Jeor basal metabolic rate, kcal/day. */
export function bmr(sex: Client['sex'], weightKg: number, heightCm: number, age: number): number {
  if (!(weightKg > 0) || !(heightCm > 0) || !Number.isFinite(age)) return 0;
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age;
  return Math.max(0, Math.round(sex === 'male' ? base + 5 : base - 161));
}

/** HOMA-IR insulin resistance index: (Fasting Glucose mg/dL * Fasting Insulin uIU/mL) / 405. */
export function homaIr(
  fastingGlucoseMgDl: number | null | undefined,
  fastingInsulinUiuMl: number | null | undefined,
): { value: number | null; label: string; tone: Tone; recommendation: string } {
  if (!fastingGlucoseMgDl || !fastingInsulinUiuMl) {
    return {
      value: null,
      label: 'Veri bekleniyor',
      tone: 'neutral',
      recommendation: 'Açlık glukozu ve açlık insülini girildiğinde otomatik hesaplanır.',
    };
  }
  const value = round2((fastingGlucoseMgDl * fastingInsulinUiuMl) / 405);
  if (value < 1.9) {
    return {
      value,
      label: 'İnsülin duyarlılığı normal',
      tone: 'positive',
      recommendation: 'Mevcut kompleks karbonhidrat ve lif dengesi korunabilir.',
    };
  }
  if (value <= 2.5) {
    return {
      value,
      label: 'Sınırda insülin direnci',
      tone: 'warning',
      recommendation:
        'Düşük Gİ tahıllar, öğünlerde önce sebze/protein sıralaması ve akşam 19:30 sonrası karbonhidrat kısıtlaması önerilir.',
    };
  }
  return {
    value,
    label: 'Klinik insülin direnci (>2,5)',
    tone: 'danger',
    recommendation:
      'Rafine karbonhidratları tamamen çıkarın, günlük çözünür lifi ≥30 g düzeyine çıkarın, öğün sonrası 15 dk yürüyüş ve 14:10 sirkadiyen beslenme penceresi uygulayın.',
  };
}

/** TG / HDL atherogenic ratio (surrogate marker for small dense LDL & metabolic syndrome). */
export function atherogenicIndex(
  triglyceridesMgDl: number | null | undefined,
  hdlMgDl: number | null | undefined,
): { ratio: number | null; label: string; tone: Tone; recommendation: string } {
  if (!triglyceridesMgDl || !hdlMgDl || hdlMgDl <= 0) {
    return {
      ratio: null,
      label: 'Veri bekleniyor',
      tone: 'neutral',
      recommendation: 'Trigliserid ve HDL değerleri girildiğinde hesaplanır.',
    };
  }
  const ratio = round2(triglyceridesMgDl / hdlMgDl);
  if (ratio < 2.0) {
    return {
      ratio,
      label: 'Optimal kardiyometabolik profil (<2,0)',
      tone: 'positive',
      recommendation: 'Tekli doymamış yağ (zeytinyağı) ve omega-3 dengesi ideal.',
    };
  }
  if (ratio <= 3.5) {
    return {
      ratio,
      label: 'Orta aterojenik risk (2,0–3,5)',
      tone: 'warning',
      recommendation:
        'Fruktoz/basit şeker yükünü azaltın; haftada 2–3 kez yağlı balık veya 2000 mg EPA+DHA ekleyin.',
    };
  }
  return {
    ratio,
    label: 'Yüksek aterojenik risk (>3,5)',
    tone: 'danger',
    recommendation:
      'Küçük yoğun LDL riski yüksek: rafine un/şeker kesilmeli, MUFA/PUFA oranı artırılmalı ve alkol/meyve suyu sıfırlanmalıdır.',
  };
}

/** Scales a FoodItem by portion multiplier into a MealFoodItem. */
export function scaleFoodItem(
  food: FoodItem,
  portions: number,
  alternative?: string,
): MealFoodItem {
  const factor = Math.max(0.1, portions);
  return {
    foodId: food.id,
    name: food.name,
    unit: food.unit,
    portions: round1(factor),
    grams: Math.round(food.grams * factor),
    kcal: Math.round(food.kcal * factor),
    proteinG: round1(food.proteinG * factor),
    carbG: round1(food.carbG * factor),
    fatG: round1(food.fatG * factor),
    fiberG: round1(food.fiberG * factor),
    exchange: food.exchange,
    alternative,
  };
}

/** A starting energy target for a program; the dietitian can always override it. */
export function suggestedKcal(tdeeValue: number, program: Program): number {
  const delta: Record<Program, number> = {
    weight_loss: -500,
    weight_gain: 350,
    sports: 250,
    clinical: 0,
    healthy: 0,
  };
  return Math.round((tdeeValue + delta[program]) / 10) * 10;
}

/**
 * Same exchange group alternatives for a plan item, scaled so the exchange count stays the
 * same (one food unit = one exchange). Foods with one of the client's allergens, the item
 * itself and the free group are left out; the closest calorie match comes first.
 */
export function equivalentFoods(
  item: MealFoodItem,
  foods: readonly FoodItem[],
  allergies: readonly string[] = [],
  limit = 4,
): EquivalentFood[] {
  if (item.exchange === 'serbest') return [];
  const blocked = allergies.map((a) => a.toLocaleLowerCase('tr'));
  return foods
    .filter((f) => f.exchange === item.exchange && f.id !== item.foodId && f.name !== item.name)
    .filter((f) => !f.allergens.some((a) => blocked.includes(a.toLocaleLowerCase('tr'))))
    .map((food) => ({
      food,
      portions: item.portions,
      grams: Math.round(food.grams * item.portions),
      kcal: Math.round(food.kcal * item.portions),
    }))
    .sort((a, b) => Math.abs(a.kcal - item.kcal) - Math.abs(b.kcal - item.kcal))
    .slice(0, limit);
}

/** Applies a member's chosen replacement to a plan item. */
export function swapMealItem(item: MealFoodItem, eq: EquivalentFood): MealFoodItem {
  const p = eq.portions;
  return {
    ...item,
    foodId: eq.food.id,
    name: eq.food.name,
    unit: eq.food.unit,
    grams: eq.grams,
    kcal: eq.kcal,
    proteinG: round1(eq.food.proteinG * p),
    carbG: round1(eq.food.carbG * p),
    fatG: round1(eq.food.fatG * p),
    fiberG: round1(eq.food.fiberG * p),
    alternative: `${item.name} yerine`,
  };
}

export function isoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

export function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/** A same-group replacement for a plan item ("Bunu yiyemiyorum"). */
export interface EquivalentFood {
  readonly food: FoodItem;
  readonly portions: number;
  readonly grams: number;
  readonly kcal: number;
}

export interface GroceryListItem {
  readonly foodId: string;
  readonly name: string;
  readonly exchange: ExchangeGroup;
  readonly unit: string;
  readonly totalPortions: number;
  readonly totalGrams: number;
  readonly totalKcal: number;
}

/** Calories, macros, fiber and exchange counts of a day. */
export function summarizeMeals(meals: readonly Meal[]): MealPlanNutritionSummary {
  let kcal = 0;
  let proteinG = 0;
  let carbG = 0;
  let fatG = 0;
  let fiberG = 0;
  let itemCount = 0;
  const exchangeCounts: Record<ExchangeGroup, number> = {
    sut: 0,
    et: 0,
    ekmek: 0,
    sebze: 0,
    meyve: 0,
    yag: 0,
    kurubaklagil: 0,
    serbest: 0,
  };

  for (const meal of meals) {
    if (meal.items && meal.items.length > 0) {
      for (const item of meal.items) {
        kcal += item.kcal;
        proteinG += item.proteinG;
        carbG += item.carbG;
        fatG += item.fatG;
        fiberG += item.fiberG;
        itemCount++;
        exchangeCounts[item.exchange] = round1(
          (exchangeCounts[item.exchange] ?? 0) + item.portions,
        );
      }
    } else {
      kcal += meal.kcal;
      proteinG += meal.proteinG ?? 0;
      carbG += meal.carbG ?? 0;
      fatG += meal.fatG ?? 0;
      fiberG += meal.fiberG ?? 0;
    }
  }

  const pKcal = proteinG * 4;
  const cKcal = carbG * 4;
  const fKcal = fatG * 9;
  const macroEnergy = pKcal + cKcal + fKcal;

  let proteinPct = 25;
  let carbPct = 45;
  let fatPct = 30;
  if (macroEnergy > 0) {
    proteinPct = Math.round((pKcal / macroEnergy) * 100);
    carbPct = Math.round((cKcal / macroEnergy) * 100);
    fatPct = Math.max(0, 100 - proteinPct - carbPct);
  }

  return {
    kcal: Math.round(kcal),
    proteinG: round1(proteinG),
    carbG: round1(carbG),
    fatG: round1(fatG),
    fiberG: round1(fiberG),
    proteinPct,
    carbPct,
    fatPct,
    itemCount,
    exchangeCounts,
  };
}

/** All plan items over N days as one shopping list. */
export function buildGroceryList(meals: readonly Meal[], days = 7): GroceryListItem[] {
  const map = new Map<string, GroceryListItem>();
  const multiplier = Math.max(1, days);

  for (const meal of meals) {
    for (const item of meal.items ?? []) {
      const existing = map.get(item.foodId);
      if (existing) {
        map.set(item.foodId, {
          ...existing,
          totalPortions: round1(existing.totalPortions + item.portions * multiplier),
          totalGrams: Math.round(existing.totalGrams + item.grams * multiplier),
          totalKcal: Math.round(existing.totalKcal + item.kcal * multiplier),
        });
      } else {
        map.set(item.foodId, {
          foodId: item.foodId,
          name: item.name,
          exchange: item.exchange,
          unit: item.unit,
          totalPortions: round1(item.portions * multiplier),
          totalGrams: Math.round(item.grams * multiplier),
          totalKcal: Math.round(item.kcal * multiplier),
        });
      }
    }
  }

  return [...map.values()].sort((a, b) => b.totalGrams - a.totalGrams);
}

export interface MealPlanNutritionSummary {
  readonly kcal: number;
  readonly proteinG: number;
  readonly carbG: number;
  readonly fatG: number;
  readonly fiberG: number;
  readonly proteinPct: number;
  readonly carbPct: number;
  readonly fatPct: number;
  readonly itemCount: number;
  readonly exchangeCounts: Record<ExchangeGroup, number>;
}

const ACTIVITY_FACTORS: Record<string, number> = { sedentary: 1.2, light: 1.375, moderate: 1.55, active: 1.725, very_active: 1.9 };
/** Used only when the client's birth date is unknown; the UI says so. */
export const ASSUMED_AGE = 35;

/** BMR, daily need and the suggested target for the client's program. */
export function energyNeeds(client: Client) {
  const known = ageFrom(client.birthDate ?? '');
  const age = known || ASSUMED_AGE;
  const base = bmr(client.sex, client.currentWeightKg, client.heightCm, age);
  const tdee = Math.round(base * (ACTIVITY_FACTORS[client.activity] ?? 1.375));
  return { bmr: base, tdee, suggested: base ? suggestedKcal(tdee, client.program) : 0, age, ageAssumed: !known };
}

const lower = (value: string) => value.toLocaleLowerCase('tr');

/** Allergens of a food that match the client's recorded allergies (partial match, as on the web). */
export function allergenHits(food: Pick<FoodItem, 'allergens'> | undefined, allergies: readonly string[] = []): string[] {
  const known = allergies.map((a) => lower(a.trim())).filter(Boolean);
  return (food?.allergens ?? []).filter((a) => known.some((k) => k.includes(lower(a)) || lower(a).includes(k)));
}

/** Recalculates an item for a new portion count. Works for foods that left the library too. */
export function changePortions(item: MealFoodItem, portions: number): MealFoodItem {
  const next = Math.max(0.5, round1(portions));
  const factor = item.portions > 0 ? next / item.portions : 1;
  return {
    ...item,
    portions: next,
    grams: Math.round(item.grams * factor),
    kcal: Math.round(item.kcal * factor),
    proteinG: round1(item.proteinG * factor),
    carbG: round1(item.carbG * factor),
    fatG: round1(item.fatG * factor),
    fiberG: round1(item.fiberG * factor),
  };
}

/** The clinic's own and edited foods first, then the built-in ones it has not removed. */
export function mergeFoods(builtIn: readonly FoodItem[], own: readonly FoodItem[], removedIds: readonly string[]): FoodItem[] {
  const skip = new Set([...removedIds, ...own.map((f) => f.id)]);
  return [...own, ...builtIn.filter((f) => !skip.has(f.id))];
}
