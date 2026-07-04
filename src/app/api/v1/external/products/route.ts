import { NextRequest } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { products, categories } from '@/lib/db/schema';
import { eq, and, isNull } from 'drizzle-orm';
import { validateExternalApiKey } from '@/lib/auth/external-api-auth';
import { ResponseWrapper } from '@/lib/api/api-response';

export async function GET(request: NextRequest) {
  // 1. Xác thực API Key đối tác với scope read:products
  const auth = await validateExternalApiKey(request, 'read:products');
  if (!auth.success) {
    return ResponseWrapper.error(auth.error || 'Unauthorized access', 401);
  }

  try {
    const list = await db
      .select({
        id: products.id,
        sku: products.sku,
        name: products.name,
        slug: products.slug,
        price: products.priceCache,
        isActive: products.isActive,
        category: categories.name,
      })
      .from(products)
      .leftJoin(categories, eq(products.categoryId, categories.id))
      .where(and(eq(products.isActive, 1), isNull(products.deletedAt)))
      .limit(100);

    return ResponseWrapper.success({
      products: list,
      partner: auth.keyName,
    });
  } catch (error) {
    console.error('[External Products GET] Error:', error);
    return ResponseWrapper.serverError('Internal server error');
  }
}
