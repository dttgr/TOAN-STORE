import { formatVND } from './currency-utils';

/**
 * Định dạng tiền tệ Việt Nam Đồng (VND)
 */
export function formatCurrency(amount: number | string | null | undefined): string {
  return formatVND(amount);
}

/**
 * Định dạng ngày tháng Tiếng Việt chuẩn hệ thống TOAN Store
 */
export function formatDate(dateInput: Date | string | number | null | undefined): string {
  if (!dateInput) return 'N/A';
  const date = new Date(dateInput);
  if (isNaN(date.getTime())) return 'N/A';

  return new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
}

/**
 * Định dạng ngày giờ chuẩn MySQL DATETIME (YYYY-MM-DD HH:mm:ss)
 */
export function formatDateForMySQL(
  dateInput: Date | string | number | null | undefined = new Date()
): string {
  if (!dateInput) return new Date().toISOString().slice(0, 19).replace('T', ' ');
  const date = new Date(dateInput);
  if (isNaN(date.getTime())) return new Date().toISOString().slice(0, 19).replace('T', ' ');

  return date.toISOString().slice(0, 19).replace('T', ' ');
}

/**
 * Định dạng đầy đủ Ngày + Giờ (Múi giờ Việt Nam GMT+7)
 */
export function formatDateTime(dateInput: Date | string | number | null | undefined): string {
  if (!dateInput) return 'N/A';
  const date = new Date(dateInput);
  if (isNaN(date.getTime())) return 'N/A';

  return new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(date);
}

/**
 * Parse chuỗi ngày tháng Việt Nam / ISO / Date thành Date object
 */
export function parseVietnamDateTime(
  dateStr: Date | string | number | null | undefined
): Date | null {
  if (!dateStr) return null;
  if (dateStr instanceof Date) return isNaN(dateStr.getTime()) ? null : dateStr;
  const parsed = new Date(dateStr);
  if (isNaN(parsed.getTime())) return null;
  return parsed;
}

/**
 * Hiển thị thời gian tương đối (vd: 5 phút trước, 2 giờ trước)
 */
export function formatRelativeTime(dateInput: Date | string | number | null | undefined): string {
  if (!dateInput) return 'N/A';
  const date = new Date(dateInput);
  if (isNaN(date.getTime())) return 'N/A';

  const now = new Date();
  const diffSec = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (diffSec < 60) return 'Vừa xong';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)} phút trước`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)} giờ trước`;
  if (diffSec < 2592000) return `${Math.floor(diffSec / 86400)} ngày trước`;

  return formatDate(date);
}

/**
 * Trả về định dạng chuỗi tháng dương lịch YYYY-MM cho cờ khóa Monthly Digest
 */
export function getCurrentYearMonthString(date: Date = new Date()): string {
  return date.toISOString().slice(0, 7); // e.g. "2026-08"
}
