import { NextRequest } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { userNotificationPreferences, users } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { verifyAuth } from '@/lib/auth/auth';
import { ResponseWrapper } from '@/lib/api/api-response';

export const dynamic = 'force-dynamic';

/**
 * GET - Lấy thông tin cài đặt tùy chọn thông báo của người dùng
 */
export async function GET() {
  try {
    const session = await verifyAuth();
    if (!session) return ResponseWrapper.unauthorized();

    const userId = Number(session.userId);

    const [prefs] = await db
      .select()
      .from(userNotificationPreferences)
      .where(eq(userNotificationPreferences.userId, userId))
      .limit(1);

    if (!prefs) {
      // Create default preferences if not exist
      const defaultPrefs = {
        userId,
        emailNotifications: 1,
        smsNotifications: 0,
        pushNotifications: 1,
        promoNotifications: 1,
        orderNotifications: 1,
      };

      await db.insert(userNotificationPreferences).values(defaultPrefs);
      return ResponseWrapper.success(defaultPrefs);
    }

    return ResponseWrapper.success(prefs);
  } catch (error: any) {
    return ResponseWrapper.serverError('Lỗi khi tải cài đặt thông báo', error);
  }
}

/**
 * PATCH - Cập nhật cài đặt tùy chọn thông báo của người dùng
 */
export async function PATCH(request: NextRequest) {
  try {
    const session = await verifyAuth();
    if (!session) return ResponseWrapper.unauthorized();

    const userId = Number(session.userId);
    const body = await request.json();

    const {
      emailNotifications,
      smsNotifications,
      pushNotifications,
      promoNotifications,
      orderNotifications,
    } = body;

    const updateData: any = { updatedAt: new Date() };
    if (emailNotifications !== undefined)
      updateData.emailNotifications = emailNotifications ? 1 : 0;
    if (smsNotifications !== undefined) updateData.smsNotifications = smsNotifications ? 1 : 0;
    if (pushNotifications !== undefined) updateData.pushNotifications = pushNotifications ? 1 : 0;
    if (promoNotifications !== undefined)
      updateData.promoNotifications = promoNotifications ? 1 : 0;
    if (orderNotifications !== undefined)
      updateData.orderNotifications = orderNotifications ? 1 : 0;

    const [existing] = await db
      .select()
      .from(userNotificationPreferences)
      .where(eq(userNotificationPreferences.userId, userId))
      .limit(1);

    if (!existing) {
      await db.insert(userNotificationPreferences).values({
        userId,
        ...updateData,
      });
    } else {
      await db
        .update(userNotificationPreferences)
        .set(updateData)
        .where(eq(userNotificationPreferences.userId, userId));
    }

    // Also synchronize user table columns
    await db.update(users).set(updateData).where(eq(users.id, userId));

    return ResponseWrapper.success(null, 'Cập nhật tùy chọn thông báo thành công');
  } catch (error: any) {
    return ResponseWrapper.serverError('Lỗi khi cập nhật cài đặt thông báo', error);
  }
}
