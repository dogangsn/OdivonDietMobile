import Constants from 'expo-constants';
import { SEED_FOODS } from '@/domain/foods';
import { mergeFoods, type FoodItem, type LabPanel } from '@/domain/nutrition';
import type { DietApi } from './port';

export const API_BASE_URL: string =
  process.env.EXPO_PUBLIC_API_BASE_URL ?? (Constants.expoConfig?.extra?.apiBaseUrl as string | undefined) ?? 'https://mainapi.odivon.com/api/v1';

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

type TokenProvider = () => Promise<string | null>;

function query(params?: Record<string, string | undefined>): string {
  if (!params) return '';
  const entries = Object.entries(params).filter(([, v]) => v !== undefined && v !== '') as [string, string][];
  return entries.length ? `?${new URLSearchParams(entries).toString()}` : '';
}

/** MainAPI client: Firebase ID token, `{ success, data }` envelope, Turkish error messages. */
export function createHttpApi(token: TokenProvider): DietApi {
  async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
    const idToken = await token();
    const response = await fetch(`${API_BASE_URL}${path}`, {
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
      throw new ApiError(
        response.status,
        json?.error?.code ?? 'HTTP_ERROR',
        json?.error?.message ?? 'Sunucuya ulaşılamadı. Lütfen tekrar deneyin.',
      );
    }
    // `data: null` is an answer ("nothing pending"), not a missing envelope.
    return (json && 'data' in json ? json.data : json) as T;
  }
  const get = <T,>(path: string) => request<T>('GET', path);
  const post = <T,>(path: string, body?: unknown) => request<T>('POST', path, body ?? {});
  const patch = <T,>(path: string, body: unknown) => request<T>('PATCH', path, body);

  /** Web panel sync endpoint. It answers 200 even when a record is refused, so check the list. */
  const saveRecord = async (kind: 'foods' | 'labs', record: FoodItem | LabPanel) => {
    const result = await post<{ rejected?: { reason: string }[] }>('/diet/workspace/changes', { [kind]: { upsert: [record] } });
    const refused = result.rejected?.[0];
    if (refused) throw new ApiError(422, 'DIET_RECORD_REJECTED', refused.reason);
    return result;
  };

  return {
    me: () => get('/identity/me'),
    dashboard: () => get('/diet/dashboard'),
    adminSummary: () => get('/diet/admin/summary'),
    clients: (p) => get(`/diet/clients${query(p)}`),
    clientOverview: (id) => get(`/diet/clients/${id}/overview`),
    createClient: (input) => post('/diet/clients', input),
    addMeasurement: (clientId, input) => post(`/diet/clients/${clientId}/measurements`, input),
    consultations: (p) => get(`/diet/consultations${query(p)}`),
    createConsultation: (input) => post('/diet/consultations', input),
    updateConsultation: (id, input) => patch(`/diet/consultations/${id}`, input),
    conversations: () => get('/diet/conversations'),
    messages: (clientId) => get(`/diet/conversations/${clientId}/messages`),
    sendMessage: (clientId, body) => post(`/diet/conversations/${clientId}/messages`, { body }),
    markRead: (clientId) => post(`/diet/conversations/${clientId}/read`),
    tasks: (p) => get(`/diet/tasks${query(p)}`),
    createTask: (clientId, input) => post(`/diet/clients/${clientId}/tasks`, input),
    updateTask: (id, input) => patch(`/diet/tasks/${id}`, input),
    requests: (p) => get(`/diet/requests${query(p)}`),
    updateRequest: (id, input) => patch(`/diet/requests/${id}`, input),
    invitePortal: (clientId) => post(`/diet/clients/${clientId}/portal/invite`),
    disablePortal: (clientId) => post(`/diet/clients/${clientId}/portal/disable`),
    staff: () => get('/diet/staff'),
    inviteStaff: (input) => post('/diet/staff', input),
    resendStaffInvite: (uid) => post(`/diet/staff/${uid}/invite`),
    updateStaff: (uid, input) => patch(`/diet/staff/${uid}`, input),
    plans: (p) => get(`/diet/plans${query(p)}`),
    plan: (id) => get(`/diet/plans/${id}`),
    createPlan: (input) => post('/diet/plans', input),
    updatePlan: (id, input) => patch(`/diet/plans/${id}`, input),
    mealLogs: (p) => get(`/diet/meal-logs${query(p)}`),
    reviewMealLog: (id, input) => patch(`/diet/meal-logs/${id}/review`, input),
    library: async () => {
      const ws = await get<{ foods?: FoodItem[]; removedFoodIds?: string[]; labs?: LabPanel[] }>('/diet/workspace');
      return { foods: mergeFoods(SEED_FOODS, ws.foods ?? [], ws.removedFoodIds ?? []), labs: ws.labs ?? [] };
    },
    saveFood: (food) => saveRecord('foods', food),
    saveLab: (panel) => saveRecord('labs', panel),
    registerDevice: (token, platform) => post('/diet/devices', { token, platform }),
  };
}
