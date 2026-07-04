import { v2 as cloudinary } from 'cloudinary';

/**
 * Cấu hình Cloudinary (Cloud Object Storage for APIs).
 * Vì Next.js / Node.js lưu file lên ổ cứng (File System) sẽ bị dọn dẹp mất hết dữ liệu nếu Server khởi động lại (VD: trên Vercel / Heroku).
 * Việc sử dụng Cloudinary giúp ảnh được up lên hạ tầng CDN độc lập, load nhanh vô tận trên toàn cầu và bảo toàn dữ liệu.
 */
export class CloudinaryConfigError extends Error {
  constructor() {
    super('Cloudinary is not configured');
    this.name = 'CloudinaryConfigError';
  }
}

import { getSystemSetting } from '@/lib/config-helper';

let isConfiguredInDbOrEnv = Boolean(
  process.env.CLOUDINARY_CLOUD_NAME &&
  process.env.CLOUDINARY_API_KEY &&
  process.env.CLOUDINARY_API_SECRET
);
let lastCloudName = process.env.CLOUDINARY_CLOUD_NAME || '';
let lastApiKey = process.env.CLOUDINARY_API_KEY || '';
let lastApiSecret = process.env.CLOUDINARY_API_SECRET || '';

export function isCloudinaryConfigured(): boolean {
  return isConfiguredInDbOrEnv;
}

export async function ensureCloudinaryConfigured(): Promise<boolean> {
  try {
    const cloudName = await getSystemSetting('CLOUDINARY_CLOUD_NAME');
    const apiKey = await getSystemSetting('CLOUDINARY_API_KEY');
    const apiSecret = await getSystemSetting('CLOUDINARY_API_SECRET');

    if (!cloudName || !apiKey || !apiSecret) {
      isConfiguredInDbOrEnv = false;
      return false;
    }

    if (cloudName !== lastCloudName || apiKey !== lastApiKey || apiSecret !== lastApiSecret) {
      cloudinary.config({
        cloud_name: cloudName,
        api_key: apiKey,
        api_secret: apiSecret,
        secure: true,
      });
      lastCloudName = cloudName;
      lastApiKey = apiKey;
      lastApiSecret = apiSecret;
      isConfiguredInDbOrEnv = true;
      console.log(
        `[SERVICE_INITIALIZATION] Cloudinary dynamically configured for cloud: ${cloudName}`
      );
    }

    return true;
  } catch (error) {
    console.error('Failed to configure Cloudinary dynamically:', error);
    return isConfiguredInDbOrEnv;
  }
}

// Initial configuration
if (isConfiguredInDbOrEnv) {
  cloudinary.config({
    cloud_name: lastCloudName,
    api_key: lastApiKey,
    api_secret: lastApiSecret,
    secure: true,
  });
}

/**
 * Hàm push file tĩnh (Base64 hoặc link tạm) lên tài khoản Cloudinary.
 * Trả về 1 object chứa chuỗi `secure_url` (Link CDN) để paste vào CSDL MySQL.
 */
export async function uploadImage(fileUri: string, folder: string = 'toan-store') {
  const configured = await ensureCloudinaryConfigured();
  if (!configured) {
    throw new CloudinaryConfigError();
  }

  try {
    const result = await cloudinary.uploader.upload(fileUri, {
      folder: folder,
      use_filename: true,
      unique_filename: true,
      overwrite: false,
      resource_type: 'auto',
      quality: 'auto',
      fetch_format: 'auto',
      flags: 'inline',
    });
    // Ensure URL has fl_inline so opening directly in a browser tab renders inline instead of triggering download
    if (result && result.secure_url && result.secure_url.includes('/upload/')) {
      result.secure_url = result.secure_url.replace('/upload/', '/upload/fl_inline/');
    }
    return result;
  } catch (error) {
    console.error('Cloudinary Upload Error:', error);
    throw error;
  }
}

export function getOptimizedUrl(publicId: string, options: Record<string, unknown> = {}) {
  if (!isCloudinaryConfigured()) {
    return publicId;
  }

  return cloudinary.url(publicId, {
    quality: 'auto',
    fetch_format: 'auto',
    crop: 'fill',
    ...options,
  });
}

export default cloudinary;
