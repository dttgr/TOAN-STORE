import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { users as usersTable } from '@/lib/db/schema';
import { eq, isNull, desc } from 'drizzle-orm';
import { requirePermission } from '@/lib/auth/auth';
import { ResponseWrapper } from '@/lib/api/api-response';

/**
 * API Xuất danh sách người dùng (Khách hàng) ra file CSV.
 */
export async function GET(request: NextRequest) {
  try {
    const admin = await requirePermission('read:users');
    if (!admin) {
      return ResponseWrapper.forbidden('Bạn không có quyền xuất dữ liệu người dùng');
    }

    const users = await db
      .select({
        id: usersTable.id,
        email: usersTable.email,
        emailEncrypted: usersTable.emailEncrypted,
        isEncrypted: usersTable.isEncrypted,
        firstName: usersTable.firstName,
        lastName: usersTable.lastName,
        phone: usersTable.phone,
        phoneEncrypted: usersTable.phoneEncrypted,
        isActive: usersTable.isActive,
        createdAt: usersTable.createdAt,
      })
      .from(usersTable)
      .where(isNull(usersTable.deletedAt))
      .orderBy(desc(usersTable.createdAt));

    const headers = [
      'User ID',
      'First Name',
      'Last Name',
      'Email',
      'Phone',
      'Status',
      'Created At',
    ];
    // [SECURITY FIX] CSV Injection Prevention
    // Ngăn chặn các chuỗi bắt đầu bằng '=', '+', '-', '@' để tránh thực thi mã độc trong Excel
    const sanitizeCSV = (value: string | null | undefined) => {
      if (!value) return '""';
      const str = String(value);
      if (/^[=+\-@\t\r]/.test(str)) {
        return `"\t${str.replace(/"/g, '""')}"`;
      }
      return `"${str.replace(/"/g, '""')}"`;
    };

    const { decrypt } = await import('@/lib/security/encryption');

    const csvRows = [
      headers.join(','),
      ...users.map((user) => {
        const resolvedEmail =
          user.isEncrypted && user.emailEncrypted ? decrypt(user.emailEncrypted) : user.email;
        const resolvedPhone =
          user.isEncrypted && user.phoneEncrypted
            ? decrypt(user.phoneEncrypted)
            : user.phone !== '***'
              ? user.phone
              : '';

        return [
          user.id,
          sanitizeCSV(user.firstName),
          sanitizeCSV(user.lastName),
          sanitizeCSV(resolvedEmail),
          sanitizeCSV(resolvedPhone),
          user.isActive ? '"Active"' : '"Inactive"',
          `"${user.createdAt ? new Date(user.createdAt).toLocaleString() : ''}"`,
        ].join(',');
      }),
    ];

    const csvContent = '\ufeff' + csvRows.join('\n');

    return new NextResponse(csvContent, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="customers_export.csv"',
      },
    });
  } catch (error) {
    console.error('User Export Error:', error);
    return ResponseWrapper.serverError('Internal Server Error', error);
  }
}
