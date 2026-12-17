interface AxiosLikeError {
  response?: { status?: number; data?: { message?: string } };
  code?: string;
  message?: string;
}

/** Only a real 401 means the session is gone. */
export function isUnauthorized(error: unknown): boolean {
  return (error as AxiosLikeError)?.response?.status === 401;
}

/**
 * A request that never reached the server: no response at all, a timeout, or a
 * dropped connection. These must not end the session.
 */
export function isNetworkError(error: unknown): boolean {
  const candidate = error as AxiosLikeError;
  if (!candidate || isUnauthorized(candidate)) return false;
  if (!candidate.response) return true;
  return candidate.code === 'ECONNABORTED' || candidate.code === 'ERR_NETWORK';
}

export function errorMessage(error: unknown, fallback: string): string {
  const candidate = error as AxiosLikeError;
  if (isNetworkError(candidate)) return 'You are offline. Check your connection and try again.';
  return candidate?.response?.data?.message || candidate?.message || fallback;
}
