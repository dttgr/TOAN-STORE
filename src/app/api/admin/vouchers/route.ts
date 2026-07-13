import { NextRequest } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { vouchers as vouchersTable, users, notifications } from '@/lib/db/schema';
import { eq, and, sql, desc, count, isNull, ne } from 'drizzle-orm';
import { requirePermission } from '@/lib/auth/auth';
import { logAdminAction } from '@/lib/db/repositories/audit';
import { ResponseWrapper } from '@/lib/api/api-response';
import { hashEmail, decrypt } from '@/lib/security/encryption';

/**
 * GET - Lấy danh sách Voucher (Mã giảm giá cá nhân).
 */
export async function GET(request: NextRequest) {
  try {
    const adminAuth = await requirePermission('read:vouchers');
    if (!adminAuth) {
      return ResponseWrapper.forbidden('Bạn không có quyền xem voucher');
    }

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = Math.min(parseInt(searchParams.get('limit') || '20'), 100);
    const offset = (page - 1) * limit;

    const vouchers = await db
      .select({
        id: vouchersTable.id,
        code: vouchersTable.code,
        value: vouchersTable.value,
        discount_type: vouchersTable.discountType,
        description: vouchersTable.description,
        status: vouchersTable.status,
        recipient_user_id: vouchersTable.recipientUserId,
        recipientEmailEnc: users.emailEncrypted,
        uEnc: users.isEncrypted,
        redeemed_by_user_id: vouchersTable.redeemedByUserId,
        min_order_value: vouchersTable.minOrderValue,
        applicable_categories: vouchersTable.applicableCategories,
        applicable_tier: vouchersTable.applicableTier,
        valid_from: vouchersTable.validFrom,
        valid_until: vouchersTable.validUntil,
        redeemed_at: vouchersTable.redeemedAt,
        created_at: vouchersTable.createdAt,
        updated_at: vouchersTable.updatedAt,
      })
      .from(vouchersTable)
      .leftJoin(users, eq(vouchersTable.recipientUserId, users.id))
      .where(isNull(vouchersTable.deletedAt))
      .orderBy(desc(vouchersTable.createdAt))
      .limit(limit)
      .offset(offset);

    // Decrypt emails for display
    const processedVouchers = vouchers.map((v) => ({
      ...v,
      recipient_email: v.uEnc && v.recipientEmailEnc ? decrypt(v.recipientEmailEnc) : null,
    }));

    const [countResult] = await db
      .select({ total: count() })
      .from(vouchersTable)
      .where(isNull(vouchersTable.deletedAt));

    const total = countResult?.total || 0;
    const totalPages = Math.ceil(total / limit);

    return ResponseWrapper.success(processedVouchers, undefined, 200, {
      page,
      limit,
      total,
      totalPages,
    });
  } catch (error) {
    console.error('Error fetching vouchers:', error);
    return ResponseWrapper.serverError('Error fetching vouchers', error);
  }
}

/**
 * POST - Tạo Voucher mới.
 */
