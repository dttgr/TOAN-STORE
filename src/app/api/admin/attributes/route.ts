import { NextRequest } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { attributes as attributesTable } from '@/lib/db/schema';
import { requirePermission } from '@/lib/auth/auth';
import { eq, and, asc } from 'drizzle-orm';
import { logAdminAction } from '@/lib/db/repositories/audit';
import { ResponseWrapper } from '@/lib/api/api-response';

/**
 * API Lấy danh sách toàn bộ thuộc tính sản phẩm (Size, Color, Material, v.v.).
 */
export async function GET() {
  try {
    const admin = await requirePermission('read:products');
    if (!admin) {
      return ResponseWrapper.forbidden('Bạn không có quyền xem thuộc tính sản phẩm');
    }

    const attributes = await db
      .select({
        id: attributesTable.id,
        name: attributesTable.name,
        slug: attributesTable.slug,
        type: attributesTable.type,
        is_filterable: attributesTable.isFilterable,
        created_at: attributesTable.createdAt,
      })
      .from(attributesTable)
      .orderBy(asc(attributesTable.name));

    return ResponseWrapper.success(attributes);
  } catch (error) {
    console.error('Attributes Get Error:', error);
    return ResponseWrapper.serverError('Server error', error);
  }
}

/**
 * API Tạo mới một loại thuộc tính.
 */
export async function POST(request: Request) {
  try {
    const admin = await requirePermission('write:products');
    if (!admin) {
      return ResponseWrapper.forbidden('Bạn không có quyền tạo thuộc tính sản phẩm');
    }

    const { name, slug, type, is_filterable } = await request.json();

    const [result] = await db.insert(attributesTable).values({
      name,
      slug,
      type,
      isFilterable: is_filterable ? 1 : 0,
    });

    return ResponseWrapper.success({ id: result.insertId }, 'Attribute created successfully', 201);
  } catch (error) {
    console.error('Attribute Create Error:', error);
    return ResponseWrapper.serverError('Server error', error);
  }
}
