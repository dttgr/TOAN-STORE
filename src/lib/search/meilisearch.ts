import { MeiliSearch } from 'meilisearch';

/**
 * Tích hợp Meilisearch - Search Engine siêu tốc (Viết bằng ngôn ngữ Rust).
 * Thay vì dùng lệnh `WHERE name LIKE '%...%'` siêu chậm của MySQL,
 * hệ thống sẽ đẩy toàn bộ dữ liệu Sản phẩm thu gọn vào một "Dự Chứa" (Index) có tên `products` của Meilisearch
 * để phản hồi Suggestion Search ở Navbar chỉ trong < 50ms.
 */

// Initialize the MeiliSearch client lazily to avoid connection errors during build.
const host =
  process.env.MEILISEARCH_HOST ||
  process.env.NEXT_PUBLIC_MEILISEARCH_HOST ||
  'http://127.0.0.1:7700';
const apiKey = process.env.MEILISEARCH_MASTER_KEY;
const isBuildPhase =
  process.env.NEXT_PHASE === 'phase-production-build' ||
  process.env.npm_lifecycle_event?.startsWith('build');

if (!apiKey && process.env.NODE_ENV === 'production' && !isBuildPhase) {
  throw new Error('CRITICAL: MEILISEARCH_MASTER_KEY is required in production');
}

let _meiliClient: MeiliSearch | null = null;

export function getMeiliClient(): MeiliSearch {
  if (!_meiliClient) {
    _meiliClient = new MeiliSearch({ host, apiKey });
  }
  return _meiliClient;
}

// Cấu trúc Data của 1 Sản phẩm được lưu trong RAM của Meilisearch
export interface ProductDocument {
  id: number;
  name: string;
  slug: string;
  description: string;
  short_description: string;
  price_cache: number;
  msrp_price: number;
  current_price: number;
  image_url: string;
  category_name: string;
  category_slug?: string;
  brand_name: string;
  is_active: boolean;
  is_new_arrival: boolean;
  colors?: string[];
  sizes?: string[];
  created_at: number; // Unix timestamp for sorting
}

// Index Name
export const PRODUCT_INDEX = 'products';

// Helper to get index (and create if not exists - handled in sync script)
export const getProductIndex = () => getMeiliClient().index<ProductDocument>(PRODUCT_INDEX);

/**
 * Đồng bộ Product từ MySQL Database lên bộ nhớ Meilisearch.
 * Bao gồm tên danh mục, bảng màu sắc (Colors) và các kích cỡ (Sizes).
 */
export async function syncProductToMeilisearch(productId: number | string) {
  try {
    const { executeQuery } = await import('@/lib/db/mysql');

    // Fetch product with category and brand names
    const products = await executeQuery<any[]>(
      `
        SELECT 
            p.id, 
            p.name, 
            p.slug, 
            p.description, 
            p.short_description, 
            p.price_cache, 
            p.msrp_price, 
            p.is_new_arrival, 
            p.created_at,
            c.name as category_name,
            c.slug as category_slug,
            b.name as brand_name,
            (SELECT url FROM product_images WHERE product_id = p.id AND is_main = 1 LIMIT 1) as main_image,
            (SELECT url FROM product_images WHERE product_id = p.id LIMIT 1) as fallback_image
        FROM products p
        LEFT JOIN categories c ON p.category_id = c.id
        LEFT JOIN brands b ON p.brand_id = b.id
        WHERE p.id = ? AND p.deleted_at IS NULL AND p.is_active = 1
      `,
      [productId]
    );

    if (products.length === 0) {
      await deleteProductFromMeilisearch(productId);
      return;
    }

    const p = products[0];
    const price = Number(p.price_cache);

    // Fetch Colors
    const colorRows = await executeQuery<any[]>(
      `SELECT color_name FROM product_colors WHERE product_id = ? ORDER BY position ASC`,
      [productId]
    ).catch(() => []);
    const colors = colorRows.map((c) => c.color_name).filter(Boolean);

    // Fetch Sizes
    const variantRows = await executeQuery<any[]>(
      `SELECT size FROM product_variants WHERE product_id = ? AND deleted_at IS NULL`,
      [productId]
    ).catch(() => []);
    const sizes = Array.from(new Set(variantRows.map((v) => v.size).filter(Boolean)));

    const document: ProductDocument = {
      id: p.id,
      name: p.name,
      slug: p.slug,
      description: p.description || '',
      short_description: p.short_description || '',
      price_cache: Number(p.price_cache),
      msrp_price: Number(p.msrp_price || 0),
      current_price: price,
      image_url: p.main_image || p.fallback_image || '',
      category_name: p.category_name || 'Uncategorized',
      category_slug: p.category_slug || '',
      brand_name: p.brand_name || 'No Brand',
      is_active: true,
      is_new_arrival: !!p.is_new_arrival,
      colors: colors.length > 0 ? colors : undefined,
      sizes: sizes.length > 0 ? sizes : undefined,
      created_at: new Date(p.created_at).getTime(),
    };

    const index = getProductIndex();
    await index.addDocuments([document]);
  } catch (error) {
    console.error(`Meilisearch: Failed to sync product ${productId}:`, error);
  }
}

/**
 * Deletes a product from Meilisearch
 */
export async function deleteProductFromMeilisearch(productId: number | string) {
  try {
    const index = getProductIndex();
    await index.deleteDocument(productId);
  } catch (error) {
    console.error(`Meilisearch: Failed to delete product ${productId}:`, error);
  }
}
