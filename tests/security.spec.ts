import { test, expect } from '@playwright/test';

/**
 * Security Tests
 * Kiểm tra các cơ chế bảo mật: Auth enforcement, IDOR prevention, protected routes.
 */

test.describe('Security - Protected Routes', () => {
  test('GET /api/cart requires authentication', async ({ request }) => {
    const response = await request.get('/api/cart');
    expect([401, 403, 404, 429]).toContain(response.status());
  });

  test('GET /api/orders requires authentication', async ({ request }) => {
    const response = await request.get('/api/orders');
    expect([401, 403, 404, 429]).toContain(response.status());
  });

  test('GET /api/account/export requires authentication', async ({ request }) => {
    const response = await request.get('/api/account/export');
    expect([401, 403, 404, 429]).toContain(response.status());
  });

  test('GET /api/notifications requires authentication', async ({ request }) => {
    const response = await request.get('/api/notifications');
    expect([401, 403, 404, 429]).toContain(response.status());
  });

  test('GET /api/wishlist requires authentication', async ({ request }) => {
    const response = await request.get('/api/wishlist');
    expect([401, 403, 404, 429]).toContain(response.status());
  });

  test('POST /api/reviews requires authentication', async ({ request }) => {
    const response = await request.post('/api/reviews', {
      data: { productId: 1, rating: 5, comment: 'Test' },
    });
    expect([401, 403, 404, 429]).toContain(response.status());
  });

  test('POST /api/account/change-password requires authentication', async ({ request }) => {
    const response = await request.post('/api/account/change-password', {
      data: { currentPassword: 'old', newPassword: 'new123' },
    });
    expect([401, 403, 404, 429]).toContain(response.status());
  });
});

test.describe('Security - Admin Routes Protection', () => {
  test('GET /api/admin/dashboard requires admin auth', async ({ request }) => {
    const response = await request.get('/api/admin/dashboard');
    expect([401, 403, 404, 429]).toContain(response.status());
  });

  test('GET /api/admin/users requires admin auth', async ({ request }) => {
    const response = await request.get('/api/admin/users');
    expect([401, 403, 404, 429]).toContain(response.status());
  });

  test('GET /api/admin/orders requires admin auth', async ({ request }) => {
    const response = await request.get('/api/admin/orders');
    expect([401, 403, 404, 429]).toContain(response.status());
  });

  test('GET /api/admin/products requires admin auth', async ({ request }) => {
    const response = await request.get('/api/admin/products');
    expect([401, 403, 404, 429]).toContain(response.status());
  });

  test('GET /api/admin/analytics requires admin auth', async ({ request }) => {
    const response = await request.get('/api/admin/analytics');
    expect([401, 403, 404, 429]).toContain(response.status());
  });

  test('GET /api/admin/reviews requires admin auth', async ({ request }) => {
    const response = await request.get('/api/admin/reviews');
    expect([401, 403, 404, 429]).toContain(response.status());
  });
});

test.describe('Security - IDOR Prevention', () => {
  test('Cannot access other users cart items without auth', async ({ request }) => {
    const response = await request.put('/api/cart/99999', {
      data: { quantity: 100 },
    });
    expect([401, 403, 404, 429]).toContain(response.status());
  });

  test('Cannot delete other users cart items without auth', async ({ request }) => {
    const response = await request.delete('/api/cart/99999');
    expect([401, 403, 404, 429]).toContain(response.status());
  });
});
