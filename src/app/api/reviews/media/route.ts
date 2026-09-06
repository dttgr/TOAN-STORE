import { NextRequest } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { productReviews, reviewMedia } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import path from 'path';
import fs from 'fs/promises';
import { ResponseWrapper } from '@/lib/api/api-response';
import { verifyAuth, requirePermission } from '@/lib/auth/auth';
import { withRateLimit } from '@/lib/api/with-rate-limit';
import {
  CloudinaryConfigError,
  isCloudinaryConfigured,
  uploadImage,
} from '@/lib/images/cloudinary';

const MAX_FILES_PER_REQUEST = 5;

/**
 * API Tải lên tệp tin (Hình ảnh/Video) cho đánh giá sản phẩm.
 * Chức năng:
 * 1. Kiểm tra mã đánh giá bài viết (reviewId).
 * 2. Validate định dạng tệp và dung lượng (Ảnh 5MB, Video 50MB).
 * 3. Lưu trữ tệp tin trên Cloudinary/CDN.
 * 4. Lưu thông tin tệp tin vào cơ sở dữ liệu.
 */
async function uploadReviewMediaHandler(request: NextRequest) {
  try {
    const formData = await request.formData();
    const reviewId = formData.get('reviewId') as string;
    const files = formData.getAll('media') as File[];

    const reviewIdNumber = Number(reviewId);
    if (!Number.isInteger(reviewIdNumber) || reviewIdNumber <= 0) {
      return ResponseWrapper.error('Missing reviewId', 400);
    }

    if (!files || files.length === 0) {
      return ResponseWrapper.error('No files provided', 400);
    }

    if (files.length > MAX_FILES_PER_REQUEST) {
      return ResponseWrapper.error(
        `Chỉ được tải tối đa ${MAX_FILES_PER_REQUEST} file mỗi lần`,
        400
      );
    }

    const auth = await verifyAuth();
    let isAdmin = false;

    if (!auth) {
      const admin = await requirePermission('write:reviews');
      if (!admin) {
        return ResponseWrapper.forbidden('Unauthorized to upload media for reviews');
      }
      isAdmin = true;
    }

    // Verify review exists and ownership
    const [review] = await db
      .select({ id: productReviews.id, userId: productReviews.userId })
      .from(productReviews)
      .where(eq(productReviews.id, reviewIdNumber))
      .limit(1);

    if (!review) {
      return ResponseWrapper.notFound('Review not found');
    }

    if (!isAdmin && (!auth || review.userId !== auth.userId)) {
      return ResponseWrapper.forbidden('Bạn không có quyền tải lên media cho đánh giá này');
    }

    if (!isCloudinaryConfigured()) {
      return ResponseWrapper.error(
        'Upload service is not configured. Please configure Cloudinary credentials.',
        503
      );
    }

    const uploadedMedia: Array<{ url: string; type: 'image' | 'video'; size: number }> = [];

    for (const file of files) {
      // Validate file
      const validationResult = validateFile(file);
      if (!validationResult.valid) {
        return ResponseWrapper.error(validationResult.error!, 400);
      }

      const bytes = await file.arrayBuffer();
      const buffer = Buffer.from(bytes);
      const mediaType = validationResult.mediaType;
      let mediaUrl = '';

      if (isCloudinaryConfigured()) {
        try {
          const fileUri = `data:${file.type};base64,${buffer.toString('base64')}`;
          const folder =
            mediaType === 'video' ? 'toan-store/reviews/videos' : 'toan-store/reviews/images';
          const cloudinaryResult = await uploadImage(fileUri, folder);
          if (cloudinaryResult?.secure_url) {
            mediaUrl = cloudinaryResult.secure_url;
          }
        } catch (cloudErr) {
          console.error(
            '[MediaUpload] Cloudinary upload failed, falling back to local storage:',
            cloudErr
          );
        }
      }

      if (!mediaUrl) {
        const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'reviews');
        await fs.mkdir(uploadDir, { recursive: true });
        const sanitizeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
        const fileName = `${Date.now()}_${sanitizeName}`;
        const filePath = path.join(uploadDir, fileName);
        await fs.writeFile(filePath, buffer);
        mediaUrl = `/api/uploads/reviews/${fileName}`;
      }

      // Insert into database
      await db.insert(reviewMedia).values({
        reviewId: reviewIdNumber,
        mediaType,
        mediaUrl: mediaUrl,
        fileSize: file.size,
        mimeType: file.type,
        position: uploadedMedia.length,
      });

      uploadedMedia.push({
        url: mediaUrl,
        type: mediaType,
        size: file.size,
      });
    }

    return ResponseWrapper.success(uploadedMedia, 'Media uploaded successfully');
  } catch (error) {
    console.error('Error uploading media:', error);
    if (error instanceof CloudinaryConfigError) {
      return ResponseWrapper.error(
        'Upload service is not configured. Please configure Cloudinary credentials.',
        503
      );
    }
    return ResponseWrapper.serverError('Internal server error', error);
  }
}

// Helper function to validate file
function validateFile(
  file: File
):
  | { valid: true; extension: string; mediaType: 'image' | 'video' }
  | { valid: false; error: string } {
  const allowedImageTypes: Record<string, string> = {
    'image/jpeg': '.jpg',
    'image/jpg': '.jpg',
    'image/png': '.png',
    'image/webp': '.webp',
  };
  const allowedVideoTypes: Record<string, string> = {
    'video/mp4': '.mp4',
    'video/webm': '.webm',
    'video/quicktime': '.mov',
  };
  const maxImageSize = 5 * 1024 * 1024; // 5MB
  const maxVideoSize = 50 * 1024 * 1024; // 50MB

  const imageExtension = allowedImageTypes[file.type];
  const videoExtension = allowedVideoTypes[file.type];
  const isImage = Boolean(imageExtension);
  const isVideo = Boolean(videoExtension);

  if (!isImage && !isVideo) {
    return {
      valid: false,
      error: 'Invalid file type. Allowed: JPG, PNG, WEBP, MP4, WEBM',
    };
  }

  // Explicitly block SVG just in case (as it can contain XML/Script)
  if (file.name.toLowerCase().endsWith('.svg') || file.type.includes('svg')) {
    return {
      valid: false,
      error: 'SVG files are not allowed for security reasons',
    };
  }

  if (isImage && file.size > maxImageSize) {
    return {
      valid: false,
      error: 'Image size must be less than 5MB',
    };
  }

  if (isVideo && file.size > maxVideoSize) {
    return {
      valid: false,
      error: 'Video size must be less than 50MB',
    };
  }

  const originalExtension = path.extname(file.name).toLowerCase();
  const expectedExtension = isImage ? imageExtension : videoExtension;
  const mediaType = isImage ? 'image' : 'video';

  if (originalExtension && originalExtension !== expectedExtension) {
    return {
      valid: false,
      error: 'File extension does not match file type',
    };
  }

  return { valid: true, extension: expectedExtension, mediaType };
}

export const POST = withRateLimit(uploadReviewMediaHandler, {
  tag: 'review-media-upload',
  limit: 20,
  windowMs: 60 * 60 * 1000,
});
