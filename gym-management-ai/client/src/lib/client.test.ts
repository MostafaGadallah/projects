import { describe, expect, it } from 'vitest';
import { daysUntil, formatMoney, humanize, initials, plural, statusTone, toDayInput } from './format';
import { can, homePathFor, roleLabel } from './permissions';
import { serverFieldErrors } from './forms';
import { ApiError } from './api';

describe('formatMoney', () => {
  it('shows whole pounds without decimals', () => {
    expect(formatMoney(45000)).toBe('EGP 450');
    expect(formatMoney(120000)).toBe('EGP 1,200');
  });

  it('keeps the cents when there are any', () => {
    expect(formatMoney(45550)).toBe('EGP 455.50');
  });

  it('handles zero and negative amounts', () => {
    expect(formatMoney(0)).toBe('EGP 0');
    expect(formatMoney(-1500)).toBe('-EGP 15');
  });
});

describe('daysUntil', () => {
  const now = new Date(2026, 11, 17, 15, 0, 0);

  it('counts whole days ahead', () => {
    expect(daysUntil('2026-12-22T00:00:00.000Z', now)).toBe(5);
  });

  it('goes negative once the day has passed', () => {
    expect(daysUntil('2026-12-10T00:00:00.000Z', now)).toBe(-7);
  });

  it('is zero for today', () => {
    expect(daysUntil('2026-12-17T09:00:00.000Z', now)).toBe(0);
  });
});

describe('toDayInput', () => {
  it('pads a local date into the input format', () => {
    expect(toDayInput(new Date(2026, 0, 5))).toBe('2026-01-05');
  });
});

describe('humanize', () => {
  it('turns API enums into words', () => {
    expect(humanize('WEIGHT_LOSS')).toBe('Weight loss');
    expect(humanize('ACTIVE')).toBe('Active');
  });
});

describe('statusTone', () => {
  it('maps each status family to one tone', () => {
    expect(statusTone('ACTIVE')).toBe('positive');
    expect(statusTone('FROZEN')).toBe('warning');
    expect(statusTone('CANCELLED')).toBe('danger');
    expect(statusTone('SOMETHING_ELSE')).toBe('neutral');
  });
});

describe('initials and plural', () => {
  it('takes the first and last name', () => {
    expect(initials('Mostafa Gadallah')).toBe('MG');
    expect(initials('Yara')).toBe('Y');
  });

  it('pluralises', () => {
    expect(plural(1, 'member')).toBe('member');
    expect(plural(2, 'member')).toBe('members');
  });
});

describe('permissions', () => {
  it('gives the owner everything', () => {
    expect(can('ADMIN', 'team')).toBe(true);
    expect(can('ADMIN', 'payments')).toBe(true);
  });

  it('keeps the front desk out of the staff account list', () => {
    expect(can('RECEPTIONIST', 'team')).toBe(false);
    expect(can('RECEPTIONIST', 'members')).toBe(true);
  });

  it('gives a coach only plans, progress and their own account', () => {
    expect(can('COACH', 'plans')).toBe(true);
    expect(can('COACH', 'progress')).toBe(true);
    expect(can('COACH', 'members')).toBe(false);
    expect(can('COACH', 'payments')).toBe(false);
  });

  it('gives a member account nothing but the account page', () => {
    expect(can('MEMBER', 'account')).toBe(true);
    expect(can('MEMBER', 'dashboard')).toBe(false);
  });

  it('grants nothing without a role', () => {
    expect(can(undefined, 'dashboard')).toBe(false);
  });

  it('lands each role on a screen it can open', () => {
    expect(homePathFor('ADMIN')).toBe('/dashboard');
    expect(homePathFor('RECEPTIONIST')).toBe('/dashboard');
    expect(homePathFor('COACH')).toBe('/workout-plans');
    expect(homePathFor('MEMBER')).toBe('/account');
    expect(homePathFor(undefined)).toBe('/sign-in');
  });

  it('labels roles the way the screens show them', () => {
    expect(roleLabel('ADMIN')).toBe('Owner');
    expect(roleLabel('RECEPTIONIST')).toBe('Front desk');
  });
});

describe('serverFieldErrors', () => {
  it('reads the validation details the API returns', () => {
    const error = new ApiError('Validation failed', 'VALIDATION_ERROR', 422, [
      { field: 'email', message: 'A valid email address is required' },
    ]);
    expect(serverFieldErrors(error)).toEqual({ email: 'A valid email address is required' });
  });

  it('ignores anything that is not a validation error', () => {
    expect(serverFieldErrors(new ApiError('Nope', 'CONFLICT', 409))).toEqual({});
    expect(serverFieldErrors(new Error('boom'))).toEqual({});
  });
});
