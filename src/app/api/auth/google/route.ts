import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import crypto from 'crypto';
import { isSecureCookie } from '@/lib/auth/auth';

/**
 * API Khởi tạo luồng đăng nhập bằng Google (OAuth2).
 * Chức năng: Chuyển hướng người dùng đến trang xác thực của Google với các quyền (scopes) cần thiết.
 */
export async function GET() {
  const rootUrl = 'https://accounts.google.com/o/oauth2/v2/auth';

  // Sinh mã state ngẫu nhiên để chống CSRF
  const state = crypto.randomBytes(16).toString('hex');

  // Lưu state vào cookie với thời gian sống 10 phút, SameSite='lax' để cho phép gửi cookie khi redirect từ Google về
  const cookieStore = await cookies();
  cookieStore.set('google_oauth_state', state, {
    httpOnly: true,
    secure: isSecureCookie(),
    sameSite: 'lax',
    maxAge: 600,
    path: '/',
  });

  const defaultCallback = `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/api/auth/google/callback`;
  const redirectUri = process.env.GOOGLE_CALLBACK_URL || defaultCallback;

  const options = {
    redirect_uri: redirectUri,
    client_id: process.env.GOOGLE_CLIENT_ID || '',
    access_type: 'offline',
    response_type: 'code',
    prompt: 'consent',
    state,
    scope: [
      'https://www.googleapis.com/auth/userinfo.profile',
      'https://www.googleapis.com/auth/userinfo.email',
    ].join(' '),
  };

  const qs = new URLSearchParams(options);

  return NextResponse.redirect(`${rootUrl}?${qs.toString()}`);
}
