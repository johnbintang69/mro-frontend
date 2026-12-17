/**
 * Centralized access to Vite environment variables.
 * All components/services import from here so the `.env` contract lives in one place.
 */

/** true  -> use local mock data (no network); false -> call the real API */
export const USE_MOCK: boolean = import.meta.env.VITE_USE_MOCK === 'true';

/** Base URL for the real backend (only used when USE_MOCK === false). */
export const API_BASE_URL: string = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/+$/, '');

/** Google reCAPTCHA v3 public site key. */
export const RECAPTCHA_SITE_KEY: string = import.meta.env.VITE_RECAPTCHA_SITE_KEY || '';

/** Build an absolute API path, e.g. apiUrl('/mro/records') -> http://localhost:3000/api/mro/records */
export function apiUrl(path: string): string {
  const p = path.startsWith('/') ? path : `/${path}`;
  return `${API_BASE_URL}${p}`;
}
