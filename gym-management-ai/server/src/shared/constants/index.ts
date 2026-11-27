/**
 * Shared enums and constants used across the application.
 */

// --- User Roles ---
export enum UserRole {
  ADMIN = 'ADMIN',
  RECEPTIONIST = 'RECEPTIONIST',
  COACH = 'COACH',
  MEMBER = 'MEMBER',
}

// --- Subscription Status ---
export enum SubscriptionStatus {
  PENDING = 'PENDING',
  ACTIVE = 'ACTIVE',
  FROZEN = 'FROZEN',
  EXPIRED = 'EXPIRED',
  CANCELLED = 'CANCELLED',
}

// --- Payment Status ---
export enum PaymentStatus {
  PENDING = 'PENDING',
  PROCESSING = 'PROCESSING',
  PAID = 'PAID',
  FAILED = 'FAILED',
  REFUNDED = 'REFUNDED',
  CANCELLED = 'CANCELLED',
}

// --- Workout Plan Status ---
export enum WorkoutPlanStatus {
  DRAFT = 'DRAFT',
  PENDING_REVIEW = 'PENDING_REVIEW',
  APPROVED = 'APPROVED',
  ACTIVE = 'ACTIVE',
  COMPLETED = 'COMPLETED',
  REJECTED = 'REJECTED',
}

// --- Nutrition Plan Status ---
export enum NutritionPlanStatus {
  DRAFT = 'DRAFT',
  PENDING_REVIEW = 'PENDING_REVIEW',
  APPROVED = 'APPROVED',
  ACTIVE = 'ACTIVE',
  COMPLETED = 'COMPLETED',
  REJECTED = 'REJECTED',
}

// --- Message Type ---
export enum MessageType {
  TEXT = 'TEXT',
  IMAGE = 'IMAGE',
  FILE = 'FILE',
}

// --- Progress Photo Type ---
export enum ProgressPhotoType {
  FRONT = 'FRONT',
  SIDE = 'SIDE',
  BACK = 'BACK',
}

// --- Meal Time Slot ---
export enum MealTimeSlot {
  BREAKFAST = 'BREAKFAST',
  SNACK_1 = 'SNACK_1',
  LUNCH = 'LUNCH',
  SNACK_2 = 'SNACK_2',
  DINNER = 'DINNER',
}

// --- Notification Type ---
export enum NotificationType {
  SUBSCRIPTION_EXPIRING = 'SUBSCRIPTION_EXPIRING',
  SUBSCRIPTION_EXPIRED = 'SUBSCRIPTION_EXPIRED',
  SUBSCRIPTION_ACTIVATED = 'SUBSCRIPTION_ACTIVATED',
  PAYMENT_RECEIVED = 'PAYMENT_RECEIVED',
  PAYMENT_FAILED = 'PAYMENT_FAILED',
  WORKOUT_PLAN_ASSIGNED = 'WORKOUT_PLAN_ASSIGNED',
  WORKOUT_PLAN_APPROVED = 'WORKOUT_PLAN_APPROVED',
  NUTRITION_PLAN_ASSIGNED = 'NUTRITION_PLAN_ASSIGNED',
  NUTRITION_PLAN_APPROVED = 'NUTRITION_PLAN_APPROVED',
  AI_PLAN_READY_FOR_REVIEW = 'AI_PLAN_READY_FOR_REVIEW',
  CHAT_MESSAGE = 'CHAT_MESSAGE',
  SYSTEM = 'SYSTEM',
}

// --- Valid Subscription Transitions ---
export const VALID_SUBSCRIPTION_TRANSITIONS: Record<SubscriptionStatus, SubscriptionStatus[]> = {
  [SubscriptionStatus.PENDING]: [SubscriptionStatus.ACTIVE, SubscriptionStatus.CANCELLED],
  [SubscriptionStatus.ACTIVE]: [
    SubscriptionStatus.FROZEN,
    SubscriptionStatus.EXPIRED,
    SubscriptionStatus.CANCELLED,
  ],
  [SubscriptionStatus.FROZEN]: [SubscriptionStatus.ACTIVE],
  [SubscriptionStatus.EXPIRED]: [], // Terminal state — must create new subscription
  [SubscriptionStatus.CANCELLED]: [], // Terminal state
};

// --- Valid Payment Transitions ---
export const VALID_PAYMENT_TRANSITIONS: Record<PaymentStatus, PaymentStatus[]> = {
  [PaymentStatus.PENDING]: [PaymentStatus.PROCESSING, PaymentStatus.CANCELLED],
  [PaymentStatus.PROCESSING]: [PaymentStatus.PAID, PaymentStatus.FAILED],
  [PaymentStatus.PAID]: [PaymentStatus.REFUNDED],
  [PaymentStatus.FAILED]: [], // Terminal state
  [PaymentStatus.REFUNDED]: [], // Terminal state
  [PaymentStatus.CANCELLED]: [], // Terminal state
};
