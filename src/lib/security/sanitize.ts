import xss, { IWhiteList } from 'xss';

/**
 * [M-09 FIX] Sanitizer dùng thư viện `xss` được audit bảo mật,
 * thay thế regex thủ công không đủ tin cậy.
 *
 * Hàm Sanitize HTML — Cho phép các tag an toàn, loại bỏ script/event handlers.
 * Dùng cho các trường text thông thường (tên, địa chỉ...).
 */
export function sanitizeHtml(input: string): string {
  if (!input) return '';

  // Strip ALL HTML tags for simple text fields
  return xss(input, {
    whiteList: {}, // No tags allowed — strips everything
    stripIgnoreTag: true,
    stripIgnoreTagBody: ['script', 'style'],
  });
}

/**
 * Strips ALL HTML tags from a string, keeping only text content.
 * Use this for plain-text fields like names, questions, etc.
 */
export function stripHtmlTags(input: string): string {
  if (!input) return '';
  return xss(input, {
    whiteList: {},
    stripIgnoreTag: true,
    stripIgnoreTagBody: ['script', 'style'],
  }).trim();
}

/**
 * Sanitize for rich HTML content (FAQ answers, news content).
 * Allows basic formatting tags but strips dangerous content.
 *
 * [M-09 FIX] Dùng xss library với whitelist được kiểm soát chặt chẽ.
 */
const RICH_CONTENT_WHITELIST: IWhiteList = {
  a: ['href', 'title', 'target'],
  b: [],
  blockquote: [],
  br: [],
  code: [],
  em: [],
  h1: [],
  h2: [],
  h3: [],
  h4: [],
  hr: [],
  i: [],
  img: ['src', 'alt', 'title', 'width', 'height'],
  li: [],
  ol: [],
  p: ['style'],
  pre: [],
  s: [],
  small: [],
  span: ['style'],
  strong: [],
  sub: [],
  sup: [],
  table: [],
  tbody: [],
  td: [],
  th: [],
  thead: [],
  tr: [],
  u: [],
  ul: [],
};

export function sanitizeRichContent(input: string): string {
  if (!input) return '';

  return xss(input, {
    whiteList: RICH_CONTENT_WHITELIST,
    stripIgnoreTag: true,
    stripIgnoreTagBody: ['script', 'style', 'iframe', 'object', 'embed'],
    // Chặn javascript: URI trong href/src
    onTagAttr: (tag, name, value) => {
      if (
        (name === 'href' || name === 'src') &&
        value.trim().toLowerCase().startsWith('javascript:')
      ) {
        return `${name}="#"`;
      }
      // Giới hạn style attributes
      if (name === 'style') {
        // Strip styles nguy hiểm (expression, url)
        const safe = value.replace(/expression\s*\(.*?\)/gi, '').replace(/url\s*\(.*?\)/gi, '');
        return `${name}="${safe}"`;
      }
    },
  });
}

/**
 * Normalize phone number — chỉ giữ lại số, +, dấu cách, gạch ngang.
 */
export function normalizePhone(phone: string): string {
  if (!phone) return '';
  return phone.replace(/[^\d+\s-]/g, '').trim();
}

/**
 * Normalize email — lowercase và trim.
 */
export function normalizeEmail(email: string): string {
  if (!email) return '';
  return email.toLowerCase().trim();
}

export function isSafePublicUrl(value: unknown, allowRelative: boolean = true): value is string {
  if (typeof value !== 'string') return false;

  const input = value.trim();
  if (!input || input.length > 2048 || /[\u0000-\u001f\u007f]/.test(input)) {
    return false;
  }

  if (allowRelative && input.startsWith('/') && !input.startsWith('//') && !input.includes('\\')) {
    return true;
  }

  try {
    const url = new URL(input);
    return url.protocol === 'https:' || url.protocol === 'http:';
  } catch {
    return false;
  }
}
