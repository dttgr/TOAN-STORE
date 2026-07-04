import { NextResponse } from 'next/server';
import { executeQuery } from '@/lib/db/mysql';
import { requirePermission } from '@/lib/auth/auth';
import { logAdminAction } from '@/lib/db/repositories/audit';

export async function POST(req: Request) {
  try {
    const admin = await requirePermission('delete:inventory');
    if (!admin) {
      return NextResponse.json({ success: false, message: 'Forbidden' }, { status: 403 });
    }

    const { ids, action, value } = await req.json();

    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return NextResponse.json({ success: false, message: 'No IDs provided' }, { status: 400 });
    }

    if (action === 'delete') {
      // Soft delete inventory items (or just remove them if preferred, but soft delete is safer)
      // Check if deleted_at column exists, if not, maybe just hard delete for now or update quantity to -1
      // For this project, usually we use soft delete for critical entities.

      await executeQuery('UPDATE inventory SET deleted_at = NOW() WHERE id IN (?)', [ids]);

      await logAdminAction(admin.userId, 'INVENTORY_BULK_DELETE', 'inventory', ids.join(','), {
        ids,
      });

      return NextResponse.json({ success: true, message: `Deleted ${ids.length} items` });
    }

    return NextResponse.json({ success: false, message: 'Invalid action' }, { status: 400 });
  } catch (error: any) {
    console.error('Bulk inventory error:', error);
    return NextResponse.json(
      { success: false, message: 'Có lỗi xảy ra khi xóa hàng loạt kho' },
      { status: 500 }
    );
  }
}
