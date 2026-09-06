import { NextRequest } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { loyaltyTiers } from '@/lib/db/schema';
import { ResponseWrapper } from '@/lib/api/api-response';
import { checkAdminAuth } from '@/lib/auth/auth';
import { logAdminAction } from '@/lib/db/repositories/audit';
import { asc, eq } from 'drizzle-orm';

export const dynamic = 'force-dynamic';

/**
 * GET /api/admin/loyalty/tiers
 * Lấy danh sách tất cả các hạng thành viên theo thứ tự bậc position
 */
export async function GET() {
  try {
    const auth = await checkAdminAuth();
    if (!auth) return ResponseWrapper.unauthorized('Bạn không có quyền truy cập');

    const tiers = await db.select().from(loyaltyTiers).orderBy(asc(loyaltyTiers.position));

    return ResponseWrapper.success(tiers);
  } catch (error) {
    console.error('[Admin Loyalty Tiers GET Error]:', error);
    return ResponseWrapper.serverError('Lỗi lấy danh sách hạng thành viên');
  }
}

/**
 * PUT /api/admin/loyalty/tiers
 * Cập nhật cấu hình quyền lợi của một hạng thành viên
 */
export async function PUT(req: NextRequest) {
  try {
    const auth = await checkAdminAuth();
    if (!auth) return ResponseWrapper.unauthorized('Bạn không có quyền truy cập');

    const body = await req.json();
    const {
      id,
      name,
      minLifetimePoints,
      discountPercent,
      pointsMultiplier,
      freeShippingThreshold,
      benefitsJson,
      isActive,
    } = body;

    if (!id) {
      return ResponseWrapper.badRequest('Thiếu ID hạng thành viên');
    }

    // Kiểm tra dữ liệu hợp lệ
    const numDiscount = Number(discountPercent);
    if (isNaN(numDiscount) || numDiscount < 0 || numDiscount > 100) {
      return ResponseWrapper.badRequest('% Giảm giá phải từ 0 đến 100');
    }

    const numMultiplier = Number(pointsMultiplier);
    if (isNaN(numMultiplier) || numMultiplier < 1) {
      return ResponseWrapper.badRequest('Hệ số nhân điểm phải lớn hơn hoặc bằng 1.0');
    }

    const [existing] = await db
      .select()
      .from(loyaltyTiers)
      .where(eq(loyaltyTiers.id, Number(id)))
      .limit(1);

    if (!existing) {
      return ResponseWrapper.notFound('Không tìm thấy hạng thành viên');
    }

    await db
      .update(loyaltyTiers)
      .set({
        name: name || existing.name,
        minLifetimePoints:
          minLifetimePoints !== undefined ? Number(minLifetimePoints) : existing.minLifetimePoints,
        discountPercent: String(numDiscount.toFixed(2)),
        pointsMultiplier: String(numMultiplier.toFixed(2)),
        freeShippingThreshold:
          freeShippingThreshold !== null && freeShippingThreshold !== undefined
            ? String(Number(freeShippingThreshold))
            : null,
        benefitsJson: benefitsJson !== undefined ? benefitsJson : existing.benefitsJson,
        isActive: isActive !== undefined ? (isActive ? 1 : 0) : existing.isActive,
        updatedAt: new Date(),
      })
      .where(eq(loyaltyTiers.id, Number(id)));

    // Ghi audit log
    await logAdminAction(
      auth.userId,
      'UPDATE_LOYALTY_TIER',
      'loyalty_tiers',
      id,
      existing,
      {
        name,
        minLifetimePoints,
        discountPercent,
        pointsMultiplier,
        freeShippingThreshold,
        isActive,
      },
      req
    );

    const [updated] = await db
      .select()
      .from(loyaltyTiers)
      .where(eq(loyaltyTiers.id, Number(id)))
      .limit(1);

    return ResponseWrapper.success(updated, 'Cập nhật hạng thành viên thành công');
  } catch (error) {
    console.error('[Admin Loyalty Tiers PUT Error]:', error);
    return ResponseWrapper.serverError('Lỗi cập nhật cấu hình hạng thành viên');
  }
}
