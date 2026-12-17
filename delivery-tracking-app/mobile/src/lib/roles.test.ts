import { homePathForRole, homeSegmentForRole, isRoleSegment, roleLabel } from './roles';

describe('homePathForRole', () => {
  it('gives each role its own path space', () => {
    expect(homePathForRole('CUSTOMER')).toBe('/customer');
    expect(homePathForRole('DRIVER')).toBe('/driver');
    expect(homePathForRole('ADMIN')).toBe('/admin');
  });

  it('falls back to the customer area for a missing role', () => {
    expect(homePathForRole(null)).toBe('/customer');
    expect(homePathForRole(undefined)).toBe('/customer');
  });
});

describe('homeSegmentForRole', () => {
  it('returns the segment the guard compares against', () => {
    expect(homeSegmentForRole('DRIVER')).toBe('driver');
    expect(homeSegmentForRole('ADMIN')).toBe('admin');
  });
});

describe('isRoleSegment', () => {
  it('recognises only role path segments', () => {
    expect(isRoleSegment('customer')).toBe(true);
    expect(isRoleSegment('admin')).toBe(true);
    expect(isRoleSegment('(auth)')).toBe(false);
    expect(isRoleSegment(undefined)).toBe(false);
  });
});

describe('roleLabel', () => {
  it('uses words a person reads, not enum values', () => {
    expect(roleLabel('ADMIN')).toBe('Administrator');
    expect(roleLabel('CUSTOMER')).toBe('Customer');
  });
});
