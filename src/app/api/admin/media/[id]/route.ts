import { NextRequest, NextResponse } from 'next/server';
import { requirePermission } from '@/lib/auth/auth';
import { deleteMedia } from '@/lib/db/repositories/media';
import { logAdminAction } from '@/lib/db/repositories/audit';

/**
 * API Xóa tệp tin media.
 * Lưu ý: Hiện tại chỉ xóa record trong DB.
 * Trong thực tế nên xóa cả trên Cloudinary (nếu cần tiết kiệm dung lượng).
 */
export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await requirePermission('write:media');
    if (!auth) {
      return NextResponse.json(
        { success: false, error: 'Forbidden: Bạn không có quyền xóa media' },
        { status: 403 }
      );
    }

    const { id } = await params;
    await deleteMedia(parseInt(id));

    await logAdminAction(auth.userId, 'DELETE_MEDIA', 'media', id, null, null, req);

    return NextResponse.json({ success: true, message: 'Media deleted successfully' });
  } catch (error: any) {
    console.error('[API_MEDIA_DELETE] Error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
