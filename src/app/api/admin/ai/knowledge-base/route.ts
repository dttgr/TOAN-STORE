import { NextRequest } from 'next/server';
import { requirePermission } from '@/lib/auth/auth';
import { ResponseWrapper } from '@/lib/api/api-response';
import { db } from '@/lib/db/drizzle';
import { aiKnowledgeDocs } from '@/lib/db/schema';
import { eq, desc, and, like, sql } from 'drizzle-orm';
import { logAdminAction } from '@/lib/db/repositories/audit';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const admin = await requirePermission('read:ai_knowledge');
    if (!admin) return ResponseWrapper.forbidden();

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = Math.min(parseInt(searchParams.get('limit') || '20'), 100);
    const search = searchParams.get('search');
    const contentType = searchParams.get('content_type');
    const offset = (page - 1) * limit;

    const filters: any[] = [];
    if (search) filters.push(like(aiKnowledgeDocs.title, `%${search}%`));
    if (contentType) filters.push(eq(aiKnowledgeDocs.contentType, contentType as any));

    const data = await db
      .select({
        id: aiKnowledgeDocs.id,
        title: aiKnowledgeDocs.title,
        titleEn: aiKnowledgeDocs.titleEn,
        contentType: aiKnowledgeDocs.contentType,
        isActive: aiKnowledgeDocs.isActive,
        createdAt: aiKnowledgeDocs.createdAt,
        updatedAt: aiKnowledgeDocs.updatedAt,
        // truncated content preview
        contentPreview: sql<string>`LEFT(${aiKnowledgeDocs.content}, 200)`,
      })
      .from(aiKnowledgeDocs)
      .where(filters.length > 0 ? and(...filters) : undefined)
      .orderBy(desc(aiKnowledgeDocs.createdAt))
      .limit(limit)
      .offset(offset);

    const [{ total }] = await db
      .select({ total: sql<number>`count(*)` })
      .from(aiKnowledgeDocs)
      .where(filters.length > 0 ? and(...filters) : undefined);

    return ResponseWrapper.success({ docs: data }, undefined, 200, {
      page,
      limit,
      total: Number(total),
      totalPages: Math.ceil(Number(total) / limit),
    });
  } catch (error: any) {
    return ResponseWrapper.serverError('Lỗi khi tải danh sách tài liệu AI', error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const admin = await requirePermission('write:ai_knowledge');
    if (!admin) return ResponseWrapper.forbidden();

    const body = await request.json();
    const { title, titleEn, content, contentType } = body;

    if (!title || !content) {
      return ResponseWrapper.badRequest('Tiêu đề và nội dung là bắt buộc');
    }

    const [result] = await db.insert(aiKnowledgeDocs).values({
      title,
      titleEn: titleEn || null,
      content,
      contentType: contentType || 'custom',
      isActive: 1,
      uploadedByAdminId: admin.userId,
    });

    const docId = (result as any).insertId;
    await logAdminAction(
      admin.userId,
      'CREATE_AI_DOC',
      'ai_knowledge',
      docId,
      null,
      { title, contentType },
      request
    );
    return ResponseWrapper.success({ id: docId }, 'Thêm tài liệu AI thành công', 201);
  } catch (error: any) {
    return ResponseWrapper.serverError('Lỗi khi thêm tài liệu AI', error);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const admin = await requirePermission('write:ai_knowledge');
    if (!admin) return ResponseWrapper.forbidden();

    const body = await request.json();
    const { id, title, titleEn, content, contentType, isActive } = body;

    if (!id) return ResponseWrapper.badRequest('Thiếu id');

    const updateData: any = { updatedAt: new Date() };
    if (title !== undefined) updateData.title = title;
    if (titleEn !== undefined) updateData.titleEn = titleEn;
    if (content !== undefined) updateData.content = content;
    if (contentType !== undefined) updateData.contentType = contentType;
    if (isActive !== undefined) updateData.isActive = isActive ? 1 : 0;

    await db
      .update(aiKnowledgeDocs)
      .set(updateData)
      .where(eq(aiKnowledgeDocs.id, Number(id)));
    await logAdminAction(
      admin.userId,
      'UPDATE_AI_DOC',
      'ai_knowledge',
      id,
      null,
      updateData,
      request
    );
    return ResponseWrapper.success(null, 'Cập nhật tài liệu AI thành công');
  } catch (error: any) {
    return ResponseWrapper.serverError('Lỗi khi cập nhật tài liệu AI', error);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const admin = await requirePermission('write:ai_knowledge');
    if (!admin) return ResponseWrapper.forbidden();

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) return ResponseWrapper.badRequest('Thiếu id');

    await db.delete(aiKnowledgeDocs).where(eq(aiKnowledgeDocs.id, Number(id)));
    await logAdminAction(admin.userId, 'DELETE_AI_DOC', 'ai_knowledge', id, null, null, request);
    return ResponseWrapper.success(null, 'Đã xóa tài liệu AI');
  } catch (error: any) {
    return ResponseWrapper.serverError('Lỗi khi xóa tài liệu AI', error);
  }
}
