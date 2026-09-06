import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { jobPositions, jobApplications } from '@/lib/db/schema';
import { ResponseWrapper } from '@/lib/api/api-response';
import { requirePermission } from '@/lib/auth/auth';
import { logAdminAction } from '@/lib/db/repositories/audit';
import { eq, desc, count, sql, inArray } from 'drizzle-orm';

export const dynamic = 'force-dynamic';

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

    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS \`job_applications\` (
        \`id\` INT AUTO_INCREMENT PRIMARY KEY,
        \`job_id\` INT NOT NULL,
        \`full_name\` VARCHAR(255) NOT NULL,
        \`email\` VARCHAR(255) NOT NULL,
        \`phone\` VARCHAR(50) NOT NULL,
        \`resume_url\` TEXT,
        \`cover_letter\` TEXT,
        \`status\` ENUM('pending', 'reviewed', 'interviewed', 'accepted', 'rejected') NOT NULL DEFAULT 'pending',
        \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
  } catch (err) {
    console.error('Lỗi khởi tạo bảng tuyển dụng:', err);
  }
}

export async function GET(req: NextRequest) {
  try {
    const admin = await requirePermission(['read:settings', 'manage:careers', 'read:careers']);
    if (!admin) {
      return ResponseWrapper.forbidden('Bạn không có quyền truy cập');
    }

    await ensureTablesExist();

    const jobs = await db.select().from(jobPositions).orderBy(desc(jobPositions.createdAt));
    const jobIds = jobs.map((j) => Number(j.id));

    let appCounts: { jobId: number | null; applicantsCount: number }[] = [];
    if (jobIds.length > 0) {
      appCounts = await db
        .select({
          jobId: jobApplications.jobId,
          applicantsCount: count(jobApplications.id),
        })
        .from(jobApplications)
        .where(inArray(jobApplications.jobId, jobIds))
        .groupBy(jobApplications.jobId);
    }

    const countMap = new Map<number, number>();
    appCounts.forEach((item) => {
      if (item.jobId) countMap.set(Number(item.jobId), Number(item.applicantsCount));
    });

    const formattedJobs = jobs.map((job) => ({
      id: Number(job.id),
      title: job.title,
      department: job.department,
      location: job.location,
      type: job.type,
      status: job.status,
      description: job.description || '',
      requirements: job.requirements || '',
      applicantsCount: countMap.get(Number(job.id)) || 0,
      createdAt: job.createdAt ? new Date(job.createdAt).toISOString().split('T')[0] : '',
    }));

    const activeCount = jobs.filter((j) => j.status === 'active').length;
    // Chỉ tính tổng số hồ sơ của những vị trí còn tồn tại trong DB
    const totalApplicants = Array.from(countMap.values()).reduce((a, b) => a + b, 0);
    const uniqueDepartments = new Set(jobs.map((j) => j.department)).size;

    return ResponseWrapper.success({
      jobs: formattedJobs,
      stats: {
        activeCount,
        totalApplicants,
        departmentsCount: uniqueDepartments || (jobs.length > 0 ? uniqueDepartments : 0),
      },
    });
  } catch (error: any) {
    console.error('Lỗi khi lấy danh sách tuyển dụng:', error);
    return ResponseWrapper.serverError(error?.message || 'Lỗi server nội bộ', error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = await requirePermission(['write:settings', 'manage:careers', 'write:careers']);
    if (!admin) {
      return ResponseWrapper.forbidden('Bạn không có quyền thực hiện thao tác này');
    }

    await ensureTablesExist();

    const body = await req.json();
    const { title, department, location, type, description, requirements } = body;

    if (!title || !department || !location) {
      return ResponseWrapper.badRequest('Vui lòng điền đầy đủ thông tin bắt buộc');
    }

    const [inserted] = await db.insert(jobPositions).values({
      title,
      department,
      location,
      type: type || 'Full-time',
      status: 'active',
      description: description || null,
      requirements: requirements || null,
    });

    await logAdminAction(
      admin.userId,
      'CREATE_JOB_POSITION',
      'job_positions',
      String(inserted.insertId),
      null,
      { title, department, location, type },
      req
    ).catch(console.error);

    return ResponseWrapper.success({ id: inserted.insertId }, 'Tạo vị trí tuyển dụng thành công');
  } catch (error: any) {
    console.error('Lỗi khi tạo vị trí tuyển dụng:', error);
    return ResponseWrapper.serverError(error?.message || 'Không thể đăng tuyển dụng', error);
  }
}

export async function PUT(req: NextRequest) {
  try {
    const admin = await requirePermission(['write:settings', 'manage:careers', 'write:careers']);
    if (!admin) {
      return ResponseWrapper.forbidden('Bạn không có quyền thực hiện thao tác này');
    }

    await ensureTablesExist();

    const body = await req.json();
    const { id, title, department, location, type, description, requirements } = body;

    if (!id || !title || !department || !location) {
      return ResponseWrapper.badRequest('Thiếu thông tin bắt buộc');
    }

    await db
      .update(jobPositions)
      .set({
        title,
        department,
        location,
        type,
        description: description || null,
        requirements: requirements || null,
      })
      .where(eq(jobPositions.id, Number(id)));

    await logAdminAction(
      admin.userId,
      'UPDATE_JOB_POSITION',
      'job_positions',
      String(id),
      null,
      { title, department, location, type },
      req
    ).catch(console.error);

    return ResponseWrapper.success(null, 'Cập nhật vị trí tuyển dụng thành công');
  } catch (error: any) {
    console.error('Lỗi khi sửa vị trí tuyển dụng:', error);
    return ResponseWrapper.serverError(error?.message || 'Lỗi server nội bộ', error);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const admin = await requirePermission(['write:settings', 'manage:careers', 'write:careers']);
    if (!admin) {
      return ResponseWrapper.forbidden('Bạn không có quyền thực hiện thao tác này');
    }

    await ensureTablesExist();

    const body = await req.json();
    const { id, status } = body;

    if (!id || !status) {
      return ResponseWrapper.badRequest('Thiếu thông tin cập nhật');
    }

    await db
      .update(jobPositions)
      .set({ status })
      .where(eq(jobPositions.id, Number(id)));

    await logAdminAction(
      admin.userId,
      'TOGGLE_JOB_STATUS',
      'job_positions',
      String(id),
      null,
      { status },
      req
    ).catch(console.error);

    return ResponseWrapper.success(null, 'Cập nhật trạng thái thành công');
  } catch (error: any) {
    console.error('Lỗi khi cập nhật tuyển dụng:', error);
    return ResponseWrapper.serverError(error?.message || 'Lỗi server nội bộ', error);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const admin = await requirePermission(['write:settings', 'manage:careers', 'write:careers']);
    if (!admin) {
      return ResponseWrapper.forbidden('Bạn không có quyền thực hiện thao tác này');
    }

    await ensureTablesExist();

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) {
      return ResponseWrapper.badRequest('Thiếu ID vị trí cần xóa');
    }

    const targetJobId = Number(id);

    // Xóa vị trí công việc
    await db.delete(jobPositions).where(eq(jobPositions.id, targetJobId));

    // Đồng thời dọn dẹp sạch các hồ sơ ứng tuyển thuộc vị trí này
    await db
      .delete(jobApplications)
      .where(eq(jobApplications.jobId, targetJobId))
      .catch(console.error);

    await logAdminAction(
      admin.userId,
      'DELETE_JOB_POSITION',
      'job_positions',
      String(id),
      null,
      { deletedId: id },
      req
    ).catch(console.error);

    return ResponseWrapper.success(
      null,
      'Đã xóa vị trí tuyển dụng và toàn bộ hồ sơ ứng tuyển liên quan'
    );
  } catch (error: any) {
    console.error('Lỗi khi xóa tuyển dụng:', error);
    return ResponseWrapper.serverError(error?.message || 'Lỗi server nội bộ', error);
  }
}
