import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { executeQuery } from '@/lib/db/mysql';
import {
  AUTH_TOKEN,
  REFRESH_TOKEN,
  generateAccessToken,
  generateRefreshToken,
  isSecureCookie,
} from '@/lib/auth/auth';
import { encrypt, hashEmail } from '@/lib/security/encryption';
import { normalizeEmail } from '@/lib/security/sanitize';
import { getRedisConnection } from '@/lib/redis/redis';

function getFacebookOAuthErrorLogData(tokenResponse: Response, tokenData: any) {
  const error = tokenData?.error;

  return {
    status: tokenResponse.status,
    errorCode:
      typeof error?.code === 'number' || typeof error?.code === 'string' ? error.code : undefined,
    errorType: typeof error?.type === 'string' ? error.type : undefined,
    errorMessage: typeof error?.message === 'string' ? error.message : undefined,
  };
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const code = searchParams.get('code');
  const state = searchParams.get('state');

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

  const cookieStore = await cookies();
  const savedState = cookieStore.get('facebook_oauth_state')?.value;

  // Xóa cookie state ngay lập tức để tránh tái sử dụng
  cookieStore.delete('facebook_oauth_state');

  if (!savedState || !state || savedState !== state) {
    console.error('Facebook OAuth state mismatch. Saved:', savedState, 'Received:', state);
    return NextResponse.redirect(new URL('/sign-in?error=OAuthStateMismatch', baseUrl));
  }

  if (!code) {
    return NextResponse.redirect(new URL('/sign-in?error=OAuthCodeMissing', baseUrl));
  }

  try {
    // 1. Exchange code for access token
    const tokenResponse = await fetch(
      `https://graph.facebook.com/v18.0/oauth/access_token?` +
        new URLSearchParams({
          client_id: process.env.FACEBOOK_APP_ID || '',
          client_secret: process.env.FACEBOOK_APP_SECRET || '',
          redirect_uri: process.env.FACEBOOK_CALLBACK_URL || '',
          code,
        })
    );

    const tokenData = await tokenResponse.json();

    if (tokenData.error) {
      console.error(
        'Facebook Token Error:',
        getFacebookOAuthErrorLogData(tokenResponse, tokenData)
      );
      return NextResponse.redirect(new URL('/sign-in?error=OAuthTokenError', baseUrl));
    }

    // 2. Get user info from Facebook Graph API
    const userResponse = await fetch(
      'https://graph.facebook.com/me?fields=id,name,email,first_name,last_name,picture.type(large)',
      {
        headers: { Authorization: `Bearer ${tokenData.access_token}` },
      }
    );

    const fbUser = await userResponse.json();

    if (!fbUser.email) {
      // Facebook users might not have email depending on permissions or account type
      return NextResponse.redirect(new URL('/sign-in?error=NoEmailFromFacebook', baseUrl));
    }

    const cleanEmail = normalizeEmail(fbUser.email);
    const emailHash = hashEmail(cleanEmail);

    // 3. Check if user exists in DB using blind index. Fallback supports legacy plain-email rows.
    const existingUsers = await executeQuery<any[]>(
      'SELECT * FROM users WHERE (email_hash = ? OR email = ?) AND deleted_at IS NULL LIMIT 1',
      [emailHash, cleanEmail]
    );

    let userId;
    let tokenVersion = 1;
    if (existingUsers && existingUsers.length > 0) {
      const user = existingUsers[0];
      userId = user.id;
      tokenVersion = user.token_version ?? 1;

      // Update facebook_id if not set
      if (!user.facebook_id || !user.email_hash) {
        await executeQuery(
          'UPDATE users SET facebook_id = ?, avatar_url = ?, email = ?, email_hash = ?, email_encrypted = ?, is_encrypted = 1 WHERE id = ?',
          [
            fbUser.id,
            fbUser.picture?.data?.url || null,
            '***',
            emailHash,
            encrypt(cleanEmail),
            user.id,
          ]
        );
      }
    } else {
      // Create new user
      const result: any = await executeQuery(
        'INSERT INTO users (email, email_hash, email_encrypted, first_name, last_name, facebook_id, avatar_url, is_verified, is_active, is_encrypted, token_version) VALUES (?, ?, ?, ?, ?, ?, ?, 1, 1, 1, 1)',
        [
          '***',
          emailHash,
          encrypt(cleanEmail),
          fbUser.first_name || '',
          fbUser.last_name || '',
          fbUser.id,
          fbUser.picture?.data?.url || null,
        ]
      );
      userId = result.insertId;
    }

    // 4. Generate JWT session
    const payload = { userId, email: cleanEmail, role: 'user', tv: tokenVersion };
    const accessToken = generateAccessToken(payload);
    const refreshToken = generateRefreshToken(payload);

    try {
      const redis = getRedisConnection();
      await redis.set(`refresh_token:${userId}`, refreshToken, 'EX', 7 * 24 * 60 * 60);
    } catch (error) {
      console.error('Error storing OAuth refresh token in Redis:', error);
    }

    // 5. Set session cookie
    const cookieStore = await cookies();
    cookieStore.set(AUTH_TOKEN, accessToken, {
      httpOnly: true,
      path: '/',
      secure: isSecureCookie(),
      maxAge: 15 * 60,
      sameSite: 'strict',
    });

    cookieStore.set(REFRESH_TOKEN, refreshToken, {
      httpOnly: true,
      path: '/',
      secure: isSecureCookie(),
      maxAge: 7 * 24 * 60 * 60,
      sameSite: 'strict',
    });

    // 6. Success redirect
    return NextResponse.redirect(new URL('/', baseUrl));
  } catch (error) {
    console.error('Facebook OAuth Callback Error:', error);
    return NextResponse.redirect(new URL('/sign-in?error=InternalServerError', baseUrl));
  }
}