export async function POST(request: NextRequest) {
  try {
    const adminAuth = await requirePermission('write:vouchers');
    if (!adminAuth) {
      return ResponseWrapper.forbidden('Bạn không có quyền tạo voucher');
    }

    const body = await request.json();
    const {
      code,
      value,
      description,
      recipient_email,
      recipient_user_id, // Direct user ID — dùng cho chức năng Tặng Code AI từ trang Users
      valid_until,
      discount_type,
      min_order_value,
      applicable_categories,
      applicable_tier,
    } = body;

    if (!code || !value) {
      return ResponseWrapper.error('Code and value are required', 400);
    }

    // Check if code already exists (including soft-deleted)
    const [existing] = await db
      .select({ id: vouchersTable.id, deletedAt: vouchersTable.deletedAt })
      .from(vouchersTable)
      .where(eq(vouchersTable.code, code))
      .limit(1);

    const isDeletedExist = existing && existing.deletedAt !== null;

    if (existing && !isDeletedExist) {
      return ResponseWrapper.error('Mã voucher này đã tồn tại và đang hoạt động.', 400);
    }

    // Resolve recipient user:
    // Priority: recipient_user_id (direct, from AI gift) > recipient_email (lookup by hash)
    let targetUserId: number | null = null;

    if (recipient_user_id) {
      // Direct user ID — skip email lookup entirely (handles encrypted-email users)
      const [user] = await db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.id, Number(recipient_user_id)))
        .limit(1);
      if (!user) {
        return ResponseWrapper.error('Không tìm thấy người dùng với ID này', 400);
      }
      targetUserId = user.id;
    } else if (recipient_email) {
      const emailHash = hashEmail(recipient_email);
      const [user] = await db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.emailHash, emailHash))
        .limit(1);

      if (!user) {
        // Fallback: try plain email column for non-encrypted users
        const [userByPlain] = await db
          .select({ id: users.id })
          .from(users)
          .where(eq(users.email, recipient_email))
          .limit(1);
        if (userByPlain) {
          targetUserId = userByPlain.id;
        }
        // If still not found — allow creating voucher without user binding (don't block)
      } else {
        targetUserId = user.id;
      }
    }

    // Parse values
    const numValue = String(value);
    const numMinOrder = min_order_value ? String(min_order_value) : '0';
    const cats = applicable_categories || null;

    let voucherId: number;

    if (isDeletedExist) {
      // SMART RESTORE
      voucherId = existing.id;
      await db
        .update(vouchersTable)
        .set({
          value: numValue,
          description: description || null,
          recipientUserId: targetUserId,
          validUntil: valid_until ? new Date(valid_until) : null,
          discountType: discount_type || 'fixed',
          minOrderValue: numMinOrder,
          applicableCategories: cats,
          applicableTier: applicable_tier || 'bronze',
          status: 'active',
          deletedAt: null,
          updatedAt: new Date(),
        })
        .where(eq(vouchersTable.id, voucherId));
    } else {
      // NORMAL INSERT
      const [insertResult] = await db.insert(vouchersTable).values({
        code,
        value: numValue,
        description: description || null,
        recipientUserId: targetUserId,
        validUntil: valid_until ? new Date(valid_until) : null,
        discountType: discount_type || 'fixed',
        minOrderValue: numMinOrder,
        applicableCategories: cats,
        applicableTier: applicable_tier || 'bronze',
        status: 'active',
        issuedByUserId: adminAuth.userId,
      });
      voucherId = insertResult.insertId;
    }

    await logAdminAction(
      adminAuth.userId,
      'CREATE_VOUCHER',
      'vouchers',
      voucherId,
      null,
      { code, value },
      request
    );

    // Send email/notifications if recipient is resolved
    // Works for both recipient_email and recipient_user_id (AI gift code)
    if (targetUserId) {
      const [userResult] = await db
        .select({
          firstName: users.firstName,
          lastName: users.lastName,
          fullName: users.fullName,
          email: users.email,
          emailEncrypted: users.emailEncrypted,
          isEncrypted: users.isEncrypted,
          promoNotifications: users.emailNotifications,
        })
        .from(users)
        .where(eq(users.id, targetUserId))
        .limit(1);

      if (userResult) {
        // Resolve actual email (decrypt if needed)
        const resolvedEmail =
          recipient_email ||
          (userResult.isEncrypted && userResult.emailEncrypted
            ? decrypt(userResult.emailEncrypted)
            : userResult.email) ||
          null;

        const recipientName =
          [userResult.firstName, userResult.lastName].filter(Boolean).join(' ').trim() ||
          userResult.fullName?.trim() ||
          (resolvedEmail ? resolvedEmail.split('@')[0] : 'Khách hàng');

        // Send email notification if email is available
        if (resolvedEmail) {
          const { sendVoucherReceivedEmail } = await import('@/lib/mail/mail');
          sendVoucherReceivedEmail(
            resolvedEmail,
            recipientName,
            code,
            parseFloat(numValue),
            discount_type || 'fixed',
            parseFloat(numMinOrder)
          ).catch(console.error);
        }

        // Always send in-app NOTIFICATION
        const promoValueStr =
          discount_type === 'percent'
            ? `${numValue}%`
            : new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(
                parseFloat(numValue)
              );

        await db
          .insert(notifications)
          .values({
            userId: targetUserId,
            type: 'promo',
            title: 'Bạn vừa nhận được voucher mới!',
            message: `Chúc mừng! Bạn vừa nhận được mã giảm giá ${code} trị giá ${promoValueStr}. Hãy sử dụng ngay!`,
            linkUrl: '/account/vouchers',
            isRead: 0,
          })
          .catch((err) => console.error('Error inserting voucher notification:', err));
      }
    }

    return ResponseWrapper.success(
      { id: voucherId, code, value, description },
      'Voucher created successfully'
    );
  } catch (error) {
    console.error('Error creating voucher:', error);
    return ResponseWrapper.serverError('Error creating voucher', error);
  }
}

/**
 * PUT - Cập nhật thông tin Voucher.
 */
