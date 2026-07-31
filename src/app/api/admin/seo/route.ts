import { NextRequest } from 'next/server';
import { requirePermission } from '@/lib/auth/auth';
import { getSeoMetadata, upsertSeoMetadata, deleteSeoMetadata } from '@/lib/db/repositories/seo';
import { ResponseWrapper } from '@/lib/api/api-response';
import { logAdminAction } from '@/lib/db/repositories/audit';

/**
 * API Truy xuất cấu hình SEO (Meta data) cho một thực thể cụ thể (Product/News/Category).
 */
import { db } from '@/lib/db/drizzle';
import { seoMetadata } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const admin = await requirePermission('read:seo');
    if (!admin) {
      return ResponseWrapper.forbidden('Bạn không có quyền xem SEO');
    }

    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type') as any;
    const idStr = searchParams.get('id');

    if (!type) {
      return ResponseWrapper.error('Missing type', 400);
    }

    if (idStr) {
      const id = parseInt(idStr);
      const metadata = await getSeoMetadata(type, id);
      return ResponseWrapper.success(metadata);
    } else {
      const list = await db.select().from(seoMetadata).where(eq(seoMetadata.entityType, type));
      return ResponseWrapper.success(list);
    }
  } catch (error) {
    console.error('SEO Get Error:', error);
    return ResponseWrapper.serverError('Server error', error);
  }
}

/**
 * API Cập nhật hoặc chèn mới (Upsert) cấu hình SEO.
 */
export async function POST(request: NextRequest) {
  try {
    const admin = await requirePermission('write:seo');
    if (!admin) {
      return ResponseWrapper.forbidden('Bạn không có quyền cập nhật SEO');
    }

    const body = await request.json();
    const result = await upsertSeoMetadata(body);

    if (!result) {
      return ResponseWrapper.error('Failed to update SEO metadata', 400);
    }

    await logAdminAction(
      admin.userId,
      'UPDATE_SEO',
      'seo_metadata',
      body.entity_id,
      null,
      body,
      request
    );

    return ResponseWrapper.success(null, 'SEO metadata updated successfully');
  } catch (error) {
    console.error('SEO Upsert Error:', error);
    return ResponseWrapper.serverError('Server error', error);
  }
}

/**
 * API Gỡ bỏ cấu hình SEO của một thực thể.
 */
export async function DELETE(request: NextRequest) {
  try {
    const admin = await requirePermission('write:seo');
    if (!admin) {
      return ResponseWrapper.forbidden('Bạn không có quyền xóa SEO');
    }

    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type') as any;
    const id = parseInt(searchParams.get('id') || '0');

    if (!type || !id) {
      return ResponseWrapper.error('Missing type or id', 400);
    }

    const result = await deleteSeoMetadata(type, id);

    if (!result) {
      return ResponseWrapper.error('Failed to delete SEO metadata', 400);
    }

    await logAdminAction(admin.userId, 'DELETE_SEO', 'seo_metadata', id, null, { type }, request);

    return ResponseWrapper.success(null, 'SEO metadata deleted successfully');
  } catch (error) {
    console.error('SEO Delete Error:', error);
    return ResponseWrapper.serverError('Server error', error);
  }
}
