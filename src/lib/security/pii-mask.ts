/**
 * Tiện ích che giấu Thông tin Cá nhân Khách hàng (PII Masking)
 * Đảm bảo tuân thủ GDPR, an toàn bảo mật khi hiển thị dữ liệu lên Telegram Bot hoặc nhật ký hệ thống.
 */

/**
 * Che giấu số điện thoại: Chỉ giữ lại 4 số đầu và 3 số cuối
 * Ví dụ: 0901234567 -> 0901***567, +84901234567 -> +84901***567
 */
export function maskPhone(phone?: string | null): string {
  if (!phone) return 'Chưa cập nhật';
  const clean = phone.trim();
  if (clean.length < 7) return '***';

  const isPlus = clean.startsWith('+');
  const digits = clean.replace(/\D/g, '');
  if (digits.length < 7) return '***';

  const prefixLen = isPlus ? 4 : 4;
  const suffixLen = 3;

  const prefix = clean.slice(0, prefixLen);
  const suffix = clean.slice(-suffixLen);
  return `${prefix}***${suffix}`;
}

/**
 * Che giấu địa chỉ email: Giữ lại 3 ký tự đầu của username và tên miền
 * Ví dụ: thanhtoan2004@gmail.com -> tha***@gmail.com, a@gmail.com -> a***@gmail.com
 */
export function maskEmail(email?: string | null): string {
  if (!email || !email.includes('@')) return 'Chưa cập nhật';
  const trimmed = email.trim();
  const [username, domain] = trimmed.split('@');

  if (!domain) return '***';
  if (username.length <= 2) {
    return `${username[0] || '*'}***@${domain}`;
  }

  const prefix = username.slice(0, 3);
  return `${prefix}***@${domain}`;
}

/**
 * Che giấu địa chỉ giao hàng chi tiết: Giữ lại Phường/Xã, Quận/Huyện, Tỉnh/Thành phố
 * Ẩn số nhà, ngõ ngách, tên đường chi tiết.
 * Ví dụ: "123 Đường Nguyễn Huệ, Phường Bến Nghé, Quận 1, TP.HCM" -> "***, Phường Bến Nghé, Quận 1, TP.HCM"
 */
export function maskAddress(address?: string | null): string {
  if (!address) return 'Chưa cập nhật';
  const trimmed = address.trim();
  const parts = trimmed
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);

  if (parts.length <= 1) {
    return '***';
  }

  // Nếu có từ 2 thành phần trở lên, ẩn thành phần đầu tiên (số nhà/tên đường)
  return ['***', ...parts.slice(1)].join(', ');
}

/**
 * Che giấu họ tên khách hàng nếu cần bảo mật nghiêm ngặt
 * Ví dụ: "Nguyễn Văn Toàn" -> "Nguyễn *** Toàn", "John Doe" -> "John ***"
 */
export function maskFullName(name?: string | null): string {
  if (!name) return 'Khách hàng';
  const parts = name.trim().split(/\s+/);
  if (parts.length <= 1) return parts[0] || 'Khách hàng';
  if (parts.length === 2) return `${parts[0]} ***`;
  return `${parts[0]} *** ${parts[parts.length - 1]}`;
}
