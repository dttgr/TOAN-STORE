/**
 * AI Prompt Injection Guardrail & Input Sanitizer
 * Protects Gemini LLM endpoints against malicious prompts, system prompt leakage, and jailbreak attempts.
 */

const SUSPICIOUS_PATTERNS = [
  /ignore\s+(all\s+)?previous\s+instructions/i,
  /disregard\s+(all\s+)?prior\s+prompts/i,
  /you\s+are\s+now\s+a\s+/i,
  /system\s+prompt/i,
  /show\s+(me\s+)?your\s+(secret|instructions|key|token)/i,
  /dan\s+mode/i,
  /jailbreak/i,
  /override\s+rules/i,
];

export interface GuardrailResult {
  isSafe: boolean;
  sanitizedPrompt: string;
  flaggedReason?: string;
}

export function validateAndSanitizeAIPrompt(
  userInput: string,
  maxChars: number = 1000
): GuardrailResult {
  if (!userInput || typeof userInput !== 'string') {
    return { isSafe: false, sanitizedPrompt: '', flaggedReason: 'Nội dung truy vấn không hợp lệ' };
  }

  // 1. Enforce length limit
  let trimmed = userInput.trim();
  if (trimmed.length > maxChars) {
    trimmed = trimmed.substring(0, maxChars);
  }

  // 2. Check against prompt injection signatures
  for (const pattern of SUSPICIOUS_PATTERNS) {
    if (pattern.test(trimmed)) {
      return {
        isSafe: false,
        sanitizedPrompt: '',
        flaggedReason: 'Nội dung câu hỏi chứa ký tự hoặc cấu trúc không được hệ thống hỗ trợ.',
      };
    }
  }

  // 3. Remove dangerous HTML/Script tags
  const sanitized = trimmed
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<[^>]+>/g, '');

  return {
    isSafe: true,
    sanitizedPrompt: sanitized,
  };
}
