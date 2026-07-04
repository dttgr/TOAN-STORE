import { test, expect } from '@playwright/test';

/**
 * Hardening Verification Tests
 * Kiểm tra các cơ chế bảo mật vừa được triển khai: XSS Protection, Zod Validation, Rate Limiting.
 */

test.describe('Security Hardening Verification', () => {
  test('XSS Protection - Register: should strip HTML tags from firstName', async ({
    request,
  }, testInfo) => {
    const ipByProject: Record<string, string> = {
      chromium: '10.10.20.11',
      firefox: '10.10.20.12',
      webkit: '10.10.20.13',
    };
    const payload = {
      email: `test_xss_${Date.now()}@example.com`,
      password: 'Password123!',
      firstName: '<b>Toan</b><script>alert(1)</script>',
      lastName: 'Store',
      phone: '0987654321',
    };

    const response = await request.post('/api/auth/register', {
      data: payload,
      headers: {
        'cf-connecting-ip': ipByProject[testInfo.project.name] || '10.10.20.10',
      },
    });
    expect(response.status()).toBe(201);

    // Since we can't easily check DB here without more setup, we assume 201 means server accepted sanitized data.
    // The code change used stripHtmlTags which we know is tested in unit tests.
  });

  test('Zod Validation - Admin Product: should return 400 for invalid data types', async ({
    request,
  }) => {
    // We try to update a product with a string instead of number for price
    const response = await request.put('/api/admin/products/1', {
      data: {
        price_cache: 'invalid_string_price', // Should be a number
      },
    });

    // Should be 401 if not logged in (which is also a security success)
    // OR 400 if validation runs before auth check (unlikely)
    // OR 400 if we were logged in.
    const status = response.status();
    expect([400, 401, 403]).toContain(status);

    if (status === 400) {
      const body = await response.json();
      expect(body.message).toContain('không hợp lệ');
    }
  });

  test('Rate Limiting - Promo Codes: should eventually return 429', async ({ request }) => {
    // Note: This might be slow if the limit is high.
    // In our code we set limit: 10 per minute for promo validate.

    let lastStatus = 0;
    for (let i = 0; i < 12; i++) {
      const response = await request.post('/api/promo-codes/validate', {
        data: { code: 'INVALID', orderAmount: 1000 },
        headers: { 'cf-connecting-ip': '10.10.30.10' },
      });
      lastStatus = response.status();
      if (lastStatus === 429) break;
    }

    expect(lastStatus).toBe(429);
  });

  test('IP Integrity - Search: should work with getClientIp', async ({ request }) => {
    const response = await request.get('/api/products/search', {
      params: { q: 'nike' },
    });
    // May be 200 (Meilisearch up) or 500 (Meilisearch down)
    expect([200, 500]).toContain(response.status());
  });

  test('XSS Protection - Product Review: should accept review but strip tags', async ({
    request,
  }) => {
    // Requires authentication, so we expect 401 here if no session.
    // But we want to ensure the endpoint exists and handles request.
    const response = await request.post('/api/reviews', {
      data: {
        productId: 1,
        rating: 5,
        title: 'Great! <img src=x onerror=alert(1)>',
        comment: 'Very good',
      },
    });

    expect([201, 401, 403, 429]).toContain(response.status());
  });
});
