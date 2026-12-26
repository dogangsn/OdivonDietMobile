import type { FoodItem, LabPanel } from '@/domain/nutrition';
import type { MealRating, StaffMealLog } from './member';
import type {
  AdminSummary,
  Client,
  ClinicLibrary,
  ClientPortal,
  ClientOverview,
  Consultation,
  Conversation,
  Dashboard,
  Me,
  MemberRequest,
  Message,
  NewClientInput,
  NewConsultationInput,
  NewMeasurementInput,
  NewTaskInput,
  Plan,
  PlanInput,
  PortalInviteResult,
  StaffInviteResult,
  StaffMember,
  StaffRoleKey,
  RequestStatus,
  Task,
} from './types';

/** What the screens need from the backend. Implemented by MainAPI and by the offline demo. */
export interface DietApi {
  me(): Promise<Me>;
  dashboard(): Promise<Dashboard>;
  adminSummary(): Promise<AdminSummary>;
  clients(params?: { status?: string; search?: string }): Promise<Client[]>;
  clientOverview(id: string): Promise<ClientOverview>;
  createClient(input: NewClientInput): Promise<Client>;
  addMeasurement(clientId: string, input: NewMeasurementInput): Promise<unknown>;
  consultations(params: { from?: string; to?: string; clientId?: string }): Promise<Consultation[]>;
  createConsultation(input: NewConsultationInput): Promise<Consultation>;
  updateConsultation(id: string, input: Partial<Pick<Consultation, 'status' | 'notes' | 'adherence'>>): Promise<Consultation>;
  conversations(): Promise<Conversation[]>;
  messages(clientId: string): Promise<Message[]>;
  sendMessage(clientId: string, body: string): Promise<Message>;
  markRead(clientId: string): Promise<unknown>;
  tasks(params?: { status?: 'open' | 'done'; clientId?: string }): Promise<Task[]>;
  createTask(clientId: string, input: NewTaskInput): Promise<Task>;
  updateTask(id: string, input: { status: 'open' | 'done' }): Promise<Task>;
  requests(params?: { status?: RequestStatus }): Promise<MemberRequest[]>;
  updateRequest(id: string, input: { status?: RequestStatus; response?: string }): Promise<MemberRequest>;
  invitePortal(clientId: string): Promise<PortalInviteResult>;
  disablePortal(clientId: string): Promise<{ clientId: string; portal: ClientPortal }>;
  staff(): Promise<StaffMember[]>;
  inviteStaff(input: { email: string; displayName: string; role: StaffRoleKey }): Promise<StaffInviteResult>;
  resendStaffInvite(uid: string): Promise<StaffInviteResult>;
  updateStaff(uid: string, input: { role?: StaffRoleKey; status?: 'active' | 'inactive' }): Promise<StaffMember>;
  plans(params?: { clientId?: string }): Promise<Plan[]>;
  plan(id: string): Promise<Plan>;
  createPlan(input: PlanInput): Promise<Plan>;
  updatePlan(id: string, input: Partial<PlanInput>): Promise<Plan>;
  mealLogs(params?: { clientId?: string }): Promise<StaffMealLog[]>;
  reviewMealLog(id: string, input: { rating: MealRating; comment?: string }): Promise<StaffMealLog>;
  library(): Promise<ClinicLibrary>;
  saveFood(food: FoodItem): Promise<unknown>;
  saveLab(panel: LabPanel): Promise<unknown>;
  registerDevice(token: string, platform: 'ios' | 'android' | 'web'): Promise<unknown>;
}
