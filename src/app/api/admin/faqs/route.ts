import { NextRequest } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { faqs as faqsTable } from '@/lib/db/schema';
import { eq, desc, asc, count, isNull } from 'drizzle-orm';
import { requirePermission } from '@/lib/auth/auth';
import { sanitizeRichContent } from '@/lib/security/sanitize';
import { logAdminAction } from '@/lib/db/repositories/audit';
import { ResponseWrapper } from '@/lib/api/api-response';

export const dynamic = 'force-dynamic';

/**
 * API Quản lý danh sách Câu hỏi thường gặp (FAQs) - Admin.
 * Chức năng:
 * - GET: Liệt kê danh sách FAQ (Paginated, sắp xếp theo vị trí).
 * - POST: Tạo mới FAQ (Sanitize nội dung HTML).
 * - PUT: Cập nhật thông tin FAQ theo ID.
 * - DELETE: Xóa vĩnh viễn FAQ theo ID.
 * Bảo mật: Yêu cầu quyền Admin.
 */

export async function GET(request: NextRequest) {
  try {
    const admin = await requirePermission('read:faqs');
    if (!admin) {
      return ResponseWrapper.forbidden('Bạn không có quyền xem FAQ');
    }

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = Math.min(parseInt(searchParams.get('limit') || '20'), 100);
    const offset = (page - 1) * limit;

    const faqsData = await db
      .select()
      .from(faqsTable)
      .where(isNull(faqsTable.deletedAt))
      .orderBy(asc(faqsTable.position), desc(faqsTable.createdAt))
      .limit(limit)
      .offset(offset);

    const [{ total }] = await db
      .select({ total: count() })
      .from(faqsTable)
      .where(isNull(faqsTable.deletedAt));

    const pagination = {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    };

    return ResponseWrapper.success(faqsData, undefined, 200, pagination);
  } catch (error: any) {
    console.error('Error fetching FAQs:', error);
    return ResponseWrapper.serverError(
      `Lỗi server khi tải danh sách FAQ: ${error?.message || String(error)}`,
      error
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const admin = await requirePermission('write:faqs');
    if (!admin) {
      return ResponseWrapper.forbidden('Bạn không có quyền tạo FAQ');
    }

    const body = await request.json();
    const { question, category_id, categoryId, position, is_active, isActive } = body;
    const answer = sanitizeRichContent(body.answer || '');

    if (!question || !answer) {
      return ResponseWrapper.error('Câu hỏi và câu trả lời là bắt buộc', 400);
    }

    const [result] = await db.insert(faqsTable).values({
      question,
      answer,
      categoryId: categoryId || category_id || 1,
      position: position || 0,
      isActive:
        isActive !== undefined
          ? isActive
            ? 1
            : 0
          : is_active !== undefined
            ? is_active
              ? 1
              : 0
            : 1,
    });

    const insertId = (result as any).insertId;

    const responseData = {
      id: insertId,
      question,
      answer,
      categoryId: categoryId || category_id,
      position,
      isActive:
        isActive !== undefined
          ? isActive
            ? 1
            : 0
          : is_active !== undefined
            ? is_active
              ? 1
              : 0
            : 1,
    };

    await logAdminAction(admin.userId, 'CREATE_FAQ', 'faqs', insertId, null, responseData, request);

    return ResponseWrapper.success(responseData, 'Đã tạo FAQ thành công');
  } catch (error) {
    console.error('Error creating FAQ:', error);
    return ResponseWrapper.serverError('Lỗi server khi tạo FAQ', error);
  }
}

export async function PUT(request: NextRequest) {
  try {
    const admin = await requirePermission('write:faqs');
    if (!admin) {
      return ResponseWrapper.forbidden('Bạn không có quyền cập nhật FAQ');
    }

    const body = await request.json();
    const { id, question, category_id, categoryId, position, is_active, isActive } = body;
    const answer = sanitizeRichContent(body.answer || '');

    if (!id) {
      return ResponseWrapper.error('ID là bắt buộc để cập nhật', 400);
    }

    // Determine values for either snake_case or camelCase to be safe
    const finalIsActive =
      isActive !== undefined
        ? isActive
          ? 1
          : 0
        : is_active !== undefined
          ? is_active
            ? 1
            : 0
          : undefined;

    const [updateResult] = await db
      .update(faqsTable)
      .set({
        question,
        answer,
        categoryId: categoryId || category_id || 1,
        position: position || 0,
        ...(finalIsActive !== undefined && { isActive: finalIsActive }),
        updatedAt: new Date(),
      })
      .where(eq(faqsTable.id, id));

    if (updateResult.affectedRows === 0) {
      return ResponseWrapper.notFound('Không tìm thấy FAQ để cập nhật');
    }

    await logAdminAction(
      admin.userId,
      'UPDATE_FAQ',
      'faqs',
      id,
      null, // In a real app we'd fetch old values, but for brevity we'll log the new ones
      body,
      request
    );

    return ResponseWrapper.success(null, 'Đã cập nhật FAQ thành công');
  } catch (error) {
    console.error('Error updating FAQ:', error);
    return ResponseWrapper.serverError('Lỗi server khi cập nhật FAQ', error);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const admin = await requirePermission('write:faqs');
    if (!admin) {
      return ResponseWrapper.forbidden('Bạn không có quyền xóa FAQ');
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return ResponseWrapper.error('ID là bắt buộc để xóa', 400);
    }

    const [deleteResult] = await db.delete(faqsTable).where(eq(faqsTable.id, parseInt(id)));

    if (deleteResult.affectedRows === 0) {
      return ResponseWrapper.notFound('Không tìm thấy FAQ để xóa');
    }

    await logAdminAction(admin.userId, 'DELETE_FAQ', 'faqs', id, null, { id }, request);

    return ResponseWrapper.success(null, 'Đã xóa FAQ thành công');
  } catch (error) {
    console.error('Error deleting FAQ:', error);
    return ResponseWrapper.serverError('Lỗi server khi xóa FAQ', error);
  }
}
