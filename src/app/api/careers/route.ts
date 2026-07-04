import { NextRequest } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { jobPositions } from '@/lib/db/schema';
import { ResponseWrapper } from '@/lib/api/api-response';
import { eq, desc, sql } from 'drizzle-orm';

async function ensureTablesExist() {
  try {
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS \`job_positions\` (
        \`id\` INT AUTO_INCREMENT PRIMARY KEY,
        \`title\` VARCHAR(255) NOT NULL,
        \`department\` VARCHAR(100) NOT NULL,
        \`location\` VARCHAR(255) NOT NULL,
        \`type\` ENUM('Full-time', 'Part-time', 'Remote', 'Hybrid') NOT NULL DEFAULT 'Full-time',
        \`status\` ENUM('active', 'closed') NOT NULL DEFAULT 'active',
        \`description\` TEXT,
        \`requirements\` TEXT,
        \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        \`updated_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
  } catch (err) {
    console.error('Lỗi khởi tạo bảng tuyển dụng công khai:', err);
  }
}

export async function GET(req: NextRequest) {
  try {
    await ensureTablesExist();

    const jobs = await db
      .select()
      .from(jobPositions)
      .where(eq(jobPositions.status, 'active'))
      .orderBy(desc(jobPositions.createdAt));

    const formatted = jobs.map((job) => ({
      id: Number(job.id),
      title: job.title,
      department: job.department,
      location: job.location,
      type: job.type,
      description: job.description,
      requirements: job.requirements,
    }));

    return ResponseWrapper.success(formatted);
  } catch (error) {
    console.error('Lỗi lấy vị trí tuyển dụng công khai:', error);
    return ResponseWrapper.serverError('Lỗi server nội bộ', error);
  }
}
