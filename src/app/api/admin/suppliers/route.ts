import { NextRequest } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { suppliers } from '@/lib/db/schema';
import { ResponseWrapper } from '@/lib/api/api-response';
import { checkAdminAuth } from '@/lib/auth/auth';
import { logAdminAction } from '@/lib/db/repositories/audit';
import { eq, desc, sql } from 'drizzle-orm';

export const dynamic = 'force-dynamic';

async function ensureTableExist() {
  try {
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS \`suppliers\` (
        \`id\` INT AUTO_INCREMENT PRIMARY KEY,
        \`name\` VARCHAR(255) NOT NULL,
        \`code\` VARCHAR(50) NOT NULL UNIQUE,
        \`contact_name\` VARCHAR(255),
        \`email\` VARCHAR(255),
        \`phone\` VARCHAR(50),
        \`address\` TEXT,
        \`status\` ENUM('active', 'inactive') NOT NULL DEFAULT 'active',
        \`notes\` TEXT,
        \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        \`updated_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
  } catch (err) {
    console.error('Lỗi tạo bảng suppliers:', err);
  }
}

export async function GET(req: NextRequest) {
  try {
    const auth = await checkAdminAuth();
    if (!auth) return ResponseWrapper.forbidden('Bạn không có quyền truy cập');

    await ensureTableExist();

    const list = await db.select().from(suppliers).orderBy(desc(suppliers.createdAt));

    return ResponseWrapper.success(list);
  } catch (error: any) {
    return ResponseWrapper.serverError('Lỗi tải danh sách nhà cung cấp', error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await checkAdminAuth();
    if (!auth) return ResponseWrapper.forbidden('Bạn không có quyền truy cập');

    await ensureTableExist();
    const body = await req.json();
    const { id, name, code, contactName, email, phone, address, status, notes } = body;

    if (!name || !code) {
      return ResponseWrapper.error('Tên nhà cung cấp và Mã NCC là bắt buộc', 400);
    }

    if (id) {
      // Update
      await db
        .update(suppliers)
        .set({
          name,
          code,
          contactName: contactName || null,
          email: email || null,
          phone: phone || null,
          address: address || null,
          status: status || 'active',
          notes: notes || null,
          updatedAt: new Date(),
        })
        .where(eq(suppliers.id, Number(id)));

      await logAdminAction(
        auth.userId,
        'UPDATE_SUPPLIER',
        'supplier',
        String(id),
        null,
        { name, code },
        req
      ).catch(console.error);

      return ResponseWrapper.success(null, 'Cập nhật nhà cung cấp thành công');
    } else {
      // Create
      const [inserted] = await db.insert(suppliers).values({
        name,
        code,
        contactName: contactName || null,
        email: email || null,
        phone: phone || null,
        address: address || null,
        status: status || 'active',
        notes: notes || null,
      });

      await logAdminAction(
        auth.userId,
        'CREATE_SUPPLIER',
        'supplier',
        String(inserted.insertId),
        null,
        { name, code },
        req
      ).catch(console.error);

      return ResponseWrapper.success({ id: inserted.insertId }, 'Tạo nhà cung cấp thành công');
    }
  } catch (error: any) {
    return ResponseWrapper.serverError('Lỗi lưu nhà cung cấp', error);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const auth = await checkAdminAuth();
    if (!auth) return ResponseWrapper.forbidden('Bạn không có quyền truy cập');

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id) return ResponseWrapper.error('ID là bắt buộc', 400);

    await db
      .update(suppliers)
      .set({ deletedAt: new Date(), status: 'inactive' })
      .where(eq(suppliers.id, Number(id)));

    await logAdminAction(
      auth.userId,
      'DELETE_SUPPLIER',
      'supplier',
      String(id),
      null,
      { id },
      req
    ).catch(console.error);

    return ResponseWrapper.success(null, 'Đã xóa nhà cung cấp');
  } catch (error: any) {
    return ResponseWrapper.serverError('Lỗi xóa nhà cung cấp', error);
  }
}
