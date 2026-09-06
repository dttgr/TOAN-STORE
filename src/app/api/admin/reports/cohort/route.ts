import { NextRequest } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { users, orders } from '@/lib/db/schema';
import { and, gte, lte, sql, isNull } from 'drizzle-orm';
import { requirePermission } from '@/lib/auth/auth';
import { ResponseWrapper } from '@/lib/api/api-response';

export const dynamic = 'force-dynamic';

/**
 * API Cohort Retention Analysis
 *
 * Tính tỷ lệ giữ chân khách hàng (Retention Rate) theo tháng đăng ký:
 * - Cohort = tháng user đăng ký tài khoản
 * - Retention Month N = % user trong cohort đó đã mua hàng trong tháng thứ N
 *   (tính từ tháng đăng ký, N = 0..5)
 *
 * SQL logic:
 * 1. Lấy tất cả user theo tháng đăng ký (cohort)
 * 2. Với mỗi cohort, tính số user có đơn hàng trong tháng offset 0,1,2,3,4,5
 *
 * Bảo mật: Yêu cầu quyền `read:reports`
 */
export async function GET(request: NextRequest) {
  try {
    const admin = await requirePermission('read:reports');
    if (!admin) {
      return ResponseWrapper.forbidden('Bạn không có quyền xem báo cáo Cohort');
    }

    const { searchParams } = new URL(request.url);

    const startParam = searchParams.get('start');
    const endParam = searchParams.get('end');

    let startDateStr: string;
    let endDateStr: string;

    if (startParam && endParam) {
      startDateStr = startParam;
      endDateStr = endParam;
    } else {
      const monthsBack = Math.min(parseInt(searchParams.get('months') || '6'), 12);
      const now = new Date();
      const past = new Date();
      past.setMonth(now.getMonth() - monthsBack);
      startDateStr = past.toISOString().split('T')[0];
      endDateStr = now.toISOString().split('T')[0];
    }

    const startMonthStr = `${startDateStr.slice(0, 7)}-01`;
    const endMonthStr = `${endDateStr.slice(0, 7)}-01`;

    const PAID_STATUSES = `('payment_received', 'confirmed', 'processing', 'shipped', 'delivered')`;

    // ─── Query 1: Cohort size theo tháng đăng ký ────────────────────────────
    const cohortSizes = await db.execute(sql`
      SELECT
        DATE_FORMAT(u.created_at, '%Y-%m')  AS cohort_month,
        COUNT(u.id)                          AS total_users
      FROM users u
      WHERE
        u.deleted_at IS NULL
        AND u.created_at >= STR_TO_DATE(${startMonthStr}, '%Y-%m-%d')
        AND u.created_at <= LAST_DAY(STR_TO_DATE(${endMonthStr}, '%Y-%m-%d'))
      GROUP BY cohort_month
      ORDER BY cohort_month ASC
    `);

    // ─── Query 2: Retention per offset ──────────────────────────────────────
    const retentionRows = await db.execute(sql`
      SELECT
        cohort_month,
        month_offset,
        retained_users
      FROM (
        SELECT
          DATE_FORMAT(u.created_at, '%Y-%m')                          AS cohort_month,
          TIMESTAMPDIFF(
            MONTH,
            STR_TO_DATE(CONCAT(DATE_FORMAT(u.created_at, '%Y-%m'), '-01'), '%Y-%m-%d'),
            STR_TO_DATE(CONCAT(DATE_FORMAT(o.placed_at,  '%Y-%m'), '-01'), '%Y-%m-%d')
          )                                                            AS month_offset,
          COUNT(DISTINCT u.id)                                         AS retained_users
        FROM users u
        INNER JOIN orders o ON o.user_id = u.id
        WHERE
          u.deleted_at IS NULL
          AND u.created_at >= STR_TO_DATE(${startMonthStr}, '%Y-%m-%d')
          AND u.created_at <= LAST_DAY(STR_TO_DATE(${endMonthStr}, '%Y-%m-%d'))
          AND o.status IN ${sql.raw(PAID_STATUSES)}
        GROUP BY cohort_month, month_offset
      ) t
      WHERE month_offset BETWEEN 0 AND 5
      ORDER BY cohort_month ASC, month_offset ASC
    `);

    // ─── Transform: gộp 2 kết quả thành cấu trúc UI cần ────────────────────
    const rawSizes = cohortSizes as unknown as [any[], any] | any[];
    const rawRetention = retentionRows as unknown as [any[], any] | any[];

    const sizes = (Array.isArray(rawSizes[0]) ? rawSizes[0] : rawSizes) as Array<{
      cohort_month: string;
      total_users: string | number;
    }>;

    const retention = (Array.isArray(rawRetention[0]) ? rawRetention[0] : rawRetention) as Array<{
      cohort_month: string;
      month_offset: string | number;
      retained_users: string | number;
    }>;

    // Build lookup map: cohort_month → { offset → retained_users }
    const retMap: Record<string, Record<number, number>> = {};
    for (const row of retention) {
      if (!row || !row.cohort_month) continue;
      const m = row.cohort_month;
      const offset = Number(row.month_offset);
      if (!retMap[m]) retMap[m] = {};
      retMap[m][offset] = Number(row.retained_users);
    }

    const MAX_OFFSETS = 6; // month 0 → 5

    const cohorts = sizes
      .filter((s) => s && typeof s.cohort_month === 'string' && s.cohort_month.includes('-'))
      .map((s) => {
        const month = s.cohort_month;
        const total = Number(s.total_users || 0);
        const offsetMap = retMap[month] || {};

        // rates[0] = month 0 = tháng đăng ký (luôn 100%)
        // rates[1..5] = % quay lại mua trong tháng offset đó
        const rates: (number | null)[] = Array.from({ length: MAX_OFFSETS }, (_, i) => {
          const cohortStart = new Date(`${month}-01`);
          const targetMonth = new Date(cohortStart);
          targetMonth.setMonth(targetMonth.getMonth() + i);

          const now = new Date();
          const currentYM = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
          const targetYM = `${targetMonth.getFullYear()}-${String(targetMonth.getMonth() + 1).padStart(2, '0')}`;

          if (targetYM > currentYM) return null; // tháng chưa tới

          if (i === 0) return 100; // tháng đăng ký luôn 100% (chính họ)
          const retained = offsetMap[i] || 0;
          return total > 0 ? Math.round((retained / total) * 1000) / 10 : 0;
        });

        // Format month label: '2026-07' → 'Tháng 07/2026'
        const parts = month.split('-');
        const year = parts[0] || '2026';
        const mon = parts[1] || '01';
        const label = `Tháng ${mon}/${year}`;

        return {
          cohortMonth: month,
          label,
          totalUsers: total,
          rates,
        };
      });

    return ResponseWrapper.success({
      cohorts,
      meta: {
        startDate: startDateStr,
        endDate: endDateStr,
        maxOffsets: MAX_OFFSETS,
        generatedAt: new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error('Cohort Retention Error:', error);
    return ResponseWrapper.serverError('Lỗi khi tính toán Cohort Retention', error);
  }
}
