import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { ResponseWrapper } from '@/lib/api/api-response';
import { getProducts } from '@/lib/db/mysql';
import { getCache, setCache } from '@/lib/redis/cache';
import {
  getActiveBulkDiscounts,
  applyBulkDiscount,
  getActiveFlashSaleItems,
} from '@/lib/marketing/discounts';

/** Zod schema validates & sanitizes all query params before reaching DB */
const ProductsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(1000).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
  sort: z
    .enum(['newest', 'oldest', 'price_asc', 'price_desc', 'name_asc', 'name_desc', 'discount'])
    .default('newest'),
  gender: z.string().max(20).optional(),
  category: z.string().max(100).optional(),
  sport: z.string().max(100).optional(),
  color: z.string().max(50).optional(),
  brand: z.string().max(100).optional(),
  size: z.string().max(20).optional(),
  material: z.string().max(100).optional(),
  technology: z.string().max(100).optional(),
  inStock: z.coerce.boolean().default(false),
  onSale: z.coerce.boolean().default(false),
  isNewArrival: z.coerce.boolean().default(false),
  search: z.string().max(200).optional(),
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
  price: z.string().max(50).optional(),
});

/**
 * API Lấy danh sách sản phẩm (Product Catalog).
 * Hỗ trợ các tính năng nâng cao:
 * 1. Filtering: Theo Giới tính, Category, Sport, Color, Khoảng giá.
 * 2. Tìm kiếm: Tích hợp Full-Text Search từ MySQL.
 * 3. Sorting: Theo giá, tên, độ giảm giá, hoặc mới nhất.
 * 4. Caching: Sử dụng Redis/In-memory Cache (30 phút) để giảm tải cho Database.
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);

  // [ZOD-FIX] Validate and sanitize all query params before any DB access
  const parsed = ProductsQuerySchema.safeParse(Object.fromEntries(searchParams));
  if (!parsed.success) {
    return ResponseWrapper.badRequest(
      parsed.error.issues.map((e) => `${e.path.join('.')}: ${e.message}`).join(', ')
    );
  }

  const {
    page,
    limit,
    sort,
    gender,
    category,
    sport,
    color,
    brand,
    size,
    material,
    technology,
    inStock,
    onSale,
    isNewArrival,
    search,
    minPrice,
    maxPrice,
    price,
  } = parsed.data;

  try {
    const offset = (page - 1) * limit;

    // Cache key based on search params
    const cacheKey = `products:list:${searchParams.toString() || 'default'}`;
    const cachedData = await getCache<any>(cacheKey);
    if (cachedData) {
      return ResponseWrapper.success(cachedData.products, undefined, 200, cachedData.pagination);
    }

    // Build filters for database query
    const filters: any = {
      limit,
      offset,
      sort: sort || 'newest', // FIX H3: Pass sort for SQL ORDER BY
      search: search || undefined,
    };

    if (category && category !== 'all') {
      filters.category = category;
    }

    if (sport && sport !== 'all') {
      filters.sport = sport;
    }

    if (gender && gender !== 'all') {
      filters.gender = gender;
    }

    if (brand && brand !== 'all') {
      filters.brand = brand;
    }

    if (color && color !== 'all') {
      filters.color = color;
    }

    if (size && size !== 'all') {
      filters.size = size;
    }

    if (material && material !== 'all') {
      filters.material = material;
    }

    if (technology && technology !== 'all') {
      filters.technology = technology;
    }

    if (inStock) {
      filters.inStock = true;
    }

    if (onSale) {
      filters.onSale = true;
    }

    if (minPrice !== undefined) {
      filters.minPrice = minPrice; // Already a number from Zod coercion
    }

    if (maxPrice !== undefined) {
      filters.maxPrice = maxPrice; // Already a number from Zod coercion
    }

    if (price) {
      switch (price) {
        case 'under-1000000':
          filters.maxPrice = 1000000;
          break;
        case '1000000-2000000':
          filters.minPrice = 1000000;
          filters.maxPrice = 2000000;
          break;
        case '2000000-3000000':
          filters.minPrice = 2000000;
          filters.maxPrice = 3000000;
          break;
        case 'over-3000000':
          filters.minPrice = 3000000;
          break;
      }
    }

    if (isNewArrival) {
      filters.isNewArrival = true;
    }

    // Get products and total count from database (Optimized)
    const { items: productsData, total: totalCount } = await getProducts(filters);
    const [activeDiscounts, flashItems] = await Promise.all([
      getActiveBulkDiscounts(),
      getActiveFlashSaleItems(),
    ]);

    // Convert camelCase and apply discounts
    const products = productsData.map((p: any) => {
      const discounted = applyBulkDiscount(p, activeDiscounts, flashItems);
      return {
        ...discounted,
        price_cache: discounted.priceCache ? parseFloat(discounted.priceCache.toString()) : 0,
        msrp_price: discounted.msrpPrice ? parseFloat(discounted.msrpPrice.toString()) : 0,
        image_url: discounted.imageUrl || '/placeholder.png',
        is_new_arrival: discounted.isNewArrival || false,
        sale_count: Number((p as any).saleCount || 0),
        stock: Number((p as any).stock || 0),
        average_rating: Number((p as any).averageRating || 0),
        review_count: Number((p as any).reviewCount || 0),
      };
    });

    // FIX H3: Sorting now done at SQL level via getProducts() — no JS sort needed
    // This fixes incorrect pagination (JS sort only sorted within 1 page)

    const total = totalCount;
    const totalPages = Math.ceil(total / limit);

    const responseData = {
      success: true,
      products: products,
      pagination: {
        page,
        limit,
        total,
        totalPages,
      },
    };

    // Save to cache for 30 minutes
    await setCache(cacheKey, responseData, 1800);

    return ResponseWrapper.success(responseData.products, undefined, 200, responseData.pagination);
  } catch (error) {
    console.error('Error fetching products:', error);
    const rawLimit = Number(searchParams.get('limit')) || 12;
    const limit = Math.min(Math.max(1, rawLimit), 50);
    const page = Math.max(1, Number(searchParams.get('page')) || 1);

    return ResponseWrapper.success(
      [],
      'Products unavailable - using storefront defaults',
      200,
      {
        page,
        limit,
        total: 0,
        totalPages: 0,
      },
      { degraded: true }
    );
  }
}
