import axios, { type AxiosError, type AxiosRequestConfig } from 'axios';
import type { PaginationMeta } from './types';

/**
 * One axios instance for the whole app.
 *
 * The access token lives in localStorage and is attached per request. There is
 * no refresh endpoint on the server, so a 401 means the session is over: the
 * token is dropped and the app returns to the sign-in screen with a reason.
 */

const TOKEN_KEY = 'gymos.token';

let token: string | null = readStoredToken();
let unauthorizedHandler: (() => void) | null = null;

function readStoredToken(): string | null {
  try {
    return window.localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function getToken(): string | null {
  return token;
}

export function setToken(next: string | null): void {
  token = next;
  try {
    if (next) window.localStorage.setItem(TOKEN_KEY, next);
    else window.localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* storage can be blocked; the in-memory token still works for this tab */
  }
}

export function onUnauthorized(handler: () => void): void {
  unauthorizedHandler = handler;
}

export class ApiError extends Error {
  readonly code: string;
  readonly status: number;
  readonly details: unknown;

  constructor(message: string, code: string, status: number, details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

interface ErrorBody {
  success?: false;
  error?: { code?: string; message?: string; details?: unknown };
}

function toApiError(error: AxiosError<ErrorBody>): ApiError {
  const response = error.response;

  if (!response) {
    return new ApiError(
      'The server did not answer. Check that the API is running, then try again.',
      'NETWORK_ERROR',
      0
    );
  }

  const body = response.data;
  const code = body?.error?.code ?? `HTTP_${response.status}`;
  const message = body?.error?.message ?? response.statusText ?? 'The request failed';
  return new ApiError(message, code, response.status, body?.error?.details);
}

// `VITE_API_URL` is what a deployment sets (see docs/deploy.md); in development
// it is unset and the Vite proxy answers `/api`.
const API_BASE_URL = import.meta.env.VITE_API_URL ?? '/api';

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 20000,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ErrorBody>) => {
    const sentToken = Boolean(error.config?.headers?.Authorization);
    const status = error.response?.status;

    // A 401 on a request that carried a token is an ended session, not a typo
    // in the sign-in form.
    if (status === 401 && sentToken) {
      setToken(null);
      unauthorizedHandler?.();
    }

    return Promise.reject(toApiError(error));
  }
);

interface Envelope<T> {
  success: true;
  data: T;
}

interface ListEnvelope<T> {
  success: true;
  data: T[];
  meta: PaginationMeta;
}

export async function apiGet<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
  const response = await api.get<Envelope<T>>(url, config);
  return response.data.data;
}

export async function apiList<T>(
  url: string,
  params?: Record<string, string | number | undefined>
): Promise<{ items: T[]; meta: PaginationMeta }> {
  const response = await api.get<ListEnvelope<T>>(url, { params });
  return { items: response.data.data, meta: response.data.meta };
}

export async function apiPost<T>(url: string, body?: unknown): Promise<T> {
  const response = await api.post<Envelope<T>>(url, body ?? {});
  return response.data.data;
}

export async function apiPatch<T>(url: string, body: unknown): Promise<T> {
  const response = await api.patch<Envelope<T>>(url, body);
  return response.data.data;
}

export async function apiDelete(url: string): Promise<void> {
  await api.delete(url);
}

export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error) return error.message;
  return 'Something went wrong';
}
