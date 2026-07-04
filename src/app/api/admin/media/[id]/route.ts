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
    const mediaId = Number(id);
    if (!Number.isInteger(mediaId) || mediaId <= 0) {
      return NextResponse.json({ success: false, error: 'ID media không hợp lệ' }, { status: 400 });
    }

    await deleteMedia(mediaId);

    await logAdminAction(auth.userId, 'DELETE_MEDIA', 'media', mediaId, null, null, req);

    return NextResponse.json({ success: true, message: 'Media deleted successfully' });
  } catch (error: any) {
    console.error('[API_MEDIA_DELETE] Error:', error);
    return NextResponse.json(
      { success: false, error: 'Có lỗi xảy ra khi xóa tệp tin' },
      { status: 500 }
    );
  }
}
