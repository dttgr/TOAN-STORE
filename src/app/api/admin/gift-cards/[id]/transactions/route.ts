import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { giftCardTransactions } from '@/lib/db/schema';
import { eq, desc } from 'drizzle-orm';
import { requirePermission } from '@/lib/auth/auth';

/**
 * API Lấy lịch sử giao dịch của một Gift Card cụ thể (dành cho Admin).
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requirePermission('read:gift_cards');
    if (!admin) {
      return NextResponse.json({ success: false, message: 'Forbidden' }, { status: 403 });
    }

    const { id: paramId } = await params;
    const id = parseInt(paramId);
    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json(
        { success: false, message: 'Invalid gift card ID' },
        { status: 400 }
      );
    }

    const txs = await db
      .select()
      .from(giftCardTransactions)
      .where(eq(giftCardTransactions.giftCardId, id))
      .orderBy(desc(giftCardTransactions.createdAt));

    const formattedTxs = txs.map((t) => ({
      id: t.id,
      transaction_type: t.transactionType,
      amount: parseFloat(t.amount || '0'),
      balance_before: parseFloat(t.balanceBefore || '0'),
      balance_after: parseFloat(t.balanceAfter || '0'),
      description: t.description,
      created_at: t.createdAt,
    }));

    return NextResponse.json({
      success: true,
      data: formattedTxs,
    });
  } catch (error) {
    console.error('Error fetching gift card transactions:', error);
    return NextResponse.json({ success: false, message: 'Internal Server Error' }, { status: 500 });
  }
}
