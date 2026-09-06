import { NextRequest, NextResponse } from 'next/server';
import { requirePermission } from '@/lib/auth/auth';
import { getMedia, addMedia, deleteMedia, getMediaStats } from '@/lib/db/repositories/media';
import { uploadImage } from '@/lib/images/cloudinary';
import { uploadToR2 } from '@/lib/images/r2';
import { ResponseWrapper } from '@/lib/api/api-response';
import { logAdminAction } from '@/lib/db/repositories/audit';

export const dynamic = 'force-dynamic';

const SAFE_FOLDER_REGEX = /^[a-z0-9_-]{1,50}$/i;

function normalizeMediaFolder(value: FormDataEntryValue | null) {
  const folder = typeof value === 'string' ? value.trim() : '';
  return SAFE_FOLDER_REGEX.test(folder) ? folder : 'general';
}

/**
 * API Quản lý Media tập trung (Admin).
 * Chức năng:
 * - GET: Liệt kê danh sách tệp tin (Paginated, hỗ trợ tìm kiếm và lọc theo thư mục).
 * - POST: Tải lên tệp mới (Cloudinary) và lưu thông tin vào database.
 * Bảo mật: Yêu cầu quyền Admin.
 */

export async function GET(req: NextRequest) {
  try {
    const admin = await requirePermission('read:media');
    if (!admin) {
      return ResponseWrapper.forbidden('Bạn không có quyền xem thư viện media');
    }

    const { searchParams } = new URL(req.url);
    const folder = searchParams.get('folder') || undefined;
    const search = searchParams.get('search') || undefined;
    const rawPage = parseInt(searchParams.get('page') || '1');
    const page = Math.max(1, rawPage);
    const rawLimit = parseInt(searchParams.get('limit') || '30');
    const limit = Math.min(Math.max(1, rawLimit), 100);

    const [result, stats] = await Promise.all([
      getMedia({ folder, search, page, limit }),
      getMediaStats(),
    ]);

    const pagination = {
      page,
      limit,
      total: result.total,
      totalPages: Math.ceil(result.total / limit),
    };

    return ResponseWrapper.success(result.data, undefined, 200, pagination, { stats });
  } catch (error: any) {
    console.error('[API_MEDIA_GET] Error:', error);
    return ResponseWrapper.serverError('Lỗi server khi tải danh sách media', error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = await requirePermission('write:media');
    if (!admin) {
      return ResponseWrapper.forbidden('Bạn không có quyền upload media');
    }

    const formData = await req.formData();
    const file = formData.get('file') as File;
    const folderName = normalizeMediaFolder(formData.get('folder'));

    if (!file) {
      return ResponseWrapper.error('Chưa chọn tệp tin để tải lên', 400);
    }

    // Security validation: Size and Type
    const MAX_SIZE = 20 * 1024 * 1024; // 20MB
    const ALLOWED_TYPES = [
      'image/jpeg',
      'image/png',
      'image/webp',
      'image/gif',
      'video/mp4',
      'video/webm',
      'video/quicktime',
    ];

    if (file.size > MAX_SIZE) {
      return ResponseWrapper.error('Kích thước tệp tin vượt quá giới hạn 20MB', 400);
    }

    if (!ALLOWED_TYPES.includes(file.type)) {
      return ResponseWrapper.error('Định dạng tệp tin không được hỗ trợ', 400);
    }

    // 1. Upload to Storage Provider (Cloudflare R2 or Cloudinary)
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    const provider = (
      process.env.MEDIA_PROVIDER ||
      process.env.NEXT_PUBLIC_IMAGE_PROVIDER ||
      'cloudinary'
    ).toLowerCase();
    let fileUrl = '';
    let imageWidth = 0;
    let imageHeight = 0;

    if (provider === 'r2' || provider === 'cloudflare' || provider === 'cloudflare_r2') {
      try {
        const r2Result = await uploadToR2({
          fileBuffer: buffer,
          fileName: file.name,
          mimeType: file.type,
          folder: folderName,
        });
        fileUrl = r2Result.url;
      } catch {
        // Silent fallback to Cloudinary if R2 is unavailable
        const base64Image = `data:${file.type};base64,${buffer.toString('base64')}`;
        const cloudinaryResponse = await uploadImage(base64Image, `toan-store/${folderName}`);
        fileUrl = cloudinaryResponse.secure_url;
        imageWidth = cloudinaryResponse.width;
        imageHeight = cloudinaryResponse.height;
      }
    } else {
      const base64Image = `data:${file.type};base64,${buffer.toString('base64')}`;
      const cloudinaryResponse = await uploadImage(base64Image, `toan-store/${folderName}`);
      fileUrl = cloudinaryResponse.secure_url;
      imageWidth = cloudinaryResponse.width;
      imageHeight = cloudinaryResponse.height;
    }

    // 2. Save to Media table
    const mediaId = await addMedia({
      fileName: file.name,
      filePath: fileUrl,
      fileSize: file.size,
      mimeType: file.type,
      width: imageWidth,
      height: imageHeight,
      folder: folderName,
      altText: file.name.split('.')[0],
    });

    const result = {
      id: mediaId,
      url: fileUrl,
      fileName: file.name,
    };

    await logAdminAction(
      admin.userId,
      'UPLOAD_MEDIA',
      'media',
      mediaId,
      null,
      { fileName: file.name, folder: folderName, mimeType: file.type, fileSize: file.size },
      req
    );

    return ResponseWrapper.success(result, 'Đã tải lên tệp tin thành công');
  } catch (error: any) {
    console.error('[API_MEDIA_POST] Error:', error);
    return ResponseWrapper.serverError('Lỗi server khi tải lên media', error);
  }
}
