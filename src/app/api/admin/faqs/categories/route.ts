import { NextRequest } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { faqCategories } from '@/lib/db/schema';
import { eq, desc, asc } from 'drizzle-orm';
import { requirePermission } from '@/lib/auth/auth';
import { ResponseWrapper } from '@/lib/api/api-response';
import { logAdminAction } from '@/lib/db/repositories/audit';

/**
 * API Quản lý danh mục Câu hỏi thường gặp (FAQ Categories).
 */
export async function GET(request: NextRequest) {
  try {
    const admin = await requirePermission('read:faqs');
    if (!admin) return ResponseWrapper.forbidden('Bạn không có quyền xem danh mục FAQ');

    const categories = await db
      .select()
      .from(faqCategories)
      .orderBy(asc(faqCategories.position), desc(faqCategories.createdAt));

    return ResponseWrapper.success(categories);
  } catch (error) {
    console.error('Error fetching FAQ categories:', error);
    return ResponseWrapper.serverError('Internal server error');
  }
}

export async function POST(request: NextRequest) {
  try {
    const admin = await requirePermission('write:faqs');
    if (!admin) return ResponseWrapper.forbidden('Bạn không có quyền tạo danh mục FAQ');

    let body: any;
    try {
      body = await request.json();
    } catch {
      return ResponseWrapper.badRequest('JSON body không hợp lệ');
    }
    const { name, slug, description, icon, position, sectionLinks, isActive } = body;

    if (!name || !slug) {
      return ResponseWrapper.error('Name and slug are required', 400);
    }

    const [result] = await db.insert(faqCategories).values({
      name,
      slug,
      description,
      icon,
      position: position || 0,
      sectionLinks: sectionLinks || [],
      isActive: isActive !== undefined ? (isActive ? 1 : 0) : 1,
    });

    const insertId = (result as any).insertId;

    await logAdminAction(
      admin.userId,
      'CREATE_FAQ_CATEGORY',
      'faq_categories',
      insertId,
      null,
      {
        id: insertId,
        name,
        slug,
        description,
        icon,
        position: position || 0,
        sectionLinks: sectionLinks || [],
        isActive: isActive !== undefined ? (isActive ? 1 : 0) : 1,
      },
      request
    );

    return ResponseWrapper.success(null, 'Created successfully', 201);
  } catch (error) {
    console.error('Error creating FAQ category:', error);
    return ResponseWrapper.serverError('Internal server error');
  }
}

export async function PUT(request: NextRequest) {
  try {
    const admin = await requirePermission('write:faqs');
    if (!admin) return ResponseWrapper.forbidden('Bạn không có quyền cập nhật danh mục FAQ');

    let body: any;
    try {
      body = await request.json();
    } catch {
      return ResponseWrapper.badRequest('JSON body không hợp lệ');
    }
    const { id, name, slug, description, icon, position, sectionLinks, isActive } = body;

    if (!id) return ResponseWrapper.error('ID required', 400);

    const numericId = Number(id);

    const updates: any = {};
    if (name) updates.name = name;
    if (slug) updates.slug = slug;
    if (description !== undefined) updates.description = description;
    if (icon !== undefined) updates.icon = icon;
    if (position !== undefined) updates.position = position;
    if (sectionLinks !== undefined) updates.sectionLinks = sectionLinks;
    if (isActive !== undefined) updates.isActive = isActive ? 1 : 0;

    const [oldCategory] = await db
      .select()
      .from(faqCategories)
      .where(eq(faqCategories.id, numericId))
      .limit(1);

    if (!oldCategory) return ResponseWrapper.notFound('FAQ category not found');

    await db.update(faqCategories).set(updates).where(eq(faqCategories.id, numericId));

    await logAdminAction(
      admin.userId,
      'UPDATE_FAQ_CATEGORY',
      'faq_categories',
      numericId,
      oldCategory,
      updates,
      request
    );

    return ResponseWrapper.success(null, 'Updated successfully');
  } catch (error) {
    console.error('Error updating FAQ category:', error);
    return ResponseWrapper.serverError('Internal server error');
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const admin = await requirePermission('write:faqs');
    if (!admin) return ResponseWrapper.forbidden('Bạn không có quyền xóa danh mục FAQ');

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) return ResponseWrapper.error('ID required', 400);

    const numericId = parseInt(id);

    const [oldCategory] = await db
      .select()
      .from(faqCategories)
      .where(eq(faqCategories.id, numericId))
      .limit(1);

    if (!oldCategory) return ResponseWrapper.notFound('FAQ category not found');

    await db.delete(faqCategories).where(eq(faqCategories.id, numericId));

    await logAdminAction(
      admin.userId,
      'DELETE_FAQ_CATEGORY',
      'faq_categories',
      numericId,
      oldCategory,
      { deleted: true },
      request
    );

    return ResponseWrapper.success(null, 'Deleted successfully');
  } catch (error) {
    console.error('Error deleting FAQ category:', error);
    return ResponseWrapper.serverError('Internal server error');
  }
}
