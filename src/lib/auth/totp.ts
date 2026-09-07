import { generateSecret, generateURI, verifySync } from 'otplib';
import QRCode from 'qrcode';

/**
 * Generate a new TOTP secret for a user
 */
export function generateTOTPSecret() {
  return generateSecret();
}

/**
 * Generate a TOTP URI for QR Code
 * @param email User email
 * @param secret TOTP secret
 * @param issuer App name
 */
export function generateTOTPURI(
  email: string,
  secret: string,
  issuer: string = 'TOAN Store Admin'
) {
  try {
    return generateURI({
      label: email,
      issuer,
      secret,
    });
  } catch (err) {
    console.error('[TOTP] Error generating URI:', err);
    throw err;
  }
}

/**
 * Generate a Data URL for a QR Code
 * @param uri TOTP URI
 */
export async function generateQRCodeDataURL(uri: string) {
  try {
    return await QRCode.toDataURL(uri);
  } catch (err) {
    console.error('[TOTP] Error generating QR code:', err);
    throw err;
  }
}

/**
 * Verify a TOTP token
 * @param token 6-digit code from app
 * @param secret User's stored secret
 */
export function verifyTOTPToken(token: string, secret: string): boolean {
  try {
    const result = verifySync({ token, secret });
    return result.valid === true;
  } catch (err) {
    console.error('[TOTP] Error verifying token:', err);
    return false;
  }
}
