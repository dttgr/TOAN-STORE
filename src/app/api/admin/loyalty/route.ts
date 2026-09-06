import { NextRequest } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { pointTransactions, users } from '@/lib/db/schema';
import { ResponseWrapper } from '@/lib/api/api-response';
import { requirePermission } from '@/lib/auth/auth';
import { logAdminAction } from '@/lib/db/repositories/audit';
import { eq, desc, sql, or, and, like } from 'drizzle-orm';

export const dynamic = 'force-dynamic';

async function ensureTableExist() {
  try {
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS \`point_transactions\` (
        \`id\` INT AUTO_INCREMENT PRIMARY KEY,
        \`user_id\` INT NOT NULL,
        \`order_id\` INT,
        \`points\` INT NOT NULL,
        \`type\` ENUM('earn', 'redeem', 'bonus', 'adjust', 'expire') NOT NULL,
        \`description\` VARCHAR(255),
        \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
  } catch (err) {
    console.error('Lỗi tạo bảng point_transactions:', err);
  }
}

export async function GET(req: NextRequest) {
  try {
    const auth = await requirePermission(['read:customers', 'read:settings', 'manage:loyalty']);
    if (!auth) return ResponseWrapper.forbidden('Bạn không có quyền truy cập');

    await ensureTableExist();

    const { searchParams } = new URL(req.url);
    const mode = searchParams.get('mode');

    if (mode === 'users') {
      const search = searchParams.get('search');
      const filters = [];
      if (search) {
        filters.push(or(like(users.fullName, `%${search}%`), like(users.email, `%${search}%`))!);
      }

      const customerList = await db
        .select({
          id: users.id,
          fullName: users.fullName,
          email: users.email,
          phone: users.phone,
          availablePoints: users.availablePoints,
          lifetimePoints: users.lifetimePoints,
          membershipTier: users.membershipTier,
        })
        .from(users)
        .where(filters.length > 0 ? and(...filters) : undefined)
        .limit(100);
      return ResponseWrapper.success(customerList);
    }

    const list = await db
      .select({
        id: pointTransactions.id,
        userId: pointTransactions.userId,
        customerName: users.fullName,
        customerEmail: users.email,
        orderId: pointTransactions.orderId,
        points: pointTransactions.points,
        type: pointTransactions.type,
        description: pointTransactions.description,
        createdAt: pointTransactions.createdAt,
      })
      .from(pointTransactions)
      .leftJoin(users, eq(pointTransactions.userId, users.id))
      .orderBy(desc(pointTransactions.createdAt))
      .limit(100);

    return ResponseWrapper.success(list);
  } catch (error: any) {
    return ResponseWrapper.serverError('Lỗi tải nhật ký tích điểm', error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requirePermission(['write:customers', 'write:settings', 'manage:loyalty']);
    if (!auth) return ResponseWrapper.forbidden('Bạn không có quyền truy cập');

    await ensureTableExist();
    const body = await req.json();
    const { userId, points, type, description } = body;

    const targetUserId = Number(userId);
    const numPoints = Number(points);

    if (!targetUserId || isNaN(numPoints)) {
      return ResponseWrapper.error('Tài khoản khách và Số điểm là bắt buộc', 400);
    }

    // 1. Insert Transaction
    const [inserted] = await db.insert(pointTransactions).values({
      userId: targetUserId,
      points: numPoints,
      type: type || 'adjust',
      description: description || 'Điều chỉnh thủ công từ Admin',
    });

    // 2. Sync User Points & Membership Tier
    const [userRow] = await db
      .select({
        availablePoints: users.availablePoints,
        lifetimePoints: users.lifetimePoints,
      })
      .from(users)
      .where(eq(users.id, targetUserId))
      .limit(1);

    if (userRow) {
      const currentAvail = userRow.availablePoints || 0;
      const currentLife = userRow.lifetimePoints || 0;

      const newAvailable = Math.max(0, currentAvail + numPoints);
      const newLifetime = numPoints > 0 ? currentLife + numPoints : currentLife;

      let newTier: 'bronze' | 'silver' | 'gold' | 'platinum' = 'bronze';
      if (newLifetime >= 10000) newTier = 'platinum';
      else if (newLifetime >= 5000) newTier = 'gold';
      else if (newLifetime >= 1000) newTier = 'silver';

      await db
        .update(users)
        .set({
          availablePoints: newAvailable,
          lifetimePoints: newLifetime,
          membershipTier: newTier,
          tierUpdatedAt: new Date(),
        })
        .where(eq(users.id, targetUserId));
    }

    await logAdminAction(
      auth.userId,
      'ADJUST_CUSTOMER_POINTS',
      'loyalty',
      String(targetUserId),
      null,
      { points: numPoints, type, description },
      req
    ).catch(console.error);

    return ResponseWrapper.success(
      { id: inserted.insertId },
      'Đã cập nhật điểm thưởng và hạng hội viên'
    );
  } catch (error: any) {
    return ResponseWrapper.serverError('Lỗi điều chỉnh điểm', error);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const auth = await requirePermission(['write:customers', 'write:settings', 'manage:loyalty']);
    if (!auth) return ResponseWrapper.forbidden('Bạn không có quyền truy cập');

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id) return ResponseWrapper.error('ID là bắt buộc', 400);

    await db.delete(pointTransactions).where(eq(pointTransactions.id, Number(id)));

    await logAdminAction(
      auth.userId,
      'DELETE_POINT_TRANSACTION',
      'loyalty',
      String(id),
      null,
      { id },
      req
    ).catch(console.error);

    return ResponseWrapper.success(null, 'Đã xóa giao dịch điểm thưởng');
  } catch (error: any) {
    return ResponseWrapper.serverError('Lỗi xóa giao dịch điểm thưởng', error);
  }
}
