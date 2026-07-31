import { NextRequest } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { pageSections } from '@/lib/db/schema';
import { eq, and, asc } from 'drizzle-orm';
import { requirePermission } from '@/lib/auth/auth';
import { ResponseWrapper } from '@/lib/api/api-response';
import { invalidateCachePattern } from '@/lib/redis/cache';
import { logAdminAction } from '@/lib/db/repositories/audit';

export const dynamic = 'force-dynamic';

const PAGE_CACHE_PREFIX = 'page-sections:';

/**
 * GET - Lấy danh sách các khối nội dung (Page Sections).
 * Query params:
 *   - page: Lọc theo trang (home, men, women, kids)
 *   - type: Lọc theo loại section (hero_slide, featured_collection...)
 */
export async function GET(request: NextRequest) {
  try {
    const admin = await requirePermission('read:page_content');
    if (!admin) return ResponseWrapper.forbidden('Bạn không có quyền quản lý nội dung trang');

    const { searchParams } = new URL(request.url);
    const pageSlug = searchParams.get('page');
    const sectionType = searchParams.get('type');

    const conditions = [];
    if (pageSlug) conditions.push(eq(pageSections.pageSlug, pageSlug));
    if (sectionType) conditions.push(eq(pageSections.sectionType, sectionType));

    const data = await db
      .select()
      .from(pageSections)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(
        asc(pageSections.pageSlug),
        asc(pageSections.sectionType),
        asc(pageSections.displayOrder)
      );

    return ResponseWrapper.success(data);
  } catch (error) {
    console.error('Error fetching page sections:', error);
    return ResponseWrapper.serverError('Internal server error');
  }
}

/**
 * POST - Tạo khối nội dung mới cho trang Landing.
 */
export async function POST(request: NextRequest) {
  try {
    const admin = await requirePermission('write:page_content');
    if (!admin) return ResponseWrapper.forbidden('Bạn không có quyền quản lý nội dung trang');

    const body = await request.json();
    const {
      page_slug,
      section_type,
      title,
      subtitle,
      image_url,
      mobile_image_url,
      link_url,
      link_text,
      badge_text,
      icon,
      extra_data,
      display_order,
      is_active,
    } = body;

    if (!page_slug || !section_type || !title) {
      return ResponseWrapper.error('page_slug, section_type và title là bắt buộc', 400);
    }

    const [result] = await db.insert(pageSections).values({
      pageSlug: page_slug,
      sectionType: section_type,
      title,
      subtitle: subtitle || null,
      imageUrl: image_url || null,
      mobileImageUrl: mobile_image_url || null,
      linkUrl: link_url || null,
      linkText: link_text || null,
      badgeText: badge_text || null,
      icon: icon || null,
      extraData: extra_data || null,
      displayOrder: display_order || 0,
      isActive: is_active !== undefined ? (is_active ? 1 : 0) : 1,
    });

    await invalidateCachePattern(`${PAGE_CACHE_PREFIX}*`);

    const insertId = (result as any).insertId;

    await logAdminAction(
      admin.userId,
      'CREATE_PAGE_SECTION',
      'page_sections',
      insertId,
      null,
      body,
      request
    );

    return ResponseWrapper.success({ id: insertId }, 'Tạo thành công', 201);
  } catch (error) {
    console.error('Error creating page section:', error);
    return ResponseWrapper.serverError('Internal server error');
  }
}

/**
 * PUT - Cập nhật khối nội dung.
 */
export async function PUT(request: NextRequest) {
  try {
    const admin = await requirePermission('write:page_content');
    if (!admin) return ResponseWrapper.forbidden('Bạn không có quyền quản lý nội dung trang');

    const body = await request.json();
    const { id, ...fields } = body;

    if (!id) return ResponseWrapper.error('ID là bắt buộc', 400);

    const updates: any = {};
    if (fields.page_slug !== undefined) updates.pageSlug = fields.page_slug;
    if (fields.section_type !== undefined) updates.sectionType = fields.section_type;
    if (fields.title !== undefined) updates.title = fields.title;
    if (fields.subtitle !== undefined) updates.subtitle = fields.subtitle || null;
    if (fields.image_url !== undefined) updates.imageUrl = fields.image_url || null;
    if (fields.mobile_image_url !== undefined)
      updates.mobileImageUrl = fields.mobile_image_url || null;
    if (fields.link_url !== undefined) updates.linkUrl = fields.link_url || null;
    if (fields.link_text !== undefined) updates.linkText = fields.link_text || null;
    if (fields.badge_text !== undefined) updates.badgeText = fields.badge_text || null;
    if (fields.icon !== undefined) updates.icon = fields.icon || null;
    if (fields.extra_data !== undefined) updates.extraData = fields.extra_data || null;
    if (fields.display_order !== undefined) updates.displayOrder = fields.display_order;
    if (fields.is_active !== undefined) updates.isActive = fields.is_active ? 1 : 0;

    await db.update(pageSections).set(updates).where(eq(pageSections.id, id));

    await logAdminAction(
      admin.userId,
      'UPDATE_PAGE_SECTION',
      'page_sections',
      id,
      null,
      updates,
      request
    );

    await invalidateCachePattern(`${PAGE_CACHE_PREFIX}*`);

    return ResponseWrapper.success(null, 'Cập nhật thành công');
  } catch (error) {
    console.error('Error updating page section:', error);
    return ResponseWrapper.serverError('Internal server error');
  }
}

/**
 * DELETE - Xóa khối nội dung.
 */
export async function DELETE(request: NextRequest) {
  try {
    const admin = await requirePermission('write:page_content');
    if (!admin) return ResponseWrapper.forbidden('Bạn không có quyền quản lý nội dung trang');

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) return ResponseWrapper.error('ID là bắt buộc', 400);

    await db.delete(pageSections).where(eq(pageSections.id, parseInt(id)));

    await logAdminAction(
      admin.userId,
      'DELETE_PAGE_SECTION',
      'page_sections',
      id,
      null,
      { id },
      request
    );

    await invalidateCachePattern(`${PAGE_CACHE_PREFIX}*`);

    return ResponseWrapper.success(null, 'Xóa thành công');
  } catch (error) {
    console.error('Error deleting page section:', error);
    return ResponseWrapper.serverError('Internal server error');
  }
}
