import { db } from '@/lib/db/drizzle';
import { siteSettings as settingsTable } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { getCache, setCache } from '@/lib/redis/cache';
import { ResponseWrapper } from '@/lib/api/api-response';

export const dynamic = 'force-dynamic';

const MAINTENANCE_CACHE_KEY = 'settings:maintenance_mode';
const CACHE_TTL = 3600; // 1 hour
const MAINTENANCE_CHECK_TIMEOUT_MS = 3000;

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T | null> {
  let timeout: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<null>((resolve) => {
        timeout = setTimeout(() => resolve(null), timeoutMs);
      }),
    ]);
  } finally {
    if (timeout) clearTimeout(timeout);
  }
}

/**
 * API Kiểm tra trạng thái bảo trì của hệ thống.
 * Trả về `maintenance: true` nếu trang web đang được quản trị viên đưa vào chế độ bảo trì.
 */
export async function GET() {
  try {
    // 1. Try to get from cache first
    const cachedStatus = await withTimeout(
      getCache<boolean>(MAINTENANCE_CACHE_KEY),
      MAINTENANCE_CHECK_TIMEOUT_MS
    );
    if (cachedStatus !== null) {
      const response = ResponseWrapper.success(
        {
          maintenance: cachedStatus,
        },
        undefined,
        200,
        { cached: true }
      );
      response.headers.set(
        'Cache-Control',
        'no-store, no-cache, must-revalidate, proxy-revalidate'
      );
      response.headers.set('Pragma', 'no-cache');
      response.headers.set('Expires', '0');
      return response;
    }

    // 2. Fallback to Database using Drizzle
    const rows = await withTimeout(
      db
        .select({ value: settingsTable.value })
        .from(settingsTable)
        .where(eq(settingsTable.key, 'maintenance_mode'))
        .limit(1),
      MAINTENANCE_CHECK_TIMEOUT_MS
    );
    const [row] = rows ?? [];

    // DB lưu dạng JSON boolean (true/false) hoặc string ('true'/'1')
    // Drizzle parse JSON column về đúng kiểu nên cần kiểm tra cả hai trường hợp
    const val = row?.value;
    const isMaintenance = val === true || val === 'true' || val === '1' || val === 1;

    // 3. Save to cache
    setCache(MAINTENANCE_CACHE_KEY, !!isMaintenance, CACHE_TTL).catch(() => undefined);

    const response = ResponseWrapper.success(
      {
        maintenance: !!isMaintenance,
      },
      undefined,
      200,
      { cached: false }
    );
    response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    response.headers.set('Pragma', 'no-cache');
    response.headers.set('Expires', '0');
    return response;
  } catch (error) {
    // If can't check, assume maintenance is off
    console.error('Maintenance Check Error:', error);
    const response = ResponseWrapper.success(
      {
        maintenance: false,
      },
      'Maintenance Check Error - Defaulting to false'
    );
    response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    response.headers.set('Pragma', 'no-cache');
    response.headers.set('Expires', '0');
    return response;
  }
}
