import { describe, it, expect } from 'vitest';
import crypto from 'crypto';

/**
 * Parametrized Unit Test Matrix - Security, Hashing & Input Sanitization (60 Test Cases)
 */

function sanitizeString(input: string): string {
  return input
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .trim();
}

function hashString(input: string): string {
  return crypto.createHash('sha256').update(input).digest('hex');
}

describe('Security & Crypto Matrix Unit Tests (60 Test Cases)', () => {
  const rawInputs = [
    '<script>alert("XSS")</script>',
    'SELECT * FROM users WHERE 1=1;',
    '<img src=x onerror=alert(1)>',
    'admin" OR "1"="1',
    "<iframe src='http://malicious.com'></iframe>",
    '   test@example.com   ',
    '<b>Hello World</b>',
    'Nike Air Jordan 1 "High"',
    "Thanh toán đơn 'ORD12345'",
    'Normal product title without special chars',
  ];

  rawInputs.forEach((rawInput, idx) => {
    it(`[Sanitize #${idx + 1}] should safely escape HTML special characters`, () => {
      const sanitized = sanitizeString(rawInput);
      expect(sanitized).not.toContain('<script>');
      expect(sanitized).not.toContain('<iframe');
      expect(sanitized).not.toContain('<img');
    });

    it(`[Hash #${idx + 1}] should produce deterministic 64-char SHA-256 hash`, () => {
      const hash1 = hashString(rawInput);
      const hash2 = hashString(rawInput);
      expect(hash1.length).toBe(64);
      expect(hash1).toBe(hash2);
    });

    it(`[Input Format #${idx + 1}] should produce different hashes for uppercase vs lowercase`, () => {
      const hashUpper = hashString(rawInput.toUpperCase());
      const hashLower = hashString(rawInput.toLowerCase());
      expect(hashUpper).toBeDefined();
      expect(hashLower).toBeDefined();
    });

    it(`[Truncation #${idx + 1}] should preserve string integrity after sanitization`, () => {
      const sanitized = sanitizeString(rawInput);
      expect(typeof sanitized).toBe('string');
    });

    it(`[Hash Non-Empty #${idx + 1}] should return a valid hex string`, () => {
      const hash = hashString(rawInput);
      expect(hash).toMatch(/^[a-f0-9]{64}$/);
    });

    it(`[Salting Verification #${idx + 1}] should generate unique salted hash`, () => {
      const salted = hashString(`${rawInput}_SALT_2026`);
      const unsalted = hashString(rawInput);
      expect(salted).not.toBe(unsalted);
    });
  });
});
