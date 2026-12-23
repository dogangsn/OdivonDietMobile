import type { Tone } from '@/theme/tokens';
import { ApiError, API_BASE_URL } from './http';
import type { Channel, Consultation, Measurement, MemberRequest, Message, Plan, RequestType, Task } from './types';

export type MealSlot = 'breakfast' | 'snack_am' | 'lunch' | 'snack_pm' | 'dinner' | 'night';
export type MealRating = 'great' | 'ok' | 'attention';

export const MEAL_SLOT_LABELS: Record<MealSlot, string> = {
  breakfast: 'Kahvaltı',
  snack_am: 'Ara öğün (kuşluk)',
  lunch: 'Öğle',
  snack_pm: 'Ara öğün (ikindi)',
  dinner: 'Akşam',
  night: 'Gece',
};

export const MEAL_RATING_LABELS: Record<MealRating, string> = {
  great: 'Harika',
  ok: 'İdare eder',
  attention: 'Dikkat',
};

export const MEAL_RATING_TONES: Record<MealRating, Tone> = { great: 'positive', ok: 'warning', attention: 'danger' };

/** `/diet/portal/me` */
export interface MemberMe {
  client: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    startWeightKg: number;
    targetWeightKg: number;
    currentWeightKg: number;
    goalProgressPct: number | null;
    allergies?: string[];
    waterTargetL?: number | null;
  };
  clinic: { name: string };
  dietitian: { id: string; name: string } | null;
  activePlan: Plan | null;
  nextConsultation: Consultation | null;
  openTasks: number;
  unreadMessages: number;
}

export interface MealLog {
  id: string;
  date: string;
  slot: MealSlot;
  time: string | null;
  note: string;
  photo: string | null;
  rating: MealRating | null;
  comment: string;
  reviewedAt: string | null;
  createdAt: string;
}

/** A meal log as staff see it. */
export interface StaffMealLog extends MealLog {
  clientId: string;
}

export interface NewMemberRequest {
  type: RequestType;
  subject: string;
  detail?: string;
  preferredDate?: string;
  preferredTime?: string;
  preferredChannel?: Channel;
}

export interface LoyaltyInfo {
  rules: { enabled: boolean; stampsForReward: number; rewardText: string; pointsPerConsultation: number; pointsPerSurvey: number };
  card: { points: number; stamps: number; rewardsEarned: number };
}

export interface ConsentFormInfo {
  title: string;
  text: string;
  version: string;
  signed: { signedAt: string; formVersion: string } | null;
}

/** What the client (danışan) app needs: MainAPI `/diet/portal/*`. */
export interface MemberApi {
  me(): Promise<MemberMe>;
  plans(): Promise<Plan[]>;
  measurements(): Promise<Measurement[]>;
  addWeight(weightKg: number, note?: string): Promise<Measurement>;
  consultations(): Promise<Consultation[]>;
  messages(): Promise<Message[]>;
  sendMessage(body: string): Promise<Message>;
  markRead(): Promise<unknown>;
  tasks(): Promise<Task[]>;
  completeTask(id: string, note?: string): Promise<Task>;
  mealLogs(): Promise<MealLog[]>;
  addMealLog(input: { date: string; slot: MealSlot; time?: string; note?: string; photo?: string }): Promise<MealLog>;
  pendingSurvey(): Promise<{ consultationId: string; at: string } | null>;
  submitSurvey(input: { score: number; comment?: string; consultationId?: string }): Promise<{ googleReviewUrl: string | null }>;
  consentForm(): Promise<ConsentFormInfo>;
  signConsent(input: { fullName: string; signature: string; formVersion: string; accepted: true }): Promise<{ signedAt: string; formVersion: string }>;
  loyalty(): Promise<LoyaltyInfo>;
  requests(): Promise<MemberRequest[]>;
  createRequest(input: NewMemberRequest): Promise<MemberRequest>;
}

export function createMemberApi(token: () => Promise<string | null>): MemberApi {
  async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
    const idToken = await token();
    const response = await fetch(`${API_BASE_URL}/diet/portal${path}`, {
      method,
      headers: {
        Accept: 'application/json',
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(idToken ? { Authorization: `Bearer ${idToken}` } : {}),
        'X-Client-Platform': 'odivon-diet-mobile',
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const json = (await response.json().catch(() => null)) as
      | { success?: boolean; data?: T; error?: { code?: string; message?: string } }
      | null;
    if (!response.ok || json?.success === false) {
      throw new ApiError(response.status, json?.error?.code ?? 'HTTP_ERROR', json?.error?.message ?? 'Sunucuya ulaşılamadı. Lütfen tekrar deneyin.');
    }
    // `data: null` is an answer ("nothing pending"), not a missing envelope.
    return (json && 'data' in json ? json.data : json) as T;
  }
  const get = <T,>(path: string) => request<T>('GET', path);
  const post = <T,>(path: string, body?: unknown) => request<T>('POST', path, body ?? {});

  return {
    me: () => get('/me'),
    plans: () => get('/plans'),
    measurements: () => get('/measurements'),
    addWeight: (weightKg, note) => post('/measurements', { weightKg, note }),
    consultations: () => get('/consultations'),
    messages: () => get('/messages?limit=200'),
    sendMessage: (body) => post('/messages', { body }),
    markRead: () => post('/messages/read'),
    tasks: () => get('/tasks'),
    completeTask: (id, note) => post(`/tasks/${encodeURIComponent(id)}/complete`, { note }),
    mealLogs: () => get('/meal-logs'),
    addMealLog: (input) => post('/meal-logs', input),
    pendingSurvey: () => get('/survey'),
    submitSurvey: (input) => post('/survey', input),
    consentForm: () => get('/consent-form'),
    signConsent: (input) => post('/consent-form', input),
    loyalty: () => get('/loyalty'),
    requests: () => get('/requests'),
    createRequest: (input) => post('/requests', input),
  };
}
