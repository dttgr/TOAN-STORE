import { NextRequest } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { jobApplications } from '@/lib/db/schema';
import { ResponseWrapper } from '@/lib/api/api-response';
import { sql } from 'drizzle-orm';
import path from 'path';
import fs from 'fs/promises';
import { uploadImage, ensureCloudinaryConfigured } from '@/lib/images/cloudinary';

async function ensureTablesExist() {
  try {
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS \`job_applications\` (
        \`id\` INT AUTO_INCREMENT PRIMARY KEY,
        \`job_id\` INT,
        \`full_name\` VARCHAR(255) NOT NULL,
        \`email\` VARCHAR(255) NOT NULL,
        \`phone\` VARCHAR(50),
        \`resume_url\` TEXT,
        \`cover_letter\` TEXT,
        \`status\` ENUM('pending', 'reviewed', 'interviewed', 'accepted', 'rejected') NOT NULL DEFAULT 'pending',
        \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
  } catch (err) {
    console.error('Lỗi khởi tạo bảng ứng tuyển:', err);
  }
}

export async function POST(req: NextRequest) {
  try {
    await ensureTablesExist();

    const formData = await req.formData();
    const jobId = formData.get('jobId')?.toString();
    const fullName = formData.get('fullName')?.toString();
    const email = formData.get('email')?.toString();
    const phone = formData.get('phone')?.toString();
    const coverLetter = formData.get('coverLetter')?.toString();
    const file = formData.get('cvFile') as File | null;

    if (!fullName || !email) {
      return ResponseWrapper.badRequest('Vui lòng điền đầy đủ họ tên và email!');
    }

    let resumeUrl: string | null = null;

    if (file && file.size > 0) {
      const arrayBuffer = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);

      // Thử Upload lên Cloudinary CDN
      const hasCloudinary = await ensureCloudinaryConfigured();
      if (hasCloudinary) {
        try {
          const mimeType = file.type || 'application/octet-stream';
          const base64Data = buffer.toString('base64');
          const fileUri = `data:${mimeType};base64,${base64Data}`;

          const cloudResult = await uploadImage(fileUri, 'toan-store/careers');
          if (cloudResult && cloudResult.secure_url) {
            resumeUrl = cloudResult.secure_url;
          }
        } catch (cloudErr) {
          console.error('Lỗi upload CV lên Cloudinary, đang fallback lưu đĩa:', cloudErr);
        }
      }

      // Fallback lưu vào ổ đĩa local nếu chưa có Cloudinary hoặc Cloudinary lỗi
      if (!resumeUrl) {
        const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'careers');
        await fs.mkdir(uploadDir, { recursive: true });

        const sanitizeFileName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
        const fileName = `${Date.now()}_${sanitizeFileName}`;
        const filePath = path.join(uploadDir, fileName);

        await fs.writeFile(filePath, buffer);
        resumeUrl = `/api/uploads/careers/${fileName}`;
      }
    }

    const [inserted] = await db.insert(jobApplications).values({
      jobId: jobId ? Number(jobId) : null,
      fullName,
      email,
      phone: phone || null,
      coverLetter: coverLetter || null,
      resumeUrl: resumeUrl || null,
      status: 'pending',
    });

    return ResponseWrapper.success({ id: inserted.insertId }, 'Gửi hồ sơ ứng tuyển thành công!');
  } catch (error: any) {
    console.error('Lỗi nộp hồ sơ ứng tuyển:', error);
    return ResponseWrapper.serverError(error?.message || 'Không thể nộp hồ sơ ứng tuyển', error);
  }
}
