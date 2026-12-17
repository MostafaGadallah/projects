import { statusLabel, statusStyle, UNKNOWN_STATUS_STYLE } from './status';

describe('statusLabel', () => {
  it('renders a missing status instead of throwing', () => {
    expect(statusLabel(undefined)).toBe('Unknown');
    expect(statusLabel(null)).toBe('Unknown');
    expect(statusLabel('')).toBe('Unknown');
  });

  it('formats a known status for display', () => {
    expect(statusLabel('OUT_FOR_DELIVERY')).toBe('Out for delivery');
    expect(statusLabel('PENDING')).toBe('Pending');
  });
});

describe('statusStyle', () => {
  it('falls back to the neutral palette for unknown statuses', () => {
    expect(statusStyle(undefined)).toBe(UNKNOWN_STATUS_STYLE);
    expect(statusStyle('SOMETHING_NEW')).toBe(UNKNOWN_STATUS_STYLE);
  });

  it('keeps the status hues but moves text to the 700/800 level for contrast', () => {
    expect(statusStyle('PENDING').text).toBe('#92400E');
    expect(statusStyle('DELIVERED').text).toBe('#065F46');
    expect(statusStyle('CANCELLED').text).toBe('#991B1B');
  });
});
