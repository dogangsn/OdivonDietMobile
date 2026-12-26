import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useApi } from '@/auth/session';
import type { FoodItem, LabPanel } from '@/domain/nutrition';
import type { MealRating } from '@/api/member';
import type { NewClientInput, NewConsultationInput, NewMeasurementInput, NewTaskInput, PlanInput, RequestStatus, StaffRoleKey } from '@/api/types';

export const keys = {
  me: ['me'] as const,
  dashboard: ['dashboard'] as const,
  admin: ['admin'] as const,
  clients: (search?: string, status?: string) => ['clients', search ?? '', status ?? ''] as const,
  client: (id: string) => ['client', id] as const,
  consultations: (from?: string, to?: string) => ['consultations', from ?? '', to ?? ''] as const,
  conversations: ['conversations'] as const,
  messages: (id: string) => ['messages', id] as const,
  tasks: (status?: string) => ['tasks', status ?? ''] as const,
  requests: ['requests'] as const,
};

export const useMe = () => {
  const api = useApi();
  return useQuery({ queryKey: keys.me, queryFn: () => api.me(), staleTime: 5 * 60_000 });
};
export const useDashboard = () => {
  const api = useApi();
  return useQuery({ queryKey: keys.dashboard, queryFn: () => api.dashboard() });
};
export const useAdminSummary = () => {
  const api = useApi();
  return useQuery({ queryKey: keys.admin, queryFn: () => api.adminSummary() });
};
export const useClients = (search?: string, status?: string) => {
  const api = useApi();
  return useQuery({ queryKey: keys.clients(search, status), queryFn: () => api.clients({ search, status }) });
};
export const useClientOverview = (id: string) => {
  const api = useApi();
  return useQuery({ queryKey: keys.client(id), queryFn: () => api.clientOverview(id) });
};
export const useConsultations = (from?: string, to?: string) => {
  const api = useApi();
  return useQuery({ queryKey: keys.consultations(from, to), queryFn: () => api.consultations({ from, to }) });
};
export const useConversations = () => {
  const api = useApi();
  return useQuery({ queryKey: keys.conversations, queryFn: () => api.conversations(), refetchInterval: 20_000 });
};
export const useMessages = (clientId: string) => {
  const api = useApi();
  return useQuery({ queryKey: keys.messages(clientId), queryFn: () => api.messages(clientId), refetchInterval: 8_000 });
};
export const useTasks = (status?: 'open' | 'done') => {
  const api = useApi();
  return useQuery({ queryKey: keys.tasks(status), queryFn: () => api.tasks({ status }) });
};
export const useRequests = () => {
  const api = useApi();
  return useQuery({ queryKey: keys.requests, queryFn: () => api.requests() });
};

function useInvalidate() {
  const qc = useQueryClient();
  return (...prefixes: string[]) => Promise.all(prefixes.map((p) => qc.invalidateQueries({ queryKey: [p] })));
}

export const useCreateClient = () => {
  const api = useApi();
  const invalidate = useInvalidate();
  return useMutation({ mutationFn: (input: NewClientInput) => api.createClient(input), onSuccess: () => invalidate('clients', 'dashboard') });
};
export const useAddMeasurement = (clientId: string) => {
  const api = useApi();
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (input: NewMeasurementInput) => api.addMeasurement(clientId, input),
    onSuccess: () => invalidate('client', 'clients', 'dashboard'),
  });
};
export const useCreateConsultation = () => {
  const api = useApi();
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (input: NewConsultationInput) => api.createConsultation(input),
    onSuccess: () => invalidate('consultations', 'dashboard', 'client'),
  });
};
export const useUpdateConsultation = () => {
  const api = useApi();
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: ({ id, ...input }: { id: string; status?: 'scheduled' | 'done' | 'cancelled' }) => api.updateConsultation(id, input),
    onSuccess: () => invalidate('consultations', 'dashboard', 'client'),
  });
};
export const useSendMessage = (clientId: string) => {
  const api = useApi();
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (body: string) => api.sendMessage(clientId, body),
    onSuccess: () => invalidate('messages', 'conversations'),
  });
};
export const useMarkRead = () => {
  const api = useApi();
  const invalidate = useInvalidate();
  return useMutation({ mutationFn: (clientId: string) => api.markRead(clientId), onSuccess: () => invalidate('conversations', 'dashboard') });
};
export const useCreateTask = (clientId: string) => {
  const api = useApi();
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (input: NewTaskInput) => api.createTask(clientId, input),
    onSuccess: () => invalidate('tasks', 'client', 'dashboard', 'messages'),
  });
};
export const useToggleTask = () => {
  const api = useApi();
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'open' | 'done' }) => api.updateTask(id, { status }),
    onSuccess: () => invalidate('tasks', 'dashboard', 'client'),
  });
};
export const useUpdateRequest = () => {
  const api = useApi();
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: ({ id, ...input }: { id: string; status?: RequestStatus; response?: string }) => api.updateRequest(id, input),
    onSuccess: () => invalidate('requests', 'dashboard', 'messages'),
  });
};

