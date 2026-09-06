import { NextRequest } from 'next/server';
import { checkAdminAuth, verifyAuth } from '@/lib/auth/auth';
import {
  CloudinaryConfigError,
  isCloudinaryConfigured,
  uploadImage,
} from '@/lib/images/cloudinary';
import { ResponseWrapper } from '@/lib/api/api-response';
import { withRateLimit } from '@/lib/api/with-rate-limit';
import { getSupportChat } from '@/lib/db/supportChat';
import { isValidMediaMagicBytes } from '@/lib/security/sanitize';

const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB

/**
 * API Tải lên tệp tin (Hình ảnh/Video) lên Cloudinary.
 * Quy trình:
 * 1. Kiểm tra xác thực.
 * 2. Validate định dạng tệp (Chỉ cho phép ảnh và video) và dung lượng tối đa (50MB).
 * 3. Chuyển đổi sang Base64 và tải lên thư mục tương ứng trên Cloudinary.
 */
async function uploadHandler(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;
    const chatIdValue = formData.get('chatId')?.toString();

    // 1. Authorization Check: admin uploads are allowed; customer uploads must belong to
    // a support chat session or be a user uploading their profile avatar (images only, <= 5MB).
    // This prevents normal user accounts from using this endpoint as an unrestricted media bucket.
    const session = await verifyAuth();
    const admin = await checkAdminAuth();
    let isAuthorized = !!admin;

    if (!isAuthorized) {
      if (chatIdValue) {
        const chatId = Number(chatIdValue);
        const token = request.headers.get('x-chat-token');
        if (Number.isInteger(chatId)) {
          const chat = await getSupportChat(chatId);
          if (chat?.user_id) {
            isAuthorized = !!session?.userId && Number(chat.user_id) === Number(session.userId);
          } else {
            isAuthorized = !!token && !!chat && token === chat.access_token;
          }
        }
      } else if (session?.userId && file) {
        // Allow authenticated users to upload their own avatar images (max 5MB)
        if (file.type.startsWith('image/') && file.size <= 5 * 1024 * 1024) {
          isAuthorized = true;
        }
      }
    }

    if (!isAuthorized) {
      return ResponseWrapper.unauthorized();
    }

    if (!file) {
      return ResponseWrapper.error('No file uploaded', 400);
    }

    // 2. Strict Type & Size Validation
    // [H-07 FIX] Chi cho phep anh va video - khong cho phep document/office files
    const ALLOWED_MIME_TYPES = [
      'image/jpeg',
      'image/png',
      'image/webp',
      'image/gif',
      'image/avif',
      'video/mp4',
      'video/webm',
      'video/quicktime',
    ];

    if (!ALLOWED_MIME_TYPES.includes(file.type)) {
      return ResponseWrapper.error('File type not allowed', 400);
    }

    if (file.size > MAX_FILE_SIZE) {
      return ResponseWrapper.error('File too large (max 50MB)', 400);
    }

    if (!isCloudinaryConfigured()) {
      return ResponseWrapper.error(
        'Upload service is not configured. Please configure Cloudinary credentials.',
        503
      );
    }

    // 3. Convert to Base64 for Cloudinary (Server-side)
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // [VAL-MED-01 FIX] Kiểm tra Magic Bytes chống giả mạo đuôi file
    if (!isValidMediaMagicBytes(buffer)) {
      return ResponseWrapper.error('Tệp tin không đúng định dạng ảnh hoặc video hợp lệ', 400);
    }

    const base64Image = `data:${file.type};base64,${buffer.toString('base64')}`;

    // 4. Upload to Cloudinary with metadata
    const resourceType = file.type.startsWith('video/') ? 'video' : 'image';
    let folder = 'toan-store/general';
    if (admin) {
      folder = resourceType === 'video' ? 'toan-store/videos' : 'toan-store/products';
    } else if (chatIdValue) {
      folder = resourceType === 'video' ? 'toan-store/support/videos' : 'toan-store/support/images';
    } else if (session?.userId) {
      folder = 'toan-store/avatars';
    }

    const result = await uploadImage(base64Image, folder);

    return ResponseWrapper.success({
      imageUrl: result.secure_url,
      publicId: result.public_id,
      resourceType: result.resource_type,
      format: result.format,
      width: result.width,
      height: result.height,
    });
  } catch (error) {
    console.error('Upload error:', error);
    if (error instanceof CloudinaryConfigError) {
      return ResponseWrapper.error(
        'Upload service is not configured. Please configure Cloudinary credentials.',
        503
      );
    }
    return ResponseWrapper.serverError('Upload failed', error);
  }
}

export const POST = withRateLimit(uploadHandler, {
  tag: 'upload',
  limit: 30,
  windowMs: 60 * 60 * 1000,
});
