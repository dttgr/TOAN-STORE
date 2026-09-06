import crypto from 'crypto';
import { NextRequest } from 'next/server';
import { getClientIp } from './ip-utils';

/**
 * Trích xuất Subnet IP (IPv4 /24 hoặc IPv6 /48)
 * Giúp vân tay ổn định khi IP thay đổi nhẹ trong cùng 1 mạng (ví dụ wifi nhảy IP).
 */
export function getSubnetIp(ip: string): string {
  if (!ip || ip === '127.0.0.1' || ip === '::1') return 'localhost';

  // IPv4: 192.168.1.100 -> 192.168.1.0
  if (ip.includes('.')) {
    const parts = ip.split('.');
    if (parts.length === 4) {
      return `${parts[0]}.${parts[1]}.${parts[2]}.0`;
    }
  }

  // IPv6: 2001:db8:85a3:8d3:1319:8a2e:370:7348 -> 2001:db8:85a3::
  if (ip.includes(':')) {
    const parts = ip.split(':');
    if (parts.length >= 3) {
      return `${parts[0]}:${parts[1]}:${parts[2]}::`;
    }
  }

  return ip;
}

/**
 * Sinh mã Vân tay Thiết bị (Device Fingerprint) bằng SHA-256.
 * Kết hợp User-Agent + Subnet IP + Accept-Language header.
 */
export async function getDeviceFingerprint(req: NextRequest | Request): Promise<string> {
  const ip = await getClientIp(req);
  const subnet = getSubnetIp(ip);
  const userAgent = req.headers.get('user-agent') || 'unknown';
  const acceptLang = req.headers.get('accept-language')?.split(',')[0] || 'unknown';

  const rawString = `ua=${userAgent}|subnet=${subnet}|lang=${acceptLang}`;
  return crypto.createHash('sha256').update(rawString).digest('hex').substring(0, 32);
}

/**
 * Phân tích User-Agent thành tên thiết bị thân thiện (ví dụ: "Chrome trên Windows", "Safari trên iPhone").
 */
export function parseDeviceName(userAgent: string | null): string {
  if (!userAgent) return 'Thiết bị không xác định';

  let os = 'HĐH không xác định';
  if (userAgent.includes('Windows')) os = 'Windows';
  else if (userAgent.includes('Mac OS')) os = 'macOS';
  else if (userAgent.includes('iPhone')) os = 'iPhone (iOS)';
  else if (userAgent.includes('iPad')) os = 'iPad (iPadOS)';
  else if (userAgent.includes('Android')) os = 'Android';
  else if (userAgent.includes('Linux')) os = 'Linux';

  let browser = 'Trình duyệt không xác định';
  if (userAgent.includes('Edg/')) browser = 'Edge';
  else if (userAgent.includes('Chrome/')) browser = 'Chrome';
  else if (userAgent.includes('Safari/') && !userAgent.includes('Chrome/')) browser = 'Safari';
  else if (userAgent.includes('Firefox/')) browser = 'Firefox';
  else if (userAgent.includes('Opera') || userAgent.includes('OPR/')) browser = 'Opera';

  return `${browser} trên ${os}`;
}
