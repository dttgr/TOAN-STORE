import crypto from 'crypto';

interface UploadR2Options {
  fileBuffer: Buffer;
  fileName: string;
  mimeType: string;
  folder?: string;
  bucket?: string;
}

interface UploadR2Response {
  url: string;
  key: string;
  bucket: string;
}

/**
 * AWS Signature Version 4 (SigV4) Helper cho Cloudflare R2 Storage (S3-Compatible API)
 * Hoạt động trực tiếp bằng Node.js Native Crypto (không cần cài thêm package bên thứ ba).
 */
function getSignatureKey(key: string, dateStamp: string, regionName: string, serviceName: string) {
  const kDate = crypto
    .createHmac('sha256', 'AWS4' + key)
    .update(dateStamp)
    .digest();
  const kRegion = crypto.createHmac('sha256', kDate).update(regionName).digest();
  const kService = crypto.createHmac('sha256', kRegion).update(serviceName).digest();
  const kSigning = crypto.createHmac('sha256', kService).update('aws4_request').digest();
  return kSigning;
}

export async function uploadToR2(options: UploadR2Options): Promise<UploadR2Response> {
  const accountId = process.env.CLOUDFLARE_R2_ACCOUNT_ID;
  const accessKeyId = process.env.CLOUDFLARE_R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.CLOUDFLARE_R2_SECRET_ACCESS_KEY;
  const endpoint =
    process.env.CLOUDFLARE_R2_ENDPOINT || `https://${accountId}.r2.cloudflarestorage.com`;
  const bucket = options.bucket || process.env.CLOUDFLARE_R2_BUCKET || 'toan-store';
  const publicDomain =
    process.env.CLOUDFLARE_R2_PUBLIC_DOMAIN || `https://${bucket}.${accountId}.r2.dev`;

  if (!accountId || !accessKeyId || !secretAccessKey) {
    throw new Error('Cloudflare R2 credentials (CLOUDFLARE_R2_ACCESS_KEY_ID, SECRET) are missing');
  }

  const folder = options.folder ? options.folder.replace(/^\/+|\/+$/g, '') : 'uploads';
  const sanitizedFileName = options.fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
  const fileKey = `${folder}/${Date.now()}_${sanitizedFileName}`;

  const host = `${accountId}.r2.cloudflarestorage.com`;
  const region = 'auto';
  const service = 's3';

  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, ''); // YYYYMMDDTHHMMSSZ
  const dateStamp = amzDate.substring(0, 8); // YYYYMMDD

  const payloadHash = crypto.createHash('sha256').update(options.fileBuffer).digest('hex');

  const canonicalUri = `/${bucket}/${fileKey}`;
  const canonicalHeaders = `host:${host}\nx-amz-content-sha256:${payloadHash}\nx-amz-date:${amzDate}\n`;
  const signedHeaders = 'host;x-amz-content-sha256;x-amz-date';

  const canonicalRequest = [
    'PUT',
    canonicalUri,
    '', // query string
    canonicalHeaders,
    signedHeaders,
    payloadHash,
  ].join('\n');

  const credentialScope = `${dateStamp}/${region}/${service}/aws4_request`;
  const stringToSign = [
    'AWS4-HMAC-SHA256',
    amzDate,
    credentialScope,
    crypto.createHash('sha256').update(canonicalRequest).digest('hex'),
  ].join('\n');

  const signingKey = getSignatureKey(secretAccessKey, dateStamp, region, service);
  const signature = crypto.createHmac('sha256', signingKey).update(stringToSign).digest('hex');

  const authorizationHeader = `AWS4-HMAC-SHA256 Credential=${accessKeyId}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;

  const requestUrl = `${endpoint}/${bucket}/${fileKey}`;

  const response = await fetch(requestUrl, {
    method: 'PUT',
    headers: {
      Host: host,
      'Content-Type': options.mimeType || 'application/octet-stream',
      'x-amz-date': amzDate,
      'x-amz-content-sha256': payloadHash,
      Authorization: authorizationHeader,
    },
    body: new Uint8Array(options.fileBuffer),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Cloudflare R2 Upload Failed (${response.status}): ${errorText}`);
  }

  // Nếu public domain được cấu hình thì dùng public domain, ngược lại trả về R2 endpoint URL
  const publicUrl = publicDomain.endsWith('/')
    ? `${publicDomain}${fileKey}`
    : `${publicDomain}/${fileKey}`;

  return {
    url: publicUrl,
    key: fileKey,
    bucket,
  };
}
