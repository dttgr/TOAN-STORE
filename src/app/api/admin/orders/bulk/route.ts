import { NextRequest } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { orders as ordersTable } from '@/lib/db/schema';
import { inArray, eq } from 'drizzle-orm';
import { checkAdminAuth } from '@/lib/auth/auth';
import { logAdminAction } from '@/lib/db/repositories/audit';
import { ResponseWrapper } from '@/lib/api/api-response';

export async function POST(request: NextRequest) {
  try {
    const admin = await checkAdminAuth();
    if (!admin) return ResponseWrapper.unauthorized();

    const body = await request.json();
    const { ids, action, value } = body;

    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return ResponseWrapper.badRequest('No IDs provided');
    }

    if (action === 'status') {
      await db
        .update(ordersTable)
        .set({
          status: value,
          updatedAt: new Date(),
        })
        .where(inArray(ordersTable.id, ids));
    } else {
      return ResponseWrapper.badRequest('Invalid action');
    }

    // Log action
    await logAdminAction(
      admin.userId,
      `BULK_UPDATE_ORDER_STATUS`,
      'orders',
      'multiple',
      null,
      { ids, status: value },
      request
    );

    return ResponseWrapper.success(null, 'Bulk update completed');
  } catch (error) {
    console.error('Bulk order update error:', error);
    return ResponseWrapper.serverError('Error performing bulk update');
  }
}
