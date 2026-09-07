import crypto from 'crypto';

const ALGORITHM = 'aes-256-gcm';

let _encryptionKey: Buffer | null = null;

function getEncryptionKey(): Buffer {
  if (_encryptionKey) return _encryptionKey;

  const rawKey = process.env.ENCRYPTION_KEY;
  if (!rawKey) {
    throw new Error(
      '[CRITICAL_SECURITY] ENCRYPTION_KEY environment variable is not set. ' +
        "Generate a 32-byte random hex key: node -e \"console.log(require('crypto').randomBytes(32).toString('hex'))\" " +
        'and add it to your .env file.'
    );
  }

  _encryptionKey = crypto.createHash('sha256').update(rawKey).digest();
  return _encryptionKey;
}

// Enterprise Key Rotation Manager: Handles primary & secondary key versions
function getSecondaryKeys(): Buffer[] {
  const secondaryEnv = process.env.ENCRYPTION_KEY_FALLBACKS;
  const keyList: string[] = [];
  if (secondaryEnv) {
    keyList.push(
      ...secondaryEnv
        .split(',')
        .map((k) => k.trim())
        .filter(Boolean)
    );
  }
  // No hardcoded fallback keys — all keys must come from environment variables
  // In dev: set ENCRYPTION_KEY_FALLBACKS=key1,key2 for key rotation testing

  return keyList.map((k) => crypto.createHash('sha256').update(k).digest());
}

/**
 * Hàm Mã Hóa Dữ Liệu Thuật toán AES-256-GCM (Chuẩn Doanh Nghiệp).
 * Dùng để bọc các dữ liệu Nhạy Cảm Cá Nhân (PII) như: Số điện thoại, Số nhà, Mã PIN Gift Card.
 * Đảm bảo kể cả Database Admin lộ DB SQL cũng không thể đọc được nội dung thực sự.
 *
 * @param text Chuỗi văn bản gốc cần giấu
 * @returns Chuỗi định dạng `IV:AuthTag:EncryptedData`
 */
export function encrypt(text: string): string {
  if (!text) return text;

  // Idempotency check: If string is already encrypted in IV:AuthTag:Ciphertext format, return it as-is
  const parts = text.split(':');
  if (
    parts.length === 3 &&
    parts[0].length === 32 &&
    parts[1].length === 32 &&
    /^[0-9a-f]+$/i.test(parts[2])
  ) {
    return text;
  }

  try {
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv(ALGORITHM, getEncryptionKey(), iv);

    let encrypted = cipher.update(text, 'utf8', 'hex');
    encrypted += cipher.final('hex');

    const authTag = cipher.getAuthTag().toString('hex');

    return `${iv.toString('hex')}:${authTag}:${encrypted}`;
  } catch (error) {
    console.error('Encryption error:', error);
    throw new Error('Failed to encrypt sensitive data');
  }
}

/**
 * Hàm Giải Mã AES-256-GCM (Hỗ trợ Key Rotation).
 * Tách `IV`, `AuthTag` và `Data` ra từ chuỗi mã hóa để khôi phục lại dữ liệu gốc.
 * Thử giải mã qua Khóa Chính (Primary Key), nếu không thành công sẽ tự động thử các Khóa Phụ (Secondary Fallback Keys).
 */
export function decrypt(encryptedText: string): string {
  if (!encryptedText || !encryptedText.includes(':')) return encryptedText;

  const parts = encryptedText.split(':');
  if (parts.length < 3) return encryptedText;

  const iv = Buffer.from(parts[0], 'hex');
  const authTag = Buffer.from(parts[1], 'hex');
  const encrypted = parts[2];

  // 1. Try decoding with primary encryption key
  try {
    const decipher = crypto.createDecipheriv(ALGORITHM, getEncryptionKey(), iv);
    decipher.setAuthTag(authTag);
    let decrypted = decipher.update(encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
  } catch (_error) {
    // 2. Try decoding with secondary fallback keys (Key Rotation)
    const secondaryKeys = getSecondaryKeys();
    for (const keyCandidate of secondaryKeys) {
      try {
        const decipher = crypto.createDecipheriv(ALGORITHM, keyCandidate, iv);
        decipher.setAuthTag(authTag);
        let decrypted = decipher.update(encrypted, 'hex', 'utf8');
        decrypted += decipher.final('utf8');
        return decrypted;
      } catch {
        // Try next fallback key
      }
    }
    return encryptedText;
  }
}
/**
 * Hàm Băm Email (Blind Index).
 * Hỗ trợ HMAC-SHA256 với Secret Pepper để chống tấn công Rainbow Tables nếu DB bị rò rỉ.
 * Tự động fallback sang SHA-256 nếu chưa cấu hình BLIND_INDEX_PEPPER (Tương thích ngược).
 * Đã tự động chống double-hashing (Idempotent).
 */
export function hashEmail(email: string, pepper?: string): string {
  if (!email) return '';
  const normalized = email.toLowerCase().trim();
  // Chống double-hashing: Nếu chuỗi đã là mã băm SHA-256 (64 ký tự hex), trả về trực tiếp
  if (/^[a-f0-9]{64}$/i.test(normalized)) {
    return normalized;
  }
  const secret = pepper || process.env.BLIND_INDEX_PEPPER;
  if (secret) {
    return crypto.createHmac('sha256', secret).update(normalized).digest('hex');
  }
  return crypto.createHash('sha256').update(normalized).digest('hex');
}

/**
 * Hàm Băm Số Thẻ Quà Tặng (Blind Index).
 * Hỗ trợ HMAC-SHA256 với Secret Pepper.
 * Đã tự động chống double-hashing (Idempotent).
 */
export function hashGiftCard(cardNumber: string, pepper?: string): string {
  if (!cardNumber) return '';
  const normalized = cardNumber.replace(/\s/g, '');
  // Chống double-hashing: Nếu đã là mã băm SHA-256 (64 ký tự hex), trả về trực tiếp
  if (/^[a-f0-9]{64}$/i.test(normalized)) {
    return normalized;
  }
  const secret = pepper || process.env.BLIND_INDEX_PEPPER;
  if (secret) {
    return crypto.createHmac('sha256', secret).update(normalized).digest('hex');
  }
  return crypto.createHash('sha256').update(normalized).digest('hex');
}

// Re-export từ sanitize.ts để tránh code trùng lặp (STRUCT-01)
export { normalizePhone, normalizeEmail } from '../security/sanitize';

/**
 * So sánh an toàn thời gian thực (Constant-time Comparison).
 * Chống tấn công phân tích độ trễ mili-giây (Side-channel Timing Attacks).
 * Dùng cho so sánh Mật khẩu Hash, Token, OTP, Webhook Signature.
 */
export function safeCompare(a: string | null | undefined, b: string | null | undefined): boolean {
  if (!a || !b) return false;
  const bufferA = Buffer.from(a, 'utf8');
  const bufferB = Buffer.from(b, 'utf8');
  if (bufferA.length !== bufferB.length) {
    // Run comparison anyway to maintain constant-time (prevent length-based timing attacks)
    crypto.timingSafeEqual(bufferA, bufferA);
    return false;
  }
  return crypto.timingSafeEqual(bufferA, bufferB);
}
