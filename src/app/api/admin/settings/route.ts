import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { siteSettings } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { requirePermission } from '@/lib/auth/auth';
import { ResponseWrapper } from '@/lib/api/api-response';
import { logAdminAction } from '@/lib/db/repositories/audit';
import { invalidateCache } from '@/lib/redis/cache';

export const dynamic = 'force-dynamic';

/**
 * API Quản lý cấu hình toàn hệ thống (Site Settings) - Admin.
 */
export async function GET(request: NextRequest) {
  try {
    const admin = await requirePermission('read:settings');
    if (!admin) return ResponseWrapper.forbidden('Bạn không có quyền xem cài đặt hệ thống');

    const allSettings = await db.select().from(siteSettings);
    return ResponseWrapper.success(allSettings);
  } catch (error) {
    console.error('Error fetching site settings:', error);
    return ResponseWrapper.serverError('Internal server error');
  }
}

export async function POST(request: NextRequest) {
  try {
    const admin = await requirePermission('write:settings');
    if (!admin) return ResponseWrapper.forbidden('Bạn không có quyền thay đổi cài đặt hệ thống');

    const body = await request.json();
    const { key, value, description } = body;

    if (!key) return ResponseWrapper.error('Key is required', 400);

    // Upsert logic
    const [existing] = await db
      .select()
      .from(siteSettings)
      .where(eq(siteSettings.key, key))
      .limit(1);

    if (existing) {
      await db.update(siteSettings).set({ value, description }).where(eq(siteSettings.key, key));
      await invalidateCache('settings:' + key).catch(() => undefined);

      // Log action
      await logAdminAction(
        admin.userId,
        'UPDATE_SETTING',
        'site_settings',
        existing.id,
        { [key]: existing.value },
        { [key]: value },
        request
      );
    } else {
      const [insertResult] = await db.insert(siteSettings).values({ key, value, description });
      await invalidateCache('settings:' + key).catch(() => undefined);

      // Log action
      await logAdminAction(
        admin.userId,
        'CREATE_SETTING',
        'site_settings',
        insertResult.insertId,
        null,
        { [key]: value },
        request
      );
    }
    return ResponseWrapper.success(null, 'Saved successfully');
  } catch (error) {
    console.error('Error saving site setting:', error);
    return ResponseWrapper.serverError('Internal server error');
  }
}

export async function PUT(request: NextRequest) {
  try {
    const admin = await requirePermission('write:settings');
    if (!admin) return ResponseWrapper.forbidden('Bạn không có quyền thay đổi cài đặt hệ thống');

    const body = await request.json();

    // Looping through the settings object keys and saving each one
    for (const [key, value] of Object.entries(body)) {
      const [existing] = await db
        .select()
        .from(siteSettings)
        .where(eq(siteSettings.key, key))
        .limit(1);

      if (existing) {
        // Only log and update if value changed
        if (JSON.stringify(existing.value) !== JSON.stringify(value)) {
          await db.update(siteSettings).set({ value }).where(eq(siteSettings.key, key));
          await invalidateCache('settings:' + key).catch(() => undefined);

          await logAdminAction(
            admin.userId,
            'UPDATE_SETTING',
            'site_settings',
            existing.id,
            { [key]: existing.value },
            { [key]: value },
            request
          );
        }
      } else {
        const [insertResult] = await db.insert(siteSettings).values({ key, value });
        await invalidateCache('settings:' + key).catch(() => undefined);

        await logAdminAction(
          admin.userId,
          'CREATE_SETTING',
          'site_settings',
          insertResult.insertId,
          null,
          { [key]: value },
          request
        );
      }
    }

    // Invalidate global settings cache so storefront and checkout update immediately
    await invalidateCache('settings:all').catch(() => undefined);

    return ResponseWrapper.success(null, 'Updated all settings successfully');
  } catch (error) {
    console.error('Error saving site settings:', error);
    return ResponseWrapper.serverError('Internal server error');
  }
}
