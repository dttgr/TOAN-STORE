/**
 * Rút gọn chuỗi văn bản với dấu 3 chấm (...) nếu vượt quá độ dài tối đa
 */
export function truncateString(str: string, maxLength: number = 50): string {
  if (!str || str.length <= maxLength) return str || '';
  return `${str.substring(0, maxLength)}...`;
}

/**
 * Chuyển đổi tên sản phẩm / danh mục thành Slug chuẩn URL
 */
export function slugify(text: string): string {
  if (!text) return '';
  return text
    .toString()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // Strips Vietnamese accents
    .replace(/[đĐ]/g, 'd')
    .replace(/[^a-z0-9 -]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}
