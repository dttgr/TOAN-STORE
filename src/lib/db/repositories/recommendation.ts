import { db } from '../drizzle';
import { products, productImages, categories, productEmbeddings } from '../schema';
import { eq, and, ne, sql, isNull } from 'drizzle-orm';
import { getCache, setCache } from '@/lib/redis/cache';

/**
 * Calculates cosine similarity between two vectors
 */
function cosineSimilarity(vecA: number[], vecB: number[]) {
  let dotProduct = 0;
  let mA = 0;
  let mB = 0;
  for (let i = 0; i < vecA.length; i++) {
    dotProduct += vecA[i] * vecB[i];
    mA += vecA[i] * vecA[i];
    mB += vecB[i] * vecB[i];
  }
  mA = Math.sqrt(mA);
  mB = Math.sqrt(mB);
  if (mA === 0 || mB === 0) return 0;
  return dotProduct / (mA * mB);
}

export async function getSimilarProducts(productId: number, limit: number = 6) {
  const cacheKey = `products:similar:${productId}:${limit}`;
  try {
    // 0. Check cache first
    const cachedResult = await getCache<any[]>(cacheKey);
    if (cachedResult) {
      return cachedResult;
    }

    // 1. Get the category of the target product
    const [targetProduct] = await db
      .select({ categoryId: products.categoryId })
      .from(products)
      .where(eq(products.id, productId))
      .limit(1);

    const categoryId = targetProduct?.categoryId;

    // 2. Get embedding for the target product
    const [targetEmbed] = await db
      .select({ embedding: productEmbeddings.embedding })
      .from(productEmbeddings)
      .where(eq(productEmbeddings.productId, productId))
      .limit(1);

    if (!targetEmbed) {
      if (!categoryId) return [];

      // Fallback: If no embedding, return products in the same category
      const fallbackResult = await db
        .select({
          id: products.id,
          name: products.name,
          categoryId: products.categoryId,
          price: sql<number>`CAST(${products.msrpPrice} AS DECIMAL(10,2))`,
          sale_price: sql<number>`CAST(${products.priceCache} AS DECIMAL(10,2))`,
          slug: products.slug,
          is_new_arrival: products.isNewArrival,
          image_url: sql<string>`(SELECT url FROM product_images WHERE product_id = ${products.id} AND is_main = 1 LIMIT 1)`,
          category: categories.name,
        })
        .from(products)
        .leftJoin(categories, eq(products.categoryId, categories.id))
        .where(
          and(
            eq(products.categoryId, categoryId),
            ne(products.id, productId),
            eq(products.isActive, 1),
            isNull(products.deletedAt)
          )
        )
        .limit(limit);

      await setCache(cacheKey, fallbackResult, 86400); // Cache fallback results for 24h
      return fallbackResult;
    }

    const targetEmbedding =
      typeof targetEmbed.embedding === 'string'
        ? JSON.parse(targetEmbed.embedding)
        : (targetEmbed.embedding as unknown as number[]);

    const filters = [
      ne(productEmbeddings.productId, productId),
      eq(products.isActive, 1),
      isNull(products.deletedAt),
    ];

    // Optimize performance: restrict similarity scan space to the same category
    if (categoryId) {
      filters.push(eq(products.categoryId, categoryId));
    }

    // 3. Fetch category-scoped product embeddings
    const allEmbeds = await db
      .select({
        productId: productEmbeddings.productId,
        embedding: productEmbeddings.embedding,
        name: products.name,
        price: sql<number>`CAST(${products.msrpPrice} AS DECIMAL(10,2))`,
        sale_price: sql<number>`CAST(${products.priceCache} AS DECIMAL(10,2))`,
        slug: products.slug,
        is_new_arrival: products.isNewArrival,
        image_url: sql<string>`(SELECT url FROM product_images WHERE product_id = ${products.id} AND is_main = 1 LIMIT 1)`,
        category: categories.name,
      })
      .from(productEmbeddings)
      .innerJoin(products, eq(productEmbeddings.productId, products.id))
      .leftJoin(categories, eq(products.categoryId, categories.id))
      .where(and(...filters));

    // 4. Calculate similarities
    const recommendations = allEmbeds.map((item) => {
      const currentEmbedding =
        typeof item.embedding === 'string'
          ? JSON.parse(item.embedding)
          : (item.embedding as unknown as number[]);
      return {
        ...item,
        similarity: cosineSimilarity(targetEmbedding, currentEmbedding),
      };
    });

    // 5. Sort and limit
    const finalResult = recommendations
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, limit)
      .map(({ embedding, similarity, ...rest }) => rest);

    await setCache(cacheKey, finalResult, 86400); // Cache computed similarity for 24h
    return finalResult;
  } catch (error) {
    console.error('Similar Products Error:', error);
    return [];
  }
}