export async function PUT(request: NextRequest) {
  try {
    const adminAuth = await requirePermission('write:vouchers');
    if (!adminAuth) {
      return ResponseWrapper.forbidden('Bạn không có quyền cập nhật voucher');
    }

    const {
      id,
      code,
      value,
      description,
      recipient_email,
      valid_until,
      status,
      discount_type,
      min_order_value,
      applicable_categories,
      applicable_tier,
    } = await request.json();

    if (!id) {
      return ResponseWrapper.error('ID is required', 400);
    }

    if (code) {
      const [existing] = await db
        .select({ id: vouchersTable.id, deletedAt: vouchersTable.deletedAt })
        .from(vouchersTable)
        .where(and(eq(vouchersTable.code, code), ne(vouchersTable.id, Number(id))))
        .limit(1);

      if (existing) {
        if (existing.deletedAt === null) {
          return ResponseWrapper.error('Mã voucher này đã tồn tại và đang hoạt động.', 400);
        } else {
          return ResponseWrapper.error('Mã mới này trùng với một voucher đã bị xóa.', 400);
        }
      }
    }

    let targetUserId = undefined;
    if (recipient_email !== undefined) {
      if (recipient_email) {
        const emailHash = hashEmail(recipient_email);
        const [user] = await db
          .select({ id: users.id })
          .from(users)
          .where(eq(users.emailHash, emailHash))
          .limit(1);

        if (!user) {
          return ResponseWrapper.error('Email người nhận không tồn tại', 400);
        }
        targetUserId = user.id;
      } else {
        targetUserId = null;
      }
    }

    const updateData: any = {};
    if (code !== undefined) updateData.code = code;
    if (value !== undefined) updateData.value = String(value);
    if (description !== undefined) updateData.description = description || null;
    if (targetUserId !== undefined) updateData.recipientUserId = targetUserId;
    if (valid_until !== undefined)
      updateData.validUntil = valid_until ? new Date(valid_until) : null;
    if (status !== undefined) updateData.status = status;
    if (discount_type !== undefined) updateData.discountType = discount_type;
    if (min_order_value !== undefined) updateData.minOrderValue = String(min_order_value);
    if (applicable_categories !== undefined)
      updateData.applicableCategories = applicable_categories;
    if (applicable_tier !== undefined) updateData.applicableTier = applicable_tier;
    updateData.updatedAt = new Date();

    // [AUDIT FIX] Capture old values
    const [oldVoucher] = await db
      .select()
      .from(vouchersTable)
      .where(eq(vouchersTable.id, Number(id)))
      .limit(1);

    if (!oldVoucher) return ResponseWrapper.notFound('Voucher not found');

    await db
      .update(vouchersTable)
      .set(updateData)
      .where(eq(vouchersTable.id, Number(id)));

    await logAdminAction(
      adminAuth.userId,
      'UPDATE_VOUCHER',
      'vouchers',
      id,
      oldVoucher,
      updateData,
      request
    );

    // If assigned to a user during update, send notification
    if (targetUserId) {
      const [v] = await db
        .select()
        .from(vouchersTable)
        .where(eq(vouchersTable.id, Number(id)))
        .limit(1);

      if (v && targetUserId) {
        const promoValueStr =
          v.discountType === 'percent'
            ? `${v.value}%`
            : new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(
                parseFloat(v.value)
              );

        await db
          .insert(notifications)
          .values({
            userId: targetUserId,
            type: 'promo',
            title: 'Bạn vừa nhận được voucher mới!',
            message: `Chúc mừng! Bạn vừa nhận được mã giảm giá ${v.code} trị giá ${promoValueStr}. Hãy sử dụng ngay!`,
            linkUrl: '/account/vouchers',
            isRead: 0,
          })
          .catch((err) => console.error('Error inserting voucher update notification:', err));
      }
    }

    return ResponseWrapper.success(null, 'Voucher updated successfully');
  } catch (error) {
    console.error('Error updating voucher:', error);
    return ResponseWrapper.serverError('Error updating voucher', error);
  }
}

/**
 * DELETE - Xóa Voucher (Soft Delete).
 */
export async function DELETE(request: NextRequest) {
  try {
    const adminAuth = await requirePermission('delete:vouchers');
    if (!adminAuth) {
      return ResponseWrapper.forbidden('Bạn không có quyền xóa voucher');
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return ResponseWrapper.error('ID is required', 400);
    }

    // [AUDIT FIX] Capture old values
    const [voucher] = await db
      .select()
      .from(vouchersTable)
      .where(eq(vouchersTable.id, Number(id)))
      .limit(1);

    await db
      .update(vouchersTable)
      .set({
        deletedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(vouchersTable.id, Number(id)));

    await logAdminAction(
      adminAuth.userId,
      'DELETE_VOUCHER',
      'vouchers',
      id,
      voucher || null,
      { deletedAt: new Date() },
      request
    );

    return ResponseWrapper.success(null, 'Voucher deleted successfully');
  } catch (error) {
    console.error('Error deleting voucher:', error);
    return ResponseWrapper.serverError('Error deleting voucher', error);
  }
}
