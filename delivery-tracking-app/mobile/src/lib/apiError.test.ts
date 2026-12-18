import { errorMessage, isNetworkError, isUnauthorized } from './apiError';

const unauthorized = { response: { status: 401, data: { message: 'Invalid token' } } };
const forbidden = { response: { status: 403, data: { message: 'Not allowed' } } };
const serverError = { response: { status: 500, data: { message: 'Boom' } } };
const dropped = { message: 'Network Error', code: 'ERR_NETWORK' };
const timedOut = { code: 'ECONNABORTED', message: 'timeout of 15000ms exceeded' };

describe('isUnauthorized', () => {
  it('is true only for a real 401', () => {
    expect(isUnauthorized(unauthorized)).toBe(true);
    expect(isUnauthorized(forbidden)).toBe(false);
    expect(isUnauthorized(dropped)).toBe(false);
    expect(isUnauthorized(undefined)).toBe(false);
  });
});

describe('isNetworkError', () => {
  it('is true when the request never reached the server', () => {
    expect(isNetworkError(dropped)).toBe(true);
    expect(isNetworkError(timedOut)).toBe(true);
    expect(isNetworkError({ message: 'Failed to fetch' })).toBe(true);
  });

  it('is false for responses that came back', () => {
    expect(isNetworkError(unauthorized)).toBe(false);
    expect(isNetworkError(serverError)).toBe(false);
  });
});

describe('errorMessage', () => {
  it('explains an offline failure in plain words', () => {
    expect(errorMessage(dropped, 'fallback')).toContain('offline');
  });

  it('prefers the message the server sent', () => {
    expect(errorMessage(serverError, 'fallback')).toBe('Boom');
    expect(errorMessage(undefined, 'fallback')).toBe('fallback');
  });
});
