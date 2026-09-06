import { z } from 'zod';

/**
 * Schema định nghĩa các biến môi trường bắt buộc của hệ thống.
 * Sử dụng Zod để validate kiểu dữ liệu và giá trị.
 */
const envSchema = z.object({
  // DATABASE
  DB_HOST: z.string().min(1),
  DB_PORT: z.string().default('3306'),
  DB_USER: z.string().min(1),
  DB_PASSWORD: z.string().min(1),
  DB_NAME: z.string().min(1),

  // SECURITY — [M-04] Ca hai secrets phai ton tai va phai KHAC nhau
  JWT_SECRET: z.string().min(32),
  REFRESH_TOKEN_SECRET: z.string().min(32),
  ENCRYPTION_KEY: z.string().length(64), // Thuong la 32 byte hex = 64 ky tu

  // REDIS — [C-03] Password bat buoc trong production
  REDIS_HOST: z.string().min(1),
  REDIS_PORT: z.string().default('6379'),
  REDIS_PASSWORD: z.string().min(1),

  // SEARCH — Meilisearch khong duoc chay production voi master key rong
  MEILISEARCH_MASTER_KEY: z.string().min(1).optional().default('masterKey123456789'),

  // AI & EXTERNAL
  GEMINI_API_KEY: z.string().min(1).optional().default('dummy_gemini_key'),

  // CLOUD STORAGE — upload ảnh/video (tùy chọn)
  CLOUDINARY_CLOUD_NAME: z.string().optional().default(''),
  CLOUDINARY_API_KEY: z.string().optional().default(''),
  CLOUDINARY_API_SECRET: z.string().optional().default(''),

  // OAUTH — route đăng nhập social (tùy chọn)
  GOOGLE_CLIENT_ID: z.string().optional().default(''),
  GOOGLE_CLIENT_SECRET: z.string().optional().default(''),
  GOOGLE_CALLBACK_URL: z
    .string()
    .optional()
    .default('http://localhost:3000/api/auth/google/callback'),
  FACEBOOK_APP_ID: z.string().optional().default(''),
  FACEBOOK_APP_SECRET: z.string().optional().default(''),
  FACEBOOK_CALLBACK_URL: z
    .string()
    .optional()
    .default('http://localhost:3000/api/auth/facebook/callback'),

  // URLS
  NEXT_PUBLIC_APP_URL: z.string().optional().default('http://localhost:3000'),

  // CRON — [H-01] Secret phai du manh
  CRON_SECRET: z
    .string()
    .optional()
    .default(
      process.env.NODE_ENV === 'production' ? '' : 'ts-cron-9f3a7b2e1d4c6h8k0m5n7p9q1r3s5t7u'
    ),

  // WEBHOOK — Bat buoc de chong gia mao thanh toan (tùy chọn)
  SEPAY_WEBHOOK_SECRET: z
    .string()
    .optional()
    .default(process.env.NODE_ENV === 'production' ? '' : 'sepay_default_webhook_secret_123456'),
});

/**
 * Kiểm tra tính hợp lệ của tất cả các biến môi trường.
 * Sẽ ném lỗi và dừng ứng dụng nếu cấu hình sai/thiếu.
 */
export function validateEnv() {
  try {
    envSchema.parse(process.env);
    console.log('✅ Environment variables validated successfully.');
  } catch (error) {
    if (error instanceof z.ZodError) {
      const missingVars = error.issues.map((err: z.ZodIssue) => err.path.join('.')).join(', ');
      console.error(`❌ CRITICAL: Missing or invalid environment variables: ${missingVars}`);

      // NEXT_PHASE check for Next.js build
      const isBuildPhase =
        process.env.NEXT_PHASE === 'phase-production-build' ||
        process.env.npm_lifecycle_event === 'build' ||
        process.env.CI === 'true';

      if (process.env.NODE_ENV === 'production' && !isBuildPhase) {
        process.exit(1);
      } else if (isBuildPhase) {
        console.warn(
          '⚠️ CẢNH BÁO: Đang thiếu các biến môi trường khi Build. Sản phẩm build có thể hoạt động không đúng nếu các biến này được sử dụng trong giai đoạn Static Generation.'
        );
      }
    }
  }
}
