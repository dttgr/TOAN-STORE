import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import crypto from 'crypto';
import { isSecureCookie } from '@/lib/auth/auth';

/**
 * API Khởi tạo luồng đăng nhập bằng Facebook (OAuth2).
 * Chức năng: Chuyển hướng người dùng đến trang xác thực của Facebook để yêu cầu quyền truy cập email và hồ sơ công khai.
 */
export async function GET() {
  const rootUrl = 'https://www.facebook.com/v18.0/dialog/oauth';

  // Sinh mã state ngẫu nhiên để chống CSRF
  const state = crypto.randomBytes(16).toString('hex');

  // Lưu state vào cookie với thời gian sống 10 phút, SameSite='lax' để cho phép gửi cookie khi redirect từ Facebook về
  const cookieStore = await cookies();
  cookieStore.set('facebook_oauth_state', state, {
    httpOnly: true,
    secure: isSecureCookie(),
    sameSite: 'lax',
    maxAge: 600,
    path: '/',
  });

  const options = {
    redirect_uri: process.env.FACEBOOK_CALLBACK_URL || '',
    client_id: process.env.FACEBOOK_APP_ID || '',
    state,
    scope: ['email', 'public_profile'].join(','),
    response_type: 'code',
    auth_type: 'rerequest',
    display: 'popup',
  };

  const qs = new URLSearchParams(options);

  return NextResponse.redirect(`${rootUrl}?${qs.toString()}`);
}
