import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { MealSlot, NewMemberRequest } from '@/api/member';
import { useMemberApi } from '@/auth/session';

export const memberKeys = {
  me: ['m', 'me'] as const,
  plans: ['m', 'plans'] as const,
  measurements: ['m', 'measurements'] as const,
  consultations: ['m', 'consultations'] as const,
  messages: ['m', 'messages'] as const,
  tasks: ['m', 'tasks'] as const,
  mealLogs: ['m', 'meal-logs'] as const,
  survey: ['m', 'survey'] as const,
  consent: ['m', 'consent'] as const,
  loyalty: ['m', 'loyalty'] as const,
  requests: ['m', 'requests'] as const,
};

export const useMemberMe = () => {
  const api = useMemberApi();
  return useQuery({ queryKey: memberKeys.me, queryFn: () => api.me() });
};
export const useMemberPlans = () => {
  const api = useMemberApi();
  return useQuery({ queryKey: memberKeys.plans, queryFn: () => api.plans() });
};
export const useMemberMeasurements = () => {
  const api = useMemberApi();
  return useQuery({ queryKey: memberKeys.measurements, queryFn: () => api.measurements() });
};
export const useMemberMessages = () => {
  const api = useMemberApi();
  return useQuery({ queryKey: memberKeys.messages, queryFn: () => api.messages(), refetchInterval: 15_000 });
};
export const useMemberTasks = () => {
  const api = useMemberApi();
  return useQuery({ queryKey: memberKeys.tasks, queryFn: () => api.tasks() });
};
export const useMealLogs = () => {
  const api = useMemberApi();
  return useQuery({ queryKey: memberKeys.mealLogs, queryFn: () => api.mealLogs() });
};
/** Engagement endpoints may not be deployed yet: treat a failure as "nothing to show". */
export const usePendingSurvey = () => {
  const api = useMemberApi();
  return useQuery({ queryKey: memberKeys.survey, queryFn: () => api.pendingSurvey().catch(() => null) });
};
export const useConsentForm = () => {
  const api = useMemberApi();
  return useQuery({ queryKey: memberKeys.consent, queryFn: () => api.consentForm().catch(() => null) });
};
export const useSignConsent = () => {
  const api = useMemberApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { fullName: string; signature: string; formVersion: string }) => api.signConsent({ ...input, accepted: true }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: memberKeys.consent });
      qc.invalidateQueries({ queryKey: memberKeys.messages });
    },
  });
};
export const useLoyalty = () => {
  const api = useMemberApi();
  return useQuery({ queryKey: memberKeys.loyalty, queryFn: () => api.loyalty().catch(() => null) });
};

export const useSendMemberMessage = () => {
  const api = useMemberApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: string) => api.sendMessage(body),
    onSuccess: () => qc.invalidateQueries({ queryKey: memberKeys.messages }),
  });
};
export const useMemberMarkRead = () => {
  const api = useMemberApi();
  const qc = useQueryClient();
  return useMutation({ mutationFn: () => api.markRead(), onSuccess: () => qc.invalidateQueries({ queryKey: memberKeys.me }) });
};
export const useAddWeight = () => {
  const api = useMemberApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (kg: number) => api.addWeight(kg),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: memberKeys.measurements });
      qc.invalidateQueries({ queryKey: memberKeys.me });
    },
  });
};
export const useCompleteTask = () => {
  const api = useMemberApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.completeTask(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: memberKeys.tasks });
      qc.invalidateQueries({ queryKey: memberKeys.me });
    },
  });
};
export const useAddMealLog = () => {
  const api = useMemberApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { date: string; slot: MealSlot; time?: string; note?: string; photo?: string }) => api.addMealLog(input),
    onSuccess: () => qc.invalidateQueries({ queryKey: memberKeys.mealLogs }),
  });
};
export const useSubmitSurvey = () => {
  const api = useMemberApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { score: number; comment?: string; consultationId?: string }) => api.submitSurvey(input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: memberKeys.survey });
      qc.invalidateQueries({ queryKey: memberKeys.loyalty });
    },
  });
};

export const useMemberRequests = () => {
  const api = useMemberApi();
  return useQuery({ queryKey: memberKeys.requests, queryFn: () => api.requests() });
};
export const useCreateMemberRequest = () => {
  const api = useMemberApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: NewMemberRequest) => api.createRequest(input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: memberKeys.requests });
      qc.invalidateQueries({ queryKey: memberKeys.messages });
    },
  });
};
