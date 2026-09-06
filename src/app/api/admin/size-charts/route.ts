import { NextRequest } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { sizeCharts } from '@/lib/db/schema';
import { ResponseWrapper } from '@/lib/api/api-response';
import { checkAdminAuth } from '@/lib/auth/auth';
import { logAdminAction } from '@/lib/db/repositories/audit';
import { eq, desc } from 'drizzle-orm';
import { ensureSizeChartsTableAndSeed } from '@/lib/db/repositories/sizeCharts';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const auth = await checkAdminAuth();
    if (!auth) return ResponseWrapper.forbidden('Bạn không có quyền truy cập');

    await ensureSizeChartsTableAndSeed();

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

    await ensureSizeChartsTableAndSeed();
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
        { brand, category, gender },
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
        { brand, category, gender },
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

    if (!id) {
      return ResponseWrapper.error('ID bảng size là bắt buộc', 400);
    }

    await db.delete(sizeCharts).where(eq(sizeCharts.id, Number(id)));

    await logAdminAction(
      auth.userId,
      'DELETE_SIZE_CHART',
      'size_chart',
      String(id),
      null,
      null,
      req
    ).catch(console.error);

    return ResponseWrapper.success(null, 'Xóa bảng size thành công');
  } catch (error: any) {
    return ResponseWrapper.serverError('Lỗi xóa bảng size', error);
  }
}
