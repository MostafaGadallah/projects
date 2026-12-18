import type { Role } from './types';

/**
 * What each role may open, taken from the server's own authorize() calls:
 *
 *   members, subscriptions, check-ins, payments, coach-assignments, stats
 *     -> ADMIN, RECEPTIONIST
 *   workout-plans, progress -> ADMIN, RECEPTIONIST, COACH
 *   /api/auth/users -> ADMIN only
 *
 * A COACH or MEMBER account has no other endpoint to read, so the navigation
 * offers nothing it could not open. Screens are never built for a capability
 * the server does not have.
 */
export type Capability =
  | 'dashboard'
  | 'members'
  | 'subscriptions'
  | 'payments'
  | 'checkIns'
  | 'plans'
  | 'progress'
  | 'coaches'
  | 'team'
  | 'account';

const GRANTS: Record<Role, Capability[]> = {
  ADMIN: [
    'dashboard',
    'members',
    'subscriptions',
    'payments',
    'checkIns',
    'plans',
    'progress',
    'coaches',
    'team',
    'account',
  ],
  RECEPTIONIST: [
    'dashboard',
    'members',
    'subscriptions',
    'payments',
    'checkIns',
    'plans',
    'progress',
    'coaches',
    'account',
  ],
  COACH: ['plans', 'progress', 'account'],
  MEMBER: ['account'],
};

export function can(role: Role | undefined, capability: Capability): boolean {
  if (!role) return false;
  return GRANTS[role]?.includes(capability) ?? false;
}

/** Where an account lands after signing in. */
export function homePathFor(role: Role | undefined): string {
  if (!role) return '/sign-in';
  if (can(role, 'dashboard')) return '/dashboard';
  if (can(role, 'plans')) return '/workout-plans';
  return '/account';
}

export const ROLE_LABEL: Record<Role, string> = {
  ADMIN: 'Owner',
  RECEPTIONIST: 'Front desk',
  COACH: 'Coach',
  MEMBER: 'Member',
};

export function roleLabel(role: Role | undefined): string {
  return role ? ROLE_LABEL[role] : 'Unknown';
}
