import { isSafePublicUrl, normalizeEmail, stripHtmlTags } from '@/lib/security/sanitize';

export const SUPPORT_NAME_MAX_LENGTH = 120;
export const SUPPORT_MESSAGE_MAX_LENGTH = 2000;
export const SUPPORT_MESSAGE_FETCH_LIMIT = 100;

const SUPPORT_EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function cleanSupportText(value: unknown): string {
  return typeof value === 'string' ? stripHtmlTags(value) : '';
}

export function cleanSupportEmail(value: unknown): string {
  return typeof value === 'string' ? normalizeEmail(value) : '';
}

export function isValidSupportEmail(value: string): boolean {
  return value.length <= 254 && SUPPORT_EMAIL_REGEX.test(value);
}

export function isValidSupportImageUrl(value: unknown): value is string {
  return value === undefined || value === null || value === '' || isSafePublicUrl(value);
}

export function normalizeSupportLimit(value: string | null): number {
  const limit = Number.parseInt(value || '50', 10);
  if (!Number.isInteger(limit) || limit < 1) return 50;
  return Math.min(limit, SUPPORT_MESSAGE_FETCH_LIMIT);
}
