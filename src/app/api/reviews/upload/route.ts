import { NextRequest } from 'next/server';
import path from 'path';
import fs from 'fs/promises';
import { verifyAuth } from '@/lib/auth/auth';
import {
  CloudinaryConfigError,
  isCloudinaryConfigured,
  uploadImage,
} from '@/lib/images/cloudinary';
import { ResponseWrapper } from '@/lib/api/api-response';
import { withRateLimit } from '@/lib/api/with-rate-limit';
import { isValidMediaMagicBytes } from '@/lib/security/sanitize';

const ALLOWED_IMAGE_TYPES = ['.jpg', '.jpeg', '.png', '.webp', '.gif'];
const ALLOWED_VIDEO_TYPES = ['.mp4', '.webm', '.mov'];
const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5MB
const MAX_VIDEO_SIZE = 50 * 1024 * 1024; // 50MB

/**
 * API Tải lên hình ảnh/video cho đánh giá sản phẩm.
 * Hỗ trợ xác thực, kiểm tra định dạng và dung lượng trước khi đẩy lên Cloudinary.
 */
async function reviewUploadHandler(request: NextRequest) {
  try {
    // 1. Authentication Check
    const session = await verifyAuth();
    if (!session) {
      return ResponseWrapper.unauthorized();
    }

    const formData = await request.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return ResponseWrapper.error('No file uploaded', 400);
    }

    const ext = path.extname(file.name).toLowerCase();
    let mediaType = 'image';

    // 2. Strict Type & Size Validation
    const ALLOWED_MIME_TYPES = [
      'image/jpeg',
      'image/png',
      'image/webp',
      'image/gif',
      'video/mp4',
      'video/webm',
      'video/quicktime',
    ];

    if (!ALLOWED_MIME_TYPES.includes(file.type)) {
      return ResponseWrapper.error('File type not allowed', 400);
    }

    if (file.type.startsWith('image/')) {
      if (file.size > MAX_IMAGE_SIZE) {
        return ResponseWrapper.error('Image too large (max 5MB)', 400);
      }
      if (!ALLOWED_IMAGE_TYPES.includes(ext)) {
        return ResponseWrapper.error('Invalid image extension', 400);
      }
      mediaType = 'image';
    } else if (file.type.startsWith('video/')) {
      if (file.size > MAX_VIDEO_SIZE) {
        return ResponseWrapper.error('Video too large (max 50MB)', 400);
      }
      if (!ALLOWED_VIDEO_TYPES.includes(ext)) {
        return ResponseWrapper.error('Invalid video extension', 400);
      }
      mediaType = 'video';
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // [VAL-MED-01 FIX] Kiểm tra Magic Bytes chống giả mạo đuôi file
    if (!isValidMediaMagicBytes(buffer)) {
      return ResponseWrapper.error('Tệp tin không đúng định dạng ảnh hoặc video hợp lệ', 400);
    }

    let finalUrl = '';

    // 3. Upload to Cloudinary if configured, fallback to local disk storage
    if (isCloudinaryConfigured()) {
      try {
        const base64Image = `data:${file.type};base64,${buffer.toString('base64')}`;
        const folder =
          mediaType === 'video' ? 'toan-store/reviews/videos' : 'toan-store/reviews/images';
        const result = await uploadImage(base64Image, folder);
        if (result?.secure_url) {
          finalUrl = result.secure_url;
        }
      } catch (cloudErr) {
        console.error(
          '[Upload] Cloudinary upload failed, falling back to local storage:',
          cloudErr
        );
      }
    }

    if (!finalUrl) {
      const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'reviews');
      await fs.mkdir(uploadDir, { recursive: true });
      const sanitizeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const fileName = `${Date.now()}_${sanitizeName}`;
      const filePath = path.join(uploadDir, fileName);
      await fs.writeFile(filePath, buffer);
      finalUrl = `/api/uploads/reviews/${fileName}`;
    }

    return ResponseWrapper.success({
      url: finalUrl,
      type: mediaType,
      size: file.size,
    });
  } catch (error) {
    console.error('Review upload error:', error);
    return ResponseWrapper.serverError('Upload failed', error);
  }
}

export const POST = withRateLimit(reviewUploadHandler, {
  tag: 'review-upload',
  limit: 20,
  windowMs: 60 * 60 * 1000,
});
