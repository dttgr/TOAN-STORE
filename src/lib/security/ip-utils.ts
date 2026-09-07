import { NextRequest } from 'next/server';

const IPV4_REGEX = /^(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}$/;

function sanitizeIp(ip: string | null | undefined): string | null {
  if (!ip) return null;
  const trimmed = ip.trim();
  if (IPV4_REGEX.test(trimmed) || trimmed === '::1' || trimmed.includes(':')) {
    return trimmed;
  }
  return null;
}

/**
 * Utility để lấy IP người dùng một cách nhất quán.
 * Phải truyền vào Request object (từ Middleware hoặc API Route).
 */
export async function getClientIp(req: NextRequest | Request): Promise<string> {
  // 1. Nếu là NextRequest, dùng thuộc tính .ip (Vercel/Next.js tự điền)
  if ('ip' in req && (req as any).ip) {
    const valid = sanitizeIp((req as any).ip);
    if (valid) return valid;
  }

  // 2. Trích xuất từ Headers
  const headersList = req.headers;

  // Thứ tự ưu tiên Header của các Proxy tin cậy
  const cfIp = sanitizeIp(headersList.get('cf-connecting-ip'));
  if (cfIp) return cfIp;

  const trueClientIp = sanitizeIp(headersList.get('x-real-ip'));
  if (trueClientIp) return trueClientIp;

  const forwardedFor = headersList.get('x-forwarded-for');
  if (forwardedFor) {
    const firstIp = sanitizeIp(forwardedFor.split(',')[0]?.trim());
    if (firstIp) return firstIp;
  }

  return '127.0.0.1';
}

/**
 * Kiểm tra xem một IP có nằm trong danh sách trắng hay không.
 */
export function isIpInWhitelist(ip: string, whitelist: string): boolean {
  // Fail-closed: nếu không có whitelist, chặn mặc định
  if (!whitelist || whitelist.trim() === '') return false;
  // Wildcard cho phép tất cả (chỉ khi admin cố ý set '*')
  if (whitelist.trim() === '*') return true;

  const allowedIps = whitelist.split(',').map((item) => item.trim());
  return allowedIps.includes(ip);
}
