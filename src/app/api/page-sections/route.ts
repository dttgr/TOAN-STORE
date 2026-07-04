import { NextRequest } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { pageSections } from '@/lib/db/schema';
import { eq, and, asc } from 'drizzle-orm';
import { getCache, setCache } from '@/lib/redis/cache';
import { ResponseWrapper } from '@/lib/api/api-response';

const CACHE_TTL = 600; // 10 phút

/**
 * API Công khai - Lấy nội dung trang Landing theo slug.
 * Trả về toàn bộ các khối nội dung (sections) được nhóm theo sectionType.
 * Có caching Redis (10 phút) để tăng tốc.
 *
 * GET /api/page-sections?page=men
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const pageSlug = searchParams.get('page');

    if (!pageSlug) {
      return ResponseWrapper.error('Tham số "page" là bắt buộc', 400);
    }

    // Check cache first
    const cacheKey = `page-sections:${pageSlug}`;
    const cached = await getCache<any>(cacheKey);
    if (cached) {
      return ResponseWrapper.success(cached);
    }

    // Query from DB (only active sections)
    const sections = await db
      .select({
        id: pageSections.id,
        page_slug: pageSections.pageSlug,
        section_type: pageSections.sectionType,
        title: pageSections.title,
        subtitle: pageSections.subtitle,
        image_url: pageSections.imageUrl,
        mobile_image_url: pageSections.mobileImageUrl,
        link_url: pageSections.linkUrl,
        link_text: pageSections.linkText,
        badge_text: pageSections.badgeText,
        icon: pageSections.icon,
        extra_data: pageSections.extraData,
        display_order: pageSections.displayOrder,
      })
      .from(pageSections)
      .where(and(eq(pageSections.pageSlug, pageSlug), eq(pageSections.isActive, 1)))
      .orderBy(asc(pageSections.sectionType), asc(pageSections.displayOrder));

    // Group by section_type for easier frontend consumption
    const grouped: Record<string, any[]> = {};
    for (const section of sections) {
      if (!grouped[section.section_type]) {
        grouped[section.section_type] = [];
      }
      grouped[section.section_type].push(section);
    }

    // Cache for 10 minutes
    await setCache(cacheKey, grouped, CACHE_TTL);

    return ResponseWrapper.success(grouped);
  } catch (error) {
    console.error('Error fetching page sections:', error);
    return ResponseWrapper.success(
      {},
      'Page sections unavailable - using page defaults',
      200,
      undefined,
      { degraded: true }
    );
  }
}
