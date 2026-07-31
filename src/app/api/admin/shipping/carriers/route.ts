import { NextRequest } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { shippingCarriers } from '@/lib/db/schema';
import { ResponseWrapper } from '@/lib/api/api-response';
import { checkAdminAuth } from '@/lib/auth/auth';
import { logAdminAction } from '@/lib/db/repositories/audit';
import { eq, desc, sql } from 'drizzle-orm';

export const dynamic = 'force-dynamic';

async function ensureTableExist() {
  try {
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS \`shipping_carriers\` (
        \`id\` INT AUTO_INCREMENT PRIMARY KEY,
        \`name\` VARCHAR(100) NOT NULL,
        \`code\` VARCHAR(50) NOT NULL UNIQUE,
        \`base_fee\` DECIMAL(12,2) NOT NULL DEFAULT '30000.00',
        \`free_shipping_threshold\` DECIMAL(12,2) DEFAULT '1000000.00',
        \`estimated_days\` VARCHAR(50) DEFAULT '2-4 ngày',
        \`is_active\` TINYINT NOT NULL DEFAULT 1,
        \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        \`updated_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // Insert default carriers if empty
    const [countRes]: any = await db.execute(
      sql`SELECT COUNT(*) as cnt FROM \`shipping_carriers\``
    );
    const count = countRes?.[0]?.cnt || 0;
    if (count === 0) {
      await db.execute(sql`
        INSERT INTO \`shipping_carriers\` (\`name\`, \`code\`, \`base_fee\`, \`free_shipping_threshold\`, \`estimated_days\`) VALUES
        ('Giao Hàng Nhanh (GHN)', 'GHN', 30000, 1000000, '2-3 ngày'),
        ('Giao Hàng Tiết Kiệm (GHTK)', 'GHTK', 25000, 1000000, '2-4 ngày'),
        ('Viettel Post', 'VTPOST', 28000, 1000000, '3-5 ngày'),
        ('GrabExpress (Hỏa tốc)', 'GRAB', 50000, 2000000, 'Trong ngày');
      `);
    }
  } catch (err) {
    console.error('Lỗi tạo bảng shipping_carriers:', err);
  }
}

export async function GET(req: NextRequest) {
  try {
    const auth = await checkAdminAuth();
    if (!auth) return ResponseWrapper.forbidden('Bạn không có quyền truy cập');

    await ensureTableExist();

    const list = await db.select().from(shippingCarriers).orderBy(desc(shippingCarriers.createdAt));

    return ResponseWrapper.success(list);
  } catch (error: any) {
    return ResponseWrapper.serverError('Lỗi tải danh sách đơn vị vận chuyển', error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await checkAdminAuth();
    if (!auth) return ResponseWrapper.forbidden('Bạn không có quyền truy cập');

    await ensureTableExist();
    const body = await req.json();
    const { id, name, code, baseFee, freeShippingThreshold, estimatedDays, isActive } = body;

    if (!name || !code) {
      return ResponseWrapper.error('Tên và Mã nhà vận chuyển là bắt buộc', 400);
    }

    if (id) {
      // Update
      await db
        .update(shippingCarriers)
        .set({
          name,
          code,
          baseFee: String(baseFee || 30000),
          freeShippingThreshold: freeShippingThreshold ? String(freeShippingThreshold) : null,
          estimatedDays: estimatedDays || '2-4 ngày',
          isActive: isActive !== undefined ? (isActive ? 1 : 0) : 1,
          updatedAt: new Date(),
        })
        .where(eq(shippingCarriers.id, Number(id)));

      await logAdminAction(
        auth.userId,
        'UPDATE_SHIPPING_CARRIER',
        'shipping_carrier',
        String(id),
        null,
        { name, code, isActive },
        req
      ).catch(console.error);

      return ResponseWrapper.success(null, 'Cập nhật đối tác vận chuyển thành công');
    } else {
      // Create
      const [inserted] = await db.insert(shippingCarriers).values({
        name,
        code,
        baseFee: String(baseFee || 30000),
        freeShippingThreshold: freeShippingThreshold ? String(freeShippingThreshold) : null,
        estimatedDays: estimatedDays || '2-4 ngày',
        isActive: isActive !== undefined ? (isActive ? 1 : 0) : 1,
      });

      await logAdminAction(
        auth.userId,
        'CREATE_SHIPPING_CARRIER',
        'shipping_carrier',
        String(inserted.insertId),
        null,
        { name, code },
        req
      ).catch(console.error);

      return ResponseWrapper.success(
        { id: inserted.insertId },
        'Thêm đối tác vận chuyển thành công'
      );
    }
  } catch (error: any) {
    return ResponseWrapper.serverError('Lỗi lưu đối tác vận chuyển', error);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const auth = await checkAdminAuth();
    if (!auth) return ResponseWrapper.forbidden('Bạn không có quyền truy cập');

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id) return ResponseWrapper.error('ID là bắt buộc', 400);

    await db.delete(shippingCarriers).where(eq(shippingCarriers.id, Number(id)));

    await logAdminAction(
      auth.userId,
      'DELETE_SHIPPING_CARRIER',
      'shipping_carrier',
      String(id),
      null,
      { id },
      req
    ).catch(console.error);

    return ResponseWrapper.success(null, 'Đã xóa đối tác vận chuyển');
  } catch (error: any) {
    return ResponseWrapper.serverError('Lỗi xóa đối tác vận chuyển', error);
  }
}
