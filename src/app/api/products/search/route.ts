import { NextRequest } from 'next/server';
import { getMeiliClient, PRODUCT_INDEX } from '@/lib/search/meilisearch';
import { db } from '@/lib/db/drizzle';
import { searchAnalytics } from '@/lib/db/schema';
import { getCache, setCache } from '@/lib/redis/cache';
import { ResponseWrapper } from '@/lib/api/api-response';
import { getClientIp } from '@/lib/security/ip-utils';
import { withRateLimit } from '@/lib/api/with-rate-limit';

/**
 * API Tìm kiếm sản phẩm thông minh (Full-text Search).
 */
async function searchHandler(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const q = searchParams.get('q') || '';
    const category = searchParams.get('category');
    const rawLimit = parseInt(searchParams.get('limit') || '20');
    const limit = Math.min(Math.max(1, rawLimit), 50);
    const rawOffset = parseInt(searchParams.get('offset') || '0');
    const offset = Math.max(0, rawOffset);

    if (!q || q.trim().length < 2) {
      return ResponseWrapper.error('Từ khóa tìm kiếm phải có ít nhất 2 ký tự', 400);
    }

    const index = getMeiliClient().index(PRODUCT_INDEX);

    // Filter construction
    const filters: string[] = ['is_active = true'];
    // [SECURITY FIX] Sanitize category filter to prevent Meilisearch filter injection
    if (category) {
      const safeCategory = category.replace(/["\\]/g, '');
      filters.push(`category_name = "${safeCategory}"`);
    }

    const cacheKey = `search:query:${q}:${category || 'all'}:${limit}:${offset}`;
    const cachedResults = await getCache<any>(cacheKey);
    if (cachedResults) {
      return ResponseWrapper.success(cachedResults, undefined, 200, { cached: true });
    }

    const searchResults = await index.search(q, {
      limit,
      offset,
      filter: filters.length > 0 ? filters.join(' AND ') : undefined,
      attributesToHighlight: ['name', 'category_name', 'brand_name'],
      highlightPreTag: '<mark>',
      highlightPostTag: '</mark>',
    });

    const responseData = {
      products: searchResults.hits,
      query: q,
      processingTimeMs: searchResults.processingTimeMs,
    };

    const pagination = {
      total: searchResults.estimatedTotalHits || 0,
      limit: searchResults.limit,
      offset: searchResults.offset,
      hasMore:
        (searchResults.offset || 0) + (searchResults.limit || 0) <
        (searchResults.estimatedTotalHits || 0),
    };

    await setCache(cacheKey, responseData, 1800);

    // [M-11 FIX] Log search query with accurate IP
    const ip = await getClientIp(request);

    // Fire and forget logging
    db.insert(searchAnalytics)
      .values({
        query: q.substring(0, 255),
        categoryFilter: category || null,
        resultsCount: searchResults.estimatedTotalHits || 0,
        processingTimeMs: searchResults.processingTimeMs || 0,
        ipAddress: ip,
      })
      .catch((e) => {
        console.error('Search logging error:', e);
      });

    return ResponseWrapper.success(responseData, 'Search results fetched', 200, pagination);
  } catch (error: any) {
    console.error('Search error details:', error);
    const searchParams = request.nextUrl.searchParams;
    const q = searchParams.get('q') || '';
    const rawLimit = parseInt(searchParams.get('limit') || '20');
    const limit = Math.min(Math.max(1, rawLimit), 50);
    const rawOffset = parseInt(searchParams.get('offset') || '0');
    const offset = Math.max(0, rawOffset);

    return ResponseWrapper.success(
      {
        products: [],
        query: q,
        processingTimeMs: 0,
      },
      'Search unavailable - returning empty results',
      200,
      {
        total: 0,
        limit,
        offset,
        hasMore: false,
      },
      { degraded: true }
    );
  }
}

// [SECURITY FIX] Rate limit: 60 req/phút cho search API
export const GET = withRateLimit(searchHandler, {
  tag: 'search',
  limit: 60,
  windowMs: 60 * 1000,
});
