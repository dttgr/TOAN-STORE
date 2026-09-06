import { NextRequest } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { news as newsTable } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { requirePermission } from '@/lib/auth/auth';
import { sanitizeRichContent } from '@/lib/security/sanitize';
import { ResponseWrapper } from '@/lib/api/api-response';
import { logAdminAction } from '@/lib/db/repositories/audit';

/**
 * API Cập nhật nội dung bài viết tin tức (Admin).
 * Chức năng:
 * - Cập nhật thông tin bài viết (Tiêu đề, Trích dẫn, Nội dung, Ảnh đại diện, Danh mục).
 * - Tự động tạo slug từ tiêu đề.
 * - Xử lý trạng thái Xuất bản (Published) và ngày xuất bản tương ứng.
 * - Tự động làm sạch mã HTML (Sanitize) để phòng chống XSS.
 * Bảo mật: Yêu cầu quyền Admin.
 */
export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requirePermission('write:news');
    if (!admin) {
      return ResponseWrapper.forbidden('Bạn không có quyền cập nhật tin tức');
    }

    const { id } = await params;
    const body = await request.json();
    const { title, excerpt, image_url, category, is_published } = body;
    const content = sanitizeRichContent(body.content || '');

    if (!title || !content) {
      return ResponseWrapper.error('Title and content are required', 400);
    }

    // Generate slug from title
    const slug = title
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');

    // 1. Get existing to check publish status
    const [existing] = await db
      .select({ isPublished: newsTable.isPublished, publishedAt: newsTable.publishedAt })
      .from(newsTable)
      .where(eq(newsTable.id, Number(id)))
      .limit(1);

    if (!existing) {
      return ResponseWrapper.notFound('Không tìm thấy bài viết tin tức');
    }

    let publishedAt = existing.publishedAt;
    if (is_published && !existing.isPublished) {
      publishedAt = new Date();
    } else if (!is_published) {
      publishedAt = null;
    }

    // 2. Update news using Drizzle
    await db
      .update(newsTable)
      .set({
        title,
        slug,
        excerpt,
        content,
        imageUrl: image_url,
        category,
        isPublished: is_published ? 1 : 0,
        publishedAt,
        updatedAt: new Date(),
      })
      .where(eq(newsTable.id, Number(id)));

    await logAdminAction(
      admin.userId,
      'UPDATE_NEWS',
      'news',
      id,
      null,
      { title, slug, category, is_published },
      request
    );

    return ResponseWrapper.success(null, 'News updated successfully');
  } catch (error: any) {
    console.error('Error updating news:', error);
    if (error.code === 'ER_DUP_ENTRY') {
      return ResponseWrapper.error('A news article with this title already exists', 400);
    }
    return ResponseWrapper.serverError('Lỗi server khi cập nhật bài viết', error);
  }
}

/**
 * API Xóa vĩnh viễn bài viết tin tức (Admin).
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requirePermission('delete:news');
    if (!admin) {
      return ResponseWrapper.forbidden('Bạn không có quyền xóa tin tức');
    }

    const { id } = await params;

    const [result] = await db
      .update(newsTable)
      .set({ deletedAt: new Date(), isPublished: 0 })
      .where(eq(newsTable.id, Number(id)));

    if (result.affectedRows === 0) {
      return ResponseWrapper.notFound('Không tìm thấy bài viết để thực hiện xóa');
    }

    await logAdminAction(admin.userId, 'DELETE_NEWS', 'news', id, null, null, request);

    return ResponseWrapper.success(null, 'News deleted successfully');
  } catch (error) {
    console.error('Error deleting news:', error);
    return ResponseWrapper.serverError('Lỗi server khi xóa bài viết', error);
  }
}

/**
 * PATCH - Cập nhật nhanh (VD: Bật/Tắt trạng thái xuất bản).
 */
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requirePermission('write:news');
    if (!admin) return ResponseWrapper.forbidden('Bạn không có quyền cập nhật tin tức');

    const { id } = await params;
    const { isPublished } = await request.json();

    if (isPublished === undefined) return ResponseWrapper.badRequest('Missing isPublished');

    await db
      .update(newsTable)
      .set({
        isPublished: isPublished ? 1 : 0,
        publishedAt: isPublished ? new Date() : null,
        updatedAt: new Date(),
      })
      .where(eq(newsTable.id, Number(id)));

    await logAdminAction(
      admin.userId,
      'TOGGLE_NEWS_STATUS',
      'news',
      id,
      { isPublished: !isPublished },
      { isPublished },
      request
    );

    return ResponseWrapper.success(null, 'Trạng thái đã cập nhật');
  } catch (error) {
    console.error('Error toggling news status:', error);
    return ResponseWrapper.serverError('Lỗi server', error);
  }
}
