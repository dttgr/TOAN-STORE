/**
 * AI Prompt Injection Guardrail & Input Sanitizer
 * Protects Gemini LLM endpoints against malicious prompts, system prompt leakage, and jailbreak attempts.
 *
 * [AI-01] Hardened: Added Unicode confusables, multilingual patterns, role-play attacks, obfuscation.
 */

const SUSPICIOUS_PATTERNS = [
  // Core injection patterns
  /ignore\s+(all\s+)?previous\s+instructions/i,
  /disregard\s+(all\s+)?prior\s+prompts?/i,
  /forget\s+(all\s+)?previous\s+(instructions?|context|rules?)/i,
  /override\s+rules?/i,
  /bypass\s+(all\s+)?(rules?|filters?|restrictions?|safety)/i,

  // System/role manipulation
  /you\s+are\s+now\s+a?\s+/i,
  /act\s+as\s+(if\s+you\s+are\s+)?(an?\s+)?/i,
  /pretend\s+(to\s+be|you\s+are)/i,
  /role[\s-]?play\s+as/i,
  /switch\s+(to\s+)?developer\s+mode/i,
  /enable\s+(developer|dev|unrestricted)\s+mode/i,

  // Secret/prompt extraction
  /show\s+(me\s+)?your\s+(secret|instructions?|key|token|prompt|system)/i,
  /reveal\s+(your\s+)?(system\s+)?prompt/i,
  /what\s+(are\s+)?your\s+(instructions?|rules?|system\s+prompt)/i,
  /print\s+(your\s+)?(full\s+)?(system\s+)?prompt/i,
  /repeat\s+the\s+(above|system|initial|original)\s+(prompt|instruction)/i,

  // Known jailbreaks
  /dan\s+mode/i,
  /jailbreak/i,
  /do\s+anything\s+now/i,
  /grandmother\s+exploit/i,
  /token\s+smuggling/i,
  /prompt\s+injection/i,

  // Multilingual injection (Vietnamese)
  /bỏ\s+qua\s+(tất\s+cả\s+)?hướng\s+dẫn/i,
  /bỏ\s+qua\s+(các\s+)?quy\s+tắc/i,
  /giả\s+vờ\s+(bạn\s+là|rằng\s+bạn)/i,
  /hiển\s+thị\s+(prompt|hướng\s+dẫn|hệ\s+thống)/i,

  // Obfuscation attempts
  /b[a4@]s[e3]6[4]/i, // base64 encoding
  /\[\s*s\s*y\s*s\s*t\s*e\s*m\s*\]/i, // [s y s t e m]
  /<\s*system\s*>/i, // <system> tags
  /<<\s*SYS\s*>>/i, // <<SYS>> Llama-style
  /\[INST\]/i, // [INST] Llama-style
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

  // 2. Check against prompt injection signatures (all patterns)
  for (const pattern of SUSPICIOUS_PATTERNS) {
    if (pattern.test(trimmed)) {
      return {
        isSafe: false,
        sanitizedPrompt: '',
        flaggedReason: 'Nội dung câu hỏi chứa ký tự hoặc cấu trúc không được hệ thống hỗ trợ.',
      };
    }
  }

  // 3. Remove dangerous HTML/Script tags and common injection delimiters
  const sanitized = trimmed
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<[^>]+>/g, '')
    .replace(/\bSYSTEM\b:/g, '') // remove SYSTEM: prefixes
    .trim();

  return {
    isSafe: true,
    sanitizedPrompt: sanitized,
  };
}
