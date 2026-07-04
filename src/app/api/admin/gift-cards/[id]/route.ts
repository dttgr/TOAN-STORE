import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { giftCards, giftCardTransactions } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { requirePermission } from '@/lib/auth/auth';
import { logAdminAction } from '@/lib/db/repositories/audit';
import { decrypt } from '@/lib/security/encryption';

/**
 * GET: Lấy thông tin chi tiết thẻ quà tặng (bao gồm giải mã Card Number và PIN).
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

    const [card] = await db.select().from(giftCards).where(eq(giftCards.id, id)).limit(1);

    if (!card) {
      return NextResponse.json({ success: false, message: 'Gift card not found' }, { status: 404 });
    }

    // Giải mã số thẻ và PIN
    let cardNumberDecrypted = 'Không thể giải mã';
    let pinDecrypted = 'Không thể giải mã';
    try {
      if (card.cardNumberEncrypted) {
        cardNumberDecrypted = decrypt(card.cardNumberEncrypted);
      }
      if (card.pin) {
        pinDecrypted = decrypt(card.pin);
      }
    } catch (err) {
      console.error('Failed to decrypt gift card details:', err);
    }

    return NextResponse.json({
      success: true,
      data: {
        id: card.id,
        card_number: cardNumberDecrypted,
        pin: pinDecrypted,
        initial_balance: parseFloat(card.initialBalance || '0'),
        current_balance: parseFloat(card.currentBalance || '0'),
        status: card.status,
        failed_attempts: card.failedAttempts || 0,
        expires_at: card.expiresAt,
        created_at: card.createdAt,
      },
    });
  } catch (error) {
    console.error('Error fetching gift card details:', error);
    return NextResponse.json({ success: false, message: 'Internal Server Error' }, { status: 500 });
  }
}

/**
 * PUT: Điều chỉnh số dư thẻ quà tặng (Cộng/Trừ tiền và tạo log giao dịch).
 */
export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requirePermission('write:gift_cards');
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

    const { action, amount, description } = await request.json();
    if (action !== 'adjust' || amount === undefined) {
      return NextResponse.json(
        { success: false, message: 'Invalid action or missing amount' },
        { status: 400 }
      );
    }

    const [card] = await db.select().from(giftCards).where(eq(giftCards.id, id)).limit(1);

    if (!card) {
      return NextResponse.json({ success: false, message: 'Gift card not found' }, { status: 404 });
    }

    const currentBalance = parseFloat(card.currentBalance || '0');
    const adjustAmount = parseFloat(amount);
    const newBalance = currentBalance + adjustAmount;

    if (newBalance < 0) {
      return NextResponse.json(
        { success: false, message: 'Số dư sau điều chỉnh không thể nhỏ hơn 0' },
        { status: 400 }
      );
    }

    await db.transaction(async (tx) => {
      // 1. Cập nhật số dư thẻ
      await tx
        .update(giftCards)
        .set({
          currentBalance: String(newBalance),
          updatedAt: new Date(),
        })
        .where(eq(giftCards.id, id));

      // 2. Ghi nhận lịch sử giao dịch
      await tx.insert(giftCardTransactions).values({
        giftCardId: id,
        transactionType: 'adjustment',
        amount: String(Math.abs(adjustAmount)),
        balanceBefore: String(currentBalance),
        balanceAfter: String(newBalance),
        description: description || 'Điều chỉnh số dư bởi quản trị viên',
      });
    });

    await logAdminAction(
      admin.userId,
      'ADJUST_GIFT_CARD_BALANCE',
      'gift_cards',
      id,
      { balanceBefore: currentBalance },
      { balanceAfter: newBalance, amount: adjustAmount },
      request
    );

    return NextResponse.json({
      success: true,
      data: {
        newBalance,
      },
    });
  } catch (error) {
    console.error('Error adjusting gift card balance:', error);
    return NextResponse.json({ success: false, message: 'Internal Server Error' }, { status: 500 });
  }
}

/**
 * DELETE: Xóa vĩnh viễn thẻ quà tặng khỏi hệ thống.
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requirePermission('delete:gift_cards');
    if (!admin) {
      return NextResponse.json({ success: false, message: 'Forbidden' }, { status: 403 });
    }
    const { id: paramId } = await params;
    const id = parseInt(paramId);
    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json(
        { success: false, message: 'Invalid gift card id' },
        { status: 400 }
      );
    }

    const [existing] = await db
      .select({
        id: giftCards.id,
        status: giftCards.status,
        currentBalance: giftCards.currentBalance,
        cardNumberLast4: giftCards.cardNumberLast4,
      })
      .from(giftCards)
      .where(eq(giftCards.id, id))
      .limit(1);

    await db
      .update(giftCards)
      .set({ deletedAt: new Date(), updatedAt: new Date() })
      .where(eq(giftCards.id, id));

    await logAdminAction(
      admin.userId,
      'DELETE_GIFT_CARD',
      'gift_cards',
      id,
      existing || null,
      { deletedAt: new Date() },
      request
    );

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting gift card:', error);
    return NextResponse.json({ success: false }, { status: 500 });
  }
}
