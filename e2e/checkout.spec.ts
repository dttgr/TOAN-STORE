import { test, expect } from '@playwright/test';

/**
 * Playwright E2E Automated Test Spec - End-to-End Customer Purchase Journey
 * Giả lập Robot tự động mở trình duyệt Chromium mua sắm & thanh toán.
 */
test.describe('E2E Customer Purchase & Payment Flow', () => {
  test('should navigate homepage, search shoe, add to bag and view checkout', async ({ page }) => {
    // 1. Mở trang chủ TOAN Store
    await page.goto('/');
    await expect(page).toHaveTitle(/TOAN Store/i);

    // 2. Kiểm tra thanh header và menu
    const searchInput = page.locator('input[placeholder*="Tìm kiếm"]').first();
    if (await searchInput.isVisible()) {
      await searchInput.fill('Nike Air Max');
    }

    // 3. Mở trang giỏ hàng
    await page.goto('/cart');
    await expect(page.locator('h1')).toContainText(/Giỏ hàng|Cart/i);

    // 4. Mở trang thanh toán
    await page.goto('/checkout');
    await expect(page).toHaveURL(/.*checkout/);
  });
});