export const useInvitePortal = (clientId: string) => {
  const api = useApi();
  const invalidate = useInvalidate();
  return useMutation({ mutationFn: () => api.invitePortal(clientId), onSuccess: () => invalidate('client', 'clients') });
};
export const useDisablePortal = (clientId: string) => {
  const api = useApi();
  const invalidate = useInvalidate();
  return useMutation({ mutationFn: () => api.disablePortal(clientId), onSuccess: () => invalidate('client', 'clients') });
};

export const useStaff = () => {
  const api = useApi();
  return useQuery({ queryKey: ['staff'], queryFn: () => api.staff() });
};
export const useInviteStaff = () => {
  const api = useApi();
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (input: { email: string; displayName: string; role: StaffRoleKey }) => api.inviteStaff(input),
    onSuccess: () => invalidate('staff', 'admin'),
  });
};
export const useResendStaffInvite = () => {
  const api = useApi();
  return useMutation({ mutationFn: (uid: string) => api.resendStaffInvite(uid) });
};
export const useUpdateStaff = () => {
  const api = useApi();
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: ({ uid, ...input }: { uid: string; role?: StaffRoleKey; status?: 'active' | 'inactive' }) => api.updateStaff(uid, input),
    onSuccess: () => invalidate('staff', 'admin'),
  });
};

export const usePlans = (clientId?: string) => {
  const api = useApi();
  return useQuery({ queryKey: ['plans', clientId ?? ''], queryFn: () => api.plans({ clientId }) });
};
export const usePlan = (id?: string) => {
  const api = useApi();
  return useQuery({ queryKey: ['plan', id ?? ''], queryFn: () => api.plan(id!), enabled: !!id });
};
export const useSavePlan = () => {
  const api = useApi();
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: ({ id, input }: { id?: string; input: PlanInput }) => (id ? api.updatePlan(id, input) : api.createPlan(input)),
    onSuccess: () => invalidate('plans', 'plan', 'client'),
  });
};
export const useStaffMealLogs = (clientId?: string) => {
  const api = useApi();
  return useQuery({ queryKey: ['meal-logs', clientId ?? ''], queryFn: () => api.mealLogs({ clientId }) });
};
export const useReviewMealLog = () => {
  const api = useApi();
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: ({ id, ...input }: { id: string; rating: MealRating; comment?: string }) => api.reviewMealLog(id, input),
    onSuccess: () => invalidate('meal-logs', 'messages', 'conversations'),
  });
};
/** Reads the clinic's whole workspace on the server, so keep it for a while and load it only where needed. */
export const useLibrary = () => {
  const api = useApi();
  return useQuery({ queryKey: ['library'], queryFn: () => api.library(), staleTime: 10 * 60_000 });
};
export const useSaveFood = () => {
  const api = useApi();
  const invalidate = useInvalidate();
  return useMutation({ mutationFn: (food: FoodItem) => api.saveFood(food), onSuccess: () => invalidate('library') });
};
export const useSaveLab = () => {
  const api = useApi();
  const invalidate = useInvalidate();
  return useMutation({ mutationFn: (panel: LabPanel) => api.saveLab(panel), onSuccess: () => invalidate('library') });
};

/** Whether the signed-in staff member may use a resource. The server enforces it; this only hides dead ends. */
export const useCan = () => {
  const me = useMe().data;
  return (resource: string, action = 'view') => me?.role === 'owner' || me?.role === 'admin' || (me?.permissions?.[resource] ?? []).includes(action);
};
