import { createHmac } from 'crypto';

const AUDIT_SECRET =
  process.env.AUDIT_SIGNATURE_SECRET ||
  process.env.JWT_SECRET ||
  'toan-store-audit-signature-secret-key';

/**
 * Generates an HMAC-SHA256 signature for an audit record payload.
 * Used to verify integrity of administrative audit logs against direct DB tampering.
 */
export function generateAuditSignature(payload: {
  adminId?: number | null;
  action: string;
  targetType?: string | null;
  targetId?: string | number | null;
  timestamp: string;
}): string {
  const dataString = `${payload.adminId || '0'}:${payload.action}:${payload.targetType || ''}:${payload.targetId || ''}:${payload.timestamp}`;
  return createHmac('sha256', AUDIT_SECRET).update(dataString).digest('hex');
}

/**
 * Verifies if an audit log signature matches the expected payload signature.
 */
export function verifyAuditSignature(
  payload: {
    adminId?: number | null;
    action: string;
    targetType?: string | null;
    targetId?: string | number | null;
    timestamp: string;
  },
  signature: string
): boolean {
  const expected = generateAuditSignature(payload);
  return expected === signature;
}
