import { NextRequest } from 'next/server';
import path from 'path';
import { verifyAuth } from '@/lib/auth/auth';
import {
  CloudinaryConfigError,
  isCloudinaryConfigured,
  uploadImage,
} from '@/lib/images/cloudinary';
import { ResponseWrapper } from '@/lib/api/api-response';
import { withRateLimit } from '@/lib/api/with-rate-limit';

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

    if (!isCloudinaryConfigured()) {
      return ResponseWrapper.error(
        'Upload service is not configured. Please configure Cloudinary credentials.',
        503
      );
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const base64Image = `data:${file.type};base64,${buffer.toString('base64')}`;

    // 3. Upload to Cloudinary
    const folder =
      mediaType === 'video' ? 'toan-store/reviews/videos' : 'toan-store/reviews/images';
    const result = await uploadImage(base64Image, folder);

    return ResponseWrapper.success({
      url: result.secure_url,
      type: mediaType,
      size: file.size,
    });
  } catch (error) {
    console.error('Review upload error:', error);
    if (error instanceof CloudinaryConfigError) {
      return ResponseWrapper.error(
        'Upload service is not configured. Please configure Cloudinary credentials.',
        503
      );
    }
    return ResponseWrapper.serverError('Upload failed', error);
  }
}

export const POST = withRateLimit(reviewUploadHandler, {
  tag: 'review-upload',
  limit: 20,
  windowMs: 60 * 60 * 1000,
});
