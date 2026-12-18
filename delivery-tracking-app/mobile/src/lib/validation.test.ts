import { formatTrackingCodeInput, isValidEmail, trackingCodeError } from './validation';

describe('isValidEmail', () => {
  it('accepts a plain address and rejects a malformed one', () => {
    expect(isValidEmail('dina@example.com')).toBe(true);
    expect(isValidEmail('dina.example.com')).toBe(false);
    expect(isValidEmail('')).toBe(false);
  });
});

describe('formatTrackingCodeInput', () => {
  it('uppercases and inserts the dashes as the user types', () => {
    expect(formatTrackingCodeInput('del2026c3beea')).toBe('DEL-2026-C3BEEA');
    expect(formatTrackingCodeInput('DEL-2026-C3BE')).toBe('DEL-2026-C3BE');
  });

  it('strips junk and stops at the code length', () => {
    expect(formatTrackingCodeInput('del 2026 c3beea extra')).toBe('DEL-2026-C3BEEA');
  });
});

describe('trackingCodeError', () => {
  it('names the expected length instead of echoing the raw input', () => {
    expect(trackingCodeError('DEL-2026-00000DEL-2026-C3BEEA')).toBeNull();
    expect(trackingCodeError('DEL-2026')).toContain('13');
    expect(trackingCodeError('')).toContain('Enter');
  });
});
