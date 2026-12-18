/**
 * The shapes the API actually returns. Every field here was read off a live
 * response from the seeded server, not invented from the Prisma schema.
 */

export type Role = 'ADMIN' | 'RECEPTIONIST' | 'COACH' | 'MEMBER';

export interface PublicUser {
  id: string;
  email: string;
  fullName: string;
  role: Role;
  isActive: boolean;
  createdAt: string;
}

export interface Plan {
  id: string;
  name: string;
  priceCents: number;
  durationDays: number;
}

export type MemberStatus = 'ACTIVE' | 'PAUSED' | 'CANCELLED';

export interface Member {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  status: MemberStatus;
  planId: string | null;
  joinedAt: string;
  createdAt: string;
  updatedAt: string;
  plan: Plan | null;
}

export type SubscriptionStatus = 'PENDING' | 'ACTIVE' | 'FROZEN' | 'EXPIRED' | 'CANCELLED';

export interface Subscription {
  id: string;
  memberId: string;
  planId: string;
  status: SubscriptionStatus;
  startDate: string;
  endDate: string;
  frozenFrom: string | null;
  frozenUntil: string | null;
  cancelledAt: string | null;
  createdAt: string;
  member: { id: string; fullName: string; email: string };
  plan: Plan;
}

export type PaymentMethod = 'CASH' | 'CARD' | 'TRANSFER';
export type PaymentStatus = 'PAID' | 'REFUNDED';

export interface Payment {
  id: string;
  subscriptionId: string;
  amountCents: number;
  method: PaymentMethod;
  status: PaymentStatus;
  reference: string;
  paidAt: string;
  refundedAt: string | null;
}

export interface CheckIn {
  id: string;
  memberId: string;
  subscriptionId: string | null;
  checkedInAt: string;
  member?: { id: string; fullName: string };
}

export type WorkoutGoal = 'STRENGTH' | 'WEIGHT_LOSS' | 'ENDURANCE';
export type WorkoutPlanStatus = 'DRAFT' | 'APPROVED' | 'ACTIVE' | 'COMPLETED';

export interface WorkoutExercise {
  id: string;
  planId: string;
  day: number;
  position: number;
  name: string;
  sets: number;
  reps: string;
}

export interface WorkoutPlan {
  id: string;
  memberId: string;
  goal: WorkoutGoal;
  daysPerWeek: number;
  status: WorkoutPlanStatus;
  engine: string;
  approvedAt: string | null;
  createdAt: string;
  exercises?: WorkoutExercise[];
  _count?: { exercises: number };
}

export interface Overview {
  members: { total: number; byStatus: Record<string, number> };
  subscriptions: { active: number; frozen: number; expiringInSevenDays: number };
  revenue: { thisMonthCents: number; lastMonthCents: number; refundedThisMonthCents: number };
  checkIns: { today: number; lastSevenDays: number };
  generatedAt: string;
}

export interface Measurement {
  id: string;
  memberId: string;
  weightKg: number;
  bodyFatPct: number | null;
  waistCm: number | null;
  measuredAt: string;
}

export type TrendMetric = 'weightKg' | 'bodyFatPct' | 'waistCm';

export interface Trend {
  metric: TrendMetric;
  first: number | null;
  last: number | null;
  change: number | null;
  readings: number;
}

export interface Assignment {
  id: string;
  coachId: string;
  memberId: string;
  assignedAt: string;
  endedAt: string | null;
  coach?: { id: string; fullName: string };
  member?: { id: string; fullName: string };
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface Page<T> {
  items: T[];
  meta: PaginationMeta;
}
