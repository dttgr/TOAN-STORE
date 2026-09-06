import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { menuItems, siteSettings } from '@/lib/db/schema';
import { eq, asc } from 'drizzle-orm';
import { ResponseWrapper } from '@/lib/api/api-response';

const emptyMenus = {
  header: [],
  footer_main: [],
  footer_help: [],
  footer_company: [],
  footer_promos: [],
  footer_bottom: [],
};

const PUBLIC_SETTING_KEYS = new Set([
  'store_name',
  'store_email',
  'store_phone',
  'store_address',
  'store_city',
  'store_country',
  'store_currency',
  'tax_rate',
  'shipping_fee',
  'shipping_cost_domestic',
  'shipping_cost_international',
  'free_shipping_threshold',
  'social_links',
  'facebook',
  'instagram',
  'youtube',
  'twitter',
  'gift_wrap_fee',
  'maintenance_mode',
  'copyright_text',
  'copyright_text_en',
  'store_working_hours',
  'logo_url',
]);

/**
 * Public API to fetch site configuration (Menus, Social links).
 */
export async function GET(request: NextRequest) {
  try {
    // 1. Fetch Settings (Only public storefront settings via strict whitelist)
    const allSettings = await db.select().from(siteSettings);
    const settings: Record<string, any> = {};
    allSettings.forEach((s) => {
      if (PUBLIC_SETTING_KEYS.has(s.key)) {
        settings[s.key] = s.value;
      }
    });

    // Provide a legacy 'socialLinks' for Footer.tsx
    let dbSocialLinks: any = {};
    if (settings.social_links) {
      try {
        dbSocialLinks =
          typeof settings.social_links === 'string'
            ? JSON.parse(settings.social_links)
            : settings.social_links;
      } catch (e) {
        console.error('Error parsing social_links JSON:', e);
      }
    }

    const socialLinks = {
      facebook: settings.facebook || dbSocialLinks.facebook || '',
      instagram: settings.instagram || dbSocialLinks.instagram || '',
      youtube: settings.youtube || dbSocialLinks.youtube || '',
      twitter: settings.twitter || dbSocialLinks.twitter || '',
    };

    // 2. Fetch Active Menu Items
    const allMenu = await db
      .select()
      .from(menuItems)
      .where(eq(menuItems.isActive, 1))
      .orderBy(asc(menuItems.order));

    // 3. Group Menus by Location with Hierarchy (Tree structure)
    const buildMenuTree = (location: string) => {
      const locationMenus = allMenu.filter((m) => m.location === location);

      // Find top level items
      const roots = locationMenus.filter((m) => !m.parentId);

      // Attach children to each root
      return roots.map((root) => ({
        ...root,
        children: locationMenus.filter((m) => m.parentId === root.id),
      }));
    };

    const menusByLocation: Record<string, any[]> = {
      header: buildMenuTree('header'),
      footer_main: buildMenuTree('footer_main'),
      footer_help: buildMenuTree('footer_help'),
      footer_company: buildMenuTree('footer_company'),
      footer_promos: buildMenuTree('footer_promos'),
      footer_bottom: buildMenuTree('footer_bottom'),
    };

    return ResponseWrapper.success({
      socialLinks,
      menus: menusByLocation,
      settings,
    });
  } catch (error) {
    console.error('Error fetching site data:', error);
    return ResponseWrapper.success(
      {
        socialLinks: {},
        menus: emptyMenus,
        settings: {},
      },
      'Site data unavailable - using storefront defaults',
      200,
      undefined,
      { degraded: true }
    );
  }
}
