import { NextRequest } from 'next/server';
import { requirePermission } from '@/lib/auth/auth';
import { ResponseWrapper } from '@/lib/api/api-response';
import { db } from '@/lib/db/drizzle';
import { combos, comboItems, products } from '@/lib/db/schema';
import { eq, desc, and, like, sql, inArray, isNull } from 'drizzle-orm';
import { logAdminAction } from '@/lib/db/repositories/audit';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const admin = await requirePermission('read:combos');
    if (!admin) return ResponseWrapper.forbidden('Bạn không có quyền xem combo');

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = Math.min(parseInt(searchParams.get('limit') || '20'), 100);
    const search = searchParams.get('search');
    const isActive = searchParams.get('is_active');
    const offset = (page - 1) * limit;

    const filters: any[] = [isNull(combos.deletedAt)];
    if (search) filters.push(like(combos.name, `%${search}%`));
    if (isActive !== null && isActive !== '')
      filters.push(eq(combos.isActive, parseInt(isActive) as any));

    const data = await db
      .select()
      .from(combos)
      .where(and(...filters))
      .orderBy(desc(combos.createdAt))
      .limit(limit)
      .offset(offset);

    const [{ total }] = await db
      .select({ total: sql<number>`count(*)` })
      .from(combos)
      .where(and(...filters));

    // Enrich with item count
    const comboIds = data.map((c) => c.id);
    let itemCounts: Record<number, number> = {};
    if (comboIds.length > 0) {
      const counts = await db
        .select({ comboId: comboItems.comboId, count: sql<number>`count(*)` })
        .from(comboItems)
        .where(inArray(comboItems.comboId, comboIds))
        .groupBy(comboItems.comboId);
      counts.forEach((c) => {
        itemCounts[c.comboId] = Number(c.count);
      });
    }

    const enriched = data.map((c) => ({ ...c, itemCount: itemCounts[c.id] || 0 }));

    return ResponseWrapper.success({ combos: enriched }, undefined, 200, {
      page,
      limit,
      total: Number(total),
      totalPages: Math.ceil(Number(total) / limit),
    });
  } catch (error: any) {
    console.error('Admin GET Combos Error:', error);
    return ResponseWrapper.serverError(
      `Lỗi khi tải danh sách combo: ${error?.message || String(error)}`,
      error
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const admin = await requirePermission('write:combos');
    if (!admin) return ResponseWrapper.forbidden();

    const body = await request.json();
    const {
      name,
      nameEn,
      description,
      descriptionEn,
      discountType,
      discountValue,
      isActive,
      startDate,
      endDate,
      items,
    } = body;

    if (!name || !discountType || discountValue === undefined) {
      return ResponseWrapper.badRequest(
        'Thiếu thông tin bắt buộc (name, discountType, discountValue)'
      );
    }

    // Generate slug from name
    const slug =
      name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '') +
      '-' +
      Date.now();

    const [result] = await db.insert(combos).values({
      name,
      nameEn: nameEn || null,
      description: description || null,
      descriptionEn: descriptionEn || null,
      slug,
      discountType,
      discountValue: String(discountValue),
      isActive: isActive ? 1 : 0,
      startDate: startDate ? new Date(startDate) : null,
      endDate: endDate ? new Date(endDate) : null,
    });

    const comboId = (result as any).insertId;

    if (items?.length > 0) {
      await db.insert(comboItems).values(
        items.map((item: any, i: number) => ({
          comboId,
          productId: Number(item.productId),
          isRequired: item.isRequired ? 1 : 0,
          specialPrice: item.specialPrice ? String(item.specialPrice) : null,
          quantity: Number(item.quantity) || 1,
          sortOrder: i,
        }))
      );
    }

    await logAdminAction(
      admin.userId,
      'CREATE_COMBO',
      'combos',
      comboId,
      null,
      { name, discountType },
      request
    );

    return ResponseWrapper.success({ id: comboId }, 'Tạo combo thành công', 201);
  } catch (error: any) {
    console.error('Admin POST Combos Error:', error);
    return ResponseWrapper.serverError('Lỗi khi tạo combo', error);
  }
}
