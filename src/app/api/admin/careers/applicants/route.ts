import { NextRequest } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { jobApplications } from '@/lib/db/schema';
import { ResponseWrapper } from '@/lib/api/api-response';
import { checkAdminAuth, requirePermission } from '@/lib/auth/auth';
import { eq, desc } from 'drizzle-orm';
import { logAdminAction } from '@/lib/db/repositories/audit';

export async function GET(req: NextRequest) {
  try {
    const admin = await requirePermission(['read:users', 'read:careers', 'manage:careers']);
    if (!admin) {
      return ResponseWrapper.forbidden('Bạn không có quyền truy cập hồ sơ ứng viên');
    }

    const { searchParams } = new URL(req.url);
    const jobId = searchParams.get('jobId');

    let query = db.select().from(jobApplications).orderBy(desc(jobApplications.createdAt));

    let apps;
    if (jobId) {
      apps = await db
        .select()
        .from(jobApplications)
        .where(eq(jobApplications.jobId, Number(jobId)))
        .orderBy(desc(jobApplications.createdAt));
    } else {
      apps = await query;
    }

    const formatted = apps.map((app) => ({
      id: Number(app.id),
      jobId: app.jobId ? Number(app.jobId) : null,
      fullName: app.fullName,
      email: app.email,
      phone: app.phone || '',
      resumeUrl: app.resumeUrl || '',
      coverLetter: app.coverLetter || '',
      status: app.status,
      createdAt: app.createdAt ? new Date(app.createdAt).toISOString().split('T')[0] : '',
    }));

    return ResponseWrapper.success(formatted);
  } catch (error: any) {
    console.error('Lỗi lấy danh sách ứng viên:', error);
    return ResponseWrapper.serverError(error?.message || 'Lỗi server nội bộ', error);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const admin = await checkAdminAuth();
    if (!admin) {
      return ResponseWrapper.unauthorized('Bạn không có quyền truy cập');
    }

    const body = await req.json();
    const { id, status } = body;

    if (!id || !status) {
      return ResponseWrapper.badRequest('Thiếu thông tin cập nhật');
    }

    await db
      .update(jobApplications)
      .set({ status })
      .where(eq(jobApplications.id, Number(id)));

    await logAdminAction(
      admin.userId,
      'UPDATE_JOB_APPLICATION_STATUS',
      'job_applications',
      String(id),
      null,
      { status },
      req
    );

    return ResponseWrapper.success(null, 'Cập nhật trạng thái ứng viên thành công');
  } catch (error: any) {
    console.error('Lỗi cập nhật trạng thái ứng viên:', error);
    return ResponseWrapper.serverError(error?.message || 'Lỗi server nội bộ', error);
  }
}
