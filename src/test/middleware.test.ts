// @vitest-environment node

import jwt from 'jsonwebtoken';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const ACCESS_SECRET = 'test_access_secret_with_at_least_32_chars';
const REFRESH_SECRET = 'test_refresh_secret_with_at_least_32_chars';

async function loadMiddleware() {
  vi.resetModules();
  process.env.JWT_SECRET = ACCESS_SECRET;
  process.env.REFRESH_TOKEN_SECRET = REFRESH_SECRET;
  vi.doMock('next/server', async () => vi.importActual('next/server'));
  const [{ NextRequest }, { middleware }] = await Promise.all([
    import('next/server'),
    import('../middleware'),
  ]);

  return { NextRequest, middleware };
}

function makeRequest(
  NextRequest: typeof import('next/server').NextRequest,
  pathname: string,
  cookie?: string
) {
  return new NextRequest(`http://localhost:3000${pathname}`, {
    headers: {
      accept: 'text/html',
      host: 'localhost:3000',
      ...(cookie ? { cookie } : {}),
    },
  });
}

function signUserToken(secret: string, expiresIn: string) {
  return jwt.sign({ userId: 1, email: 'user@example.com', tv: 1 }, secret, {
    expiresIn: expiresIn as jwt.SignOptions['expiresIn'],
  });
}

describe('middleware private route auth', () => {
  beforeEach(() => {
    process.env.JWT_SECRET = ACCESS_SECRET;
    process.env.REFRESH_TOKEN_SECRET = REFRESH_SECRET;
  });

  it('redirects private pages when there is no session cookie', async () => {
    const { NextRequest, middleware } = await loadMiddleware();
    const response = await middleware(makeRequest(NextRequest, '/account/settings'));

    expect(response.status).toBe(307);
    expect(response.headers.get('location')).toBe(
      'http://localhost:3000/sign-in?returnUrl=%2Faccount%2Fsettings'
    );
  });

  it('rejects forged user session cookies and clears them', async () => {
    const { NextRequest, middleware } = await loadMiddleware();
    const response = await middleware(
      makeRequest(NextRequest, '/checkout', 'toan_auth_session=forged; toan_refresh_token=forged')
    );

    expect(response.status).toBe(307);
    expect(response.headers.get('location')).toBe(
      'http://localhost:3000/sign-in?returnUrl=%2Fcheckout'
    );
    expect(response.headers.get('set-cookie')).toContain('toan_auth_session=;');
    expect(response.headers.get('set-cookie')).toContain('toan_refresh_token=;');
  });

  it('allows private pages with a valid access token', async () => {
    const { NextRequest, middleware } = await loadMiddleware();
    const token = signUserToken(process.env.JWT_SECRET!, '15m');
    const response = await middleware(
      makeRequest(NextRequest, '/orders', `toan_auth_session=${token}`)
    );

    expect(response.status).toBe(200);
    expect(response.headers.get('location')).toBeNull();
  });

  it('allows private pages with a valid refresh token while access token is absent', async () => {
    const { NextRequest, middleware } = await loadMiddleware();
    const token = signUserToken(process.env.REFRESH_TOKEN_SECRET!, '7d');
    const response = await middleware(
      makeRequest(NextRequest, '/wishlist', `toan_refresh_token=${token}`)
    );

    expect(response.status).toBe(200);
    expect(response.headers.get('location')).toBeNull();
  });
});
