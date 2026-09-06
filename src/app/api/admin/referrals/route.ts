import { NextRequest } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { referralCodes, referrals, users, orders } from '@/lib/db/schema';
import { ResponseWrapper } from '@/lib/api/api-response';
import { checkAdminAuth } from '@/lib/auth/auth';
import { logAdminAction } from '@/lib/db/repositories/audit';
import { eq, desc, sql, or, like, and } from 'drizzle-orm';

export const dynamic = 'force-dynamic';

/**
 * GET /api/admin/referrals
 * Lấy danh sách mã giới thiệu (mode=codes) hoặc nhật ký giới thiệu (mode=referrals)
 */
export async function GET(req: NextRequest) {
  try {
    const auth = await checkAdminAuth();
    if (!auth) return ResponseWrapper.unauthorized('Bạn không có quyền truy cập');

    const { searchParams } = new URL(req.url);
    const mode = searchParams.get('mode') || 'codes';
    const search = searchParams.get('search') || '';
    const page = Number(searchParams.get('page')) || 1;
    const limit = Number(searchParams.get('limit')) || 20;
    const offset = (page - 1) * limit;

    // 1. Thống kê tổng quan KPI
    const [codesCount] = await db.select({ count: sql<number>`count(*)` }).from(referralCodes);

    const [referralsCount] = await db.select({ count: sql<number>`count(*)` }).from(referrals);

    const [rewardedCount] = await db
      .select({ count: sql<number>`count(*)` })
      .from(referrals)
      .where(eq(referrals.status, 'rewarded'));

    const [pendingCount] = await db
      .select({ count: sql<number>`count(*)` })
      .from(referrals)
      .where(eq(referrals.status, 'pending'));

    const stats = {
      totalCodes: Number(codesCount?.count || 0),
      totalReferrals: Number(referralsCount?.count || 0),
      totalRewarded: Number(rewardedCount?.count || 0),
      totalPending: Number(pendingCount?.count || 0),
    };

    if (mode === 'referrals') {
      // 2. Lấy danh sách nhật ký giới thiệu (Referral Logs)
      const logs = await db
        .select({
          id: referrals.id,
          referralCodeId: referrals.referralCodeId,
          referrerUserId: referrals.referrerUserId,
          referredUserId: referrals.referredUserId,
          status: referrals.status,
          qualifyingOrderId: referrals.qualifyingOrderId,
          referrerRewardedAt: referrals.referrerRewardedAt,
          referredRewardedAt: referrals.referredRewardedAt,
          createdAt: referrals.createdAt,
          code: referralCodes.code,
          rewardType: referralCodes.rewardType,
          referrerRewardValue: referralCodes.referrerRewardValue,
          referredRewardValue: referralCodes.referredRewardValue,
          orderTotal: orders.total,
          orderStatus: orders.status,
        })
        .from(referrals)
        .leftJoin(referralCodes, eq(referrals.referralCodeId, referralCodes.id))
        .leftJoin(orders, eq(referrals.qualifyingOrderId, orders.id))
        .orderBy(desc(referrals.createdAt))
        .limit(limit)
        .offset(offset);

      return ResponseWrapper.success({
        stats,
        data: logs,
        pagination: { page, limit, total: stats.totalReferrals },
      });
    }

    // 3. Mặc định: Lấy danh sách Mã giới thiệu (Referral Codes)
    const filters = [];
    if (search.trim()) {
      filters.push(
        or(
          like(referralCodes.code, `%${search.trim()}%`),
          like(users.fullName, `%${search.trim()}%`),
          like(users.email, `%${search.trim()}%`)
        )!
      );
    }

    const codes = await db
      .select({
        id: referralCodes.id,
        userId: referralCodes.userId,
        code: referralCodes.code,
        rewardType: referralCodes.rewardType,
        referrerRewardValue: referralCodes.referrerRewardValue,
        referredRewardValue: referralCodes.referredRewardValue,
        maxUses: referralCodes.maxUses,
        useCount: referralCodes.useCount,
        isActive: referralCodes.isActive,
        expiresAt: referralCodes.expiresAt,
        createdAt: referralCodes.createdAt,
        ownerName: users.fullName,
        ownerEmail: users.email,
      })
      .from(referralCodes)
      .leftJoin(users, eq(referralCodes.userId, users.id))
      .where(filters.length > 0 ? and(...filters) : undefined)
      .orderBy(desc(referralCodes.createdAt))
      .limit(limit)
      .offset(offset);

    return ResponseWrapper.success({
      stats,
      data: codes,
      pagination: { page, limit, total: stats.totalCodes },
    });
  } catch (error) {
    console.error('[Admin Referrals GET Error]:', error);
    return ResponseWrapper.serverError('Lỗi lấy danh sách giới thiệu & mã thưởng');
  }
}

/**
 * POST /api/admin/referrals
 * Admin tạo thủ công mã giới thiệu cho khách hàng
 */
