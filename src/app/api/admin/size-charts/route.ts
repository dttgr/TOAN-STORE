import { NextRequest } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { sizeCharts } from '@/lib/db/schema';
import { ResponseWrapper } from '@/lib/api/api-response';
import { checkAdminAuth } from '@/lib/auth/auth';
import { logAdminAction } from '@/lib/db/repositories/audit';
import { eq, desc, sql } from 'drizzle-orm';

export const dynamic = 'force-dynamic';

async function ensureTableExist() {
  try {
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS \`size_charts\` (
        \`id\` INT AUTO_INCREMENT PRIMARY KEY,
        \`brand\` VARCHAR(100) NOT NULL,
        \`category\` VARCHAR(100) NOT NULL DEFAULT 'shoes',
        \`gender\` ENUM('men', 'women', 'unisex', 'kids') NOT NULL DEFAULT 'unisex',
        \`chart_data\` JSON NOT NULL,
        \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        \`updated_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
  } catch (err) {
    console.error('Lỗi tạo bảng size_charts:', err);
  }
}

export async function GET(req: NextRequest) {
  try {
    const auth = await checkAdminAuth();
    if (!auth) return ResponseWrapper.forbidden('Bạn không có quyền truy cập');

    await ensureTableExist();

    const list = await db.select().from(sizeCharts).orderBy(desc(sizeCharts.createdAt));

    return ResponseWrapper.success(list);
  } catch (error: any) {
    return ResponseWrapper.serverError('Lỗi tải danh sách bảng size', error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await checkAdminAuth();
    if (!auth) return ResponseWrapper.forbidden('Bạn không có quyền truy cập');

    await ensureTableExist();
    const body = await req.json();
    const { id, brand, category, gender, chartData } = body;

    if (!brand || !chartData) {
      return ResponseWrapper.error('Thương hiệu và Dữ liệu ma trận size là bắt buộc', 400);
    }

    if (id) {
      // Update
      await db
        .update(sizeCharts)
        .set({
          brand,
          category: category || 'shoes',
          gender: gender || 'unisex',
          chartData,
          updatedAt: new Date(),
        })
        .where(eq(sizeCharts.id, Number(id)));

      await logAdminAction(
        auth.userId,
        'UPDATE_SIZE_CHART',
        'size_chart',
        String(id),
        null,
        { brand, gender },
        req
      ).catch(console.error);

      return ResponseWrapper.success(null, 'Cập nhật bảng size thành công');
    } else {
      // Create
      const [inserted] = await db.insert(sizeCharts).values({
        brand,
        category: category || 'shoes',
        gender: gender || 'unisex',
        chartData,
      });

      await logAdminAction(
        auth.userId,
        'CREATE_SIZE_CHART',
        'size_chart',
        String(inserted.insertId),
        null,
        { brand, gender },
        req
      ).catch(console.error);

      return ResponseWrapper.success({ id: inserted.insertId }, 'Tạo bảng size thành công');
    }
  } catch (error: any) {
    return ResponseWrapper.serverError('Lỗi lưu bảng size', error);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const auth = await checkAdminAuth();
    if (!auth) return ResponseWrapper.forbidden('Bạn không có quyền truy cập');

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id) return ResponseWrapper.error('ID là bắt buộc', 400);

    await db.delete(sizeCharts).where(eq(sizeCharts.id, Number(id)));

    await logAdminAction(
      auth.userId,
      'DELETE_SIZE_CHART',
      'size_chart',
      String(id),
      null,
      { id },
      req
    ).catch(console.error);

    return ResponseWrapper.success(null, 'Đã xóa bảng size');
  } catch (error: any) {
    return ResponseWrapper.serverError('Lỗi xóa bảng size', error);
  }
}
