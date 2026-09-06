/**
 * Định dạng tiền tệ Việt Nam Đồng (VND) chuẩn giao diện Nike TOAN Store
 */
export function formatVND(amount: number | string | null | undefined): string {
  const numeric = typeof amount === 'string' ? parseFloat(amount) : amount;
  if (numeric == null || isNaN(numeric)) return '0 ₫';

  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(numeric);
}

/**
 * Tính phần trăm giảm giá giữa giá gốc và giá khuyến mãi
 */
export function calculateDiscountPercent(originalPrice: number, discountedPrice: number): number {
  if (!originalPrice || originalPrice <= 0 || discountedPrice >= originalPrice) return 0;
  return Math.round(((originalPrice - discountedPrice) / originalPrice) * 100);
}
