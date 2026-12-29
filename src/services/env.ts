/**
 * Centralized access to Vite environment variables.
 * All components/services import from here so the `.env` contract lives in one place.
 */

/** true -> use local mock data (no network); false -> call the real API */
export const USE_MOCK: boolean = import.meta.env.VITE_USE_MOCK === 'true';

/** Root of the real backend, e.g. http://10.199.2.42:5151/api (only used when USE_MOCK === false). */
export const API_ROOT: string = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/+$/, '');

/** Base URL for the real API. postTx() appends `/tx`. Kept as base (no `/tx`) so the `/api` path is never stripped. */
export const API_BASE_URL: string = API_ROOT;

/** Google reCAPTCHA v3 public site key. */
export const RECAPTCHA_SITE_KEY: string = import.meta.env.VITE_RECAPTCHA_SITE_KEY || '';

/** Build an absolute API path, e.g. apiUrl('/mro/records') -> http://localhost:3000/api/mro/records */
export function apiUrl(path: string): string {
  const p = path.startsWith('/') ? path : `/${path}`;
  return `${API_ROOT}${p}`;
}

/** Transaction codes used by the /tx endpoint. */
export const TX = {
  PUBLIC_SEARCH: 1,
  LOGIN: 20,
  PMC_CHECK_ITEM: 30,
  PMC_UPDATE_ITEM: 35,
  MRO_SEARCH: 40,
  MRO_DASHBOARD: 41,
  MRO_INSERT: 42,
  MRO_UPDATE: 43,
  MRO_DELETE: 44,
} as const;

/** RBAC roles returned by the backend (`user.rbac_role`). */
export type RbacRole = 'PMC_ADMIN' | 'NORMAL_USER' | string;

export interface AuthUser {
  email: string;
  name: string;
  department_id: string;
  dept_name: string;
  rbac_role: RbacRole;
  /** Group/level dari backend, mis. "Administrator" atau "Pegawai Lainnya". */
  group_name?: string;
}

/** Raw login response from the backend (tx_code 20). */
export interface LoginResponse {
  status: string;
  tx_code: number;
  token: string;
  server_time: string;
  user: AuthUser;
}

/** Normalized login result. */
export interface LoginResult {
  token: string;
  serverTime: string;
  user: AuthUser;
}

const TOKEN_KEY = 'mro-auth-token';
const SERVER_TIME_KEY = 'mro-server-time';

export function getAuthToken(): string {
  if (typeof window === 'undefined') return '';
  try { return sessionStorage.getItem(TOKEN_KEY) || ''; } catch { return ''; }
}

export function setAuthToken(token: string) {
  if (typeof window === 'undefined') return;
  try { token ? sessionStorage.setItem(TOKEN_KEY, token) : sessionStorage.removeItem(TOKEN_KEY); } catch { /* ignore */ }
}

/** Server clock reported by the backend — used for the watermark + 3-day lock. */
export function getServerTime(): string {
  if (typeof window === 'undefined') return '';
  try { return sessionStorage.getItem(SERVER_TIME_KEY) || ''; } catch { return ''; }
}

export function setServerTime(serverTime: string) {
  if (typeof window === 'undefined') return;
  try { serverTime ? sessionStorage.setItem(SERVER_TIME_KEY, serverTime) : sessionStorage.removeItem(SERVER_TIME_KEY); } catch { /* ignore */ }
}

/** Build the transaction endpoint URL safely (plain string ops, never `new URL('/tx', base)`). */
export function txUrl(): string {
  const base = API_BASE_URL.replace(/\/+$/, '');
  if (base.endsWith('/api')) return `${base}/tx`;
  if (base.endsWith('/tx')) return base;
  return `${base}/api/tx`;
}

/**
 * Single POST helper for the transaction endpoint.
 * Body: { tx_code, data } — adds the bearer token when one is stored.
 * URL is built with the txUrl() helper so the `/api` path segment is preserved.
 */
export async function postTx<T = any>(
  txCode: number,
  data: Record<string, any> = {},
  signal?: AbortSignal,
): Promise<T> {
  const token = getAuthToken();
  const url = txUrl();
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ tx_code: txCode, data }),
    signal,
  });
  if (!res.ok) throw new Error(`API Error: ${res.status} ${res.statusText}`);
  return (await res.json()) as T;
}