export async function POST(req: NextRequest) {
  try {
    const auth = await checkAdminAuth();
    if (!auth) return ResponseWrapper.unauthorized('Bạn không có quyền truy cập');

    const body = await req.json();
    const {
      userId,
      code,
      rewardType,
      referrerRewardValue,
      referredRewardValue,
      maxUses,
      expiresAt,
    } = body;

    if (!userId || !code) {
      return ResponseWrapper.badRequest('Vui lòng nhập ID người dùng và Mã giới thiệu');
    }

    const normalizedCode = String(code).trim().toUpperCase();

    // Kiểm tra trùng mã
    const [existing] = await db
      .select()
      .from(referralCodes)
      .where(eq(referralCodes.code, normalizedCode))
      .limit(1);

    if (existing) {
      return ResponseWrapper.badRequest('Mã giới thiệu này đã tồn tại');
    }

    await db.insert(referralCodes).values({
      userId: Number(userId),
      code: normalizedCode,
      rewardType: rewardType || 'points',
      referrerRewardValue: referrerRewardValue
        ? String(Number(referrerRewardValue).toFixed(2))
        : '0.00',
      referredRewardValue: referredRewardValue
        ? String(Number(referredRewardValue).toFixed(2))
        : '0.00',
      maxUses: maxUses ? Number(maxUses) : null,
      expiresAt: expiresAt ? new Date(expiresAt) : null,
      isActive: 1,
    });

    await logAdminAction(
      auth.userId,
      'CREATE_REFERRAL_CODE',
      'referral_codes',
      null,
      null,
      { code: normalizedCode, userId },
      req
    );

    return ResponseWrapper.success(null, 'Tạo mã giới thiệu thành công');
  } catch (error) {
    console.error('[Admin Referrals POST Error]:', error);
    return ResponseWrapper.serverError('Lỗi tạo mã giới thiệu');
  }
}

/**
 * PUT /api/admin/referrals
 * Cập nhật cấu hình mã hoặc duyệt thưởng referral
 */
export async function PUT(req: NextRequest) {
  try {
    const auth = await checkAdminAuth();
    if (!auth) return ResponseWrapper.unauthorized('Bạn không có quyền truy cập');

    const body = await req.json();
    const { action, id, status, isActive, referrerRewardValue, referredRewardValue, maxUses } =
      body;

    if (action === 'update_referral_status') {
      // Cập nhật trạng thái duyệt thưởng cho lượt giới thiệu
      if (!id || !status) {
        return ResponseWrapper.badRequest('Thiếu ID hoặc trạng thái referral');
      }

      await db
        .update(referrals)
        .set({
          status: status,
          referrerRewardedAt: status === 'rewarded' ? new Date() : undefined,
          referredRewardedAt: status === 'rewarded' ? new Date() : undefined,
        })
        .where(eq(referrals.id, Number(id)));

      await logAdminAction(
        auth.userId,
        'UPDATE_REFERRAL_STATUS',
        'referrals',
        id,
        null,
        { status },
        req
      );

      return ResponseWrapper.success(null, 'Cập nhật trạng thái duyệt thưởng thành công');
    }

    // Cập nhật mã referral code
    if (!id) {
      return ResponseWrapper.badRequest('Thiếu ID mã giới thiệu');
    }

    await db
      .update(referralCodes)
      .set({
        isActive: isActive !== undefined ? (isActive ? 1 : 0) : undefined,
        referrerRewardValue:
          referrerRewardValue !== undefined
            ? String(Number(referrerRewardValue).toFixed(2))
            : undefined,
        referredRewardValue:
          referredRewardValue !== undefined
            ? String(Number(referredRewardValue).toFixed(2))
            : undefined,
        maxUses: maxUses !== undefined ? (maxUses ? Number(maxUses) : null) : undefined,
      })
      .where(eq(referralCodes.id, Number(id)));

    await logAdminAction(
      auth.userId,
      'UPDATE_REFERRAL_CODE',
      'referral_codes',
      id,
      null,
      body,
      req
    );

    return ResponseWrapper.success(null, 'Cập nhật mã giới thiệu thành công');
  } catch (error) {
    console.error('[Admin Referrals PUT Error]:', error);
    return ResponseWrapper.serverError('Lỗi cập nhật');
  }
}

/**
 * DELETE /api/admin/referrals?id=123
 * Vô hiệu hóa hoặc xóa mã giới thiệu
 */
export async function DELETE(req: NextRequest) {
  try {
    const auth = await checkAdminAuth();
    if (!auth) return ResponseWrapper.unauthorized('Bạn không có quyền truy cập');

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) {
      return ResponseWrapper.badRequest('Thiếu ID');
    }

    await db.delete(referralCodes).where(eq(referralCodes.id, Number(id)));

    await logAdminAction(
      auth.userId,
      'DELETE_REFERRAL_CODE',
      'referral_codes',
      id,
      null,
      null,
      req
    );

    return ResponseWrapper.success(null, 'Đã xóa mã giới thiệu');
  } catch (error: any) {
    console.error('[Admin Referrals DELETE Error]:', error);
    if (error?.code === 'ER_ROW_IS_REFERENCED_2') {
      return ResponseWrapper.badRequest(
        'Mã giới thiệu này đã có lượt sử dụng thực tế và được bảo toàn lịch sử. Bạn có thể bấm Tắt hoạt động (Disable) thay vì xóa.'
      );
    }
    return ResponseWrapper.serverError('Lỗi xóa mã giới thiệu');
  }
}
