export type Role = 'CUSTOMER' | 'DRIVER' | 'ADMIN';

export const ROLE_SEGMENTS = ['customer', 'driver', 'admin'] as const;
export type RoleSegment = (typeof ROLE_SEGMENTS)[number];

const ROLE_HOME: Record<Role, RoleSegment> = {
  CUSTOMER: 'customer',
  DRIVER: 'driver',
  ADMIN: 'admin',
};

const ROLE_LABEL: Record<Role, string> = {
  CUSTOMER: 'Customer',
  DRIVER: 'Driver',
  ADMIN: 'Administrator',
};

/** Every role owns its own path space, so a refresh can never load another role's screen. */
export function homeSegmentForRole(role: string | null | undefined): RoleSegment {
  return ROLE_HOME[(role as Role) ?? 'CUSTOMER'] ?? 'customer';
}

export function homePathForRole(role: string | null | undefined): `/${RoleSegment}` {
  return `/${homeSegmentForRole(role)}`;
}

export function roleLabel(role: string | null | undefined): string {
  return ROLE_LABEL[(role as Role) ?? 'CUSTOMER'] ?? 'Customer';
}

export function isRoleSegment(segment: string | undefined): segment is RoleSegment {
  return ROLE_SEGMENTS.includes((segment ?? '') as RoleSegment);
}
