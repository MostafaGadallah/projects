import { describe, it, expect } from 'vitest';
import { getInitials, formatDate, getDaysRemaining } from '../formatters';

describe('Utility Formatters', () => {
  describe('getInitials', () => {
    it('extracts two initials from full names', () => {
      expect(getInitials('Alex Rivera')).toBe('AR');
      expect(getInitials('John')).toBe('JO');
      expect(getInitials('Sarah Jane Conner')).toBe('SC');
    });

    it('handles empty strings gracefully', () => {
      expect(getInitials('')).toBe('?');
      expect(getInitials('   ')).toBe('?');
    });
  });

  describe('formatDate', () => {
    it('formats ISO date strings correctly', () => {
      const formatted = formatDate('2026-09-20T00:00:00Z');
      expect(formatted).toContain('Sep 20, 2026');
    });
  });

  describe('getDaysRemaining', () => {
    it('identifies overdue dates correctly', () => {
      const pastDate = new Date(Date.now() - 86400000 * 3).toISOString();
      const info = getDaysRemaining(pastDate);
      expect(info.isOverdue).toBe(true);
      expect(info.text).toContain('overdue');
    });

    it('returns nothing for an empty or unreadable date instead of NaN', () => {
      expect(getDaysRemaining('')).toEqual({ text: '', isOverdue: false });
      expect(getDaysRemaining('not-a-date')).toEqual({ text: '', isOverdue: false });
    });

    it('identifies due today correctly', () => {
      const today = new Date().toISOString();
      const info = getDaysRemaining(today);
      expect(info.isOverdue).toBe(false);
      expect(info.text).toBe('Due today');
    });
  });
});
