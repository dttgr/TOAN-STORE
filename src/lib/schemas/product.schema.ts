/**
 * Product Schemas — Zod validation cho các API sản phẩm (Admin)
 */
import { z } from 'zod';

// ── Tạo / Cập nhật sản phẩm ───────────────────────────────────────────────────
export const CreateProductSchema = z.object({
  name: z.string().min(3, 'Tên sản phẩm phải có ít nhất 3 ký tự').max(500),
  slug: z
    .string()
    .regex(/^[a-z0-9-]+$/, 'Slug chỉ được chứa chữ thường, số và dấu gạch ngang')
    .max(512)
    .optional(),
  shortDescription: z.string().max(1000).optional(),
  description: z.string().max(50000).optional(),
  brandId: z.number().int().positive().optional().nullable(),
  categoryId: z.number().int().positive().optional().nullable(),
  collectionId: z.number().int().positive().optional().nullable(),
  sportId: z.number().int().positive().optional().nullable(),
  sku: z.string().max(100).optional(),
  priceCache: z.number().nonnegative('Giá không được âm').max(999999999, 'Giá quá lớn').optional(),
  msrpPrice: z.number().nonnegative().optional().nullable(),
  costPrice: z.number().nonnegative().optional(),
  isActive: z.boolean().optional().default(true),
  isFeatured: z.boolean().optional().default(false),
  isNewArrival: z.boolean().optional().default(false),
  metaTitle: z.string().max(255).optional(),
  metaDescription: z.string().max(500).optional(),
  genderCategories: z.array(z.enum(['men', 'women', 'kids', 'unisex'])).optional(),
});

export type CreateProductInput = z.infer<typeof CreateProductSchema>;

// ── Cập nhật sản phẩm (Partial) ──────────────────────────────────────────────
export const UpdateProductSchema = CreateProductSchema.partial();
export type UpdateProductInput = z.infer<typeof UpdateProductSchema>;

// ── Biến thể sản phẩm ────────────────────────────────────────────────────────
export const ProductVariantSchema = z.object({
  sku: z.string().max(200).optional(),
  size: z.string().max(20).optional(),
  colorId: z.number().int().positive().optional().nullable(),
  price: z.number().nonnegative('Giá biến thể không được âm').max(999999999),
  weight: z.number().nonnegative().optional(),
  height: z.number().nonnegative().optional(),
  width: z.number().nonnegative().optional(),
  depth: z.number().nonnegative().optional(),
  attributes: z.record(z.string(), z.string()).optional(), // JSON flexible attributes
  barcode: z.string().max(100).optional(),
});

export type ProductVariantInput = z.infer<typeof ProductVariantSchema>;

// ── Tìm kiếm sản phẩm ────────────────────────────────────────────────────────
export const ProductSearchQuerySchema = z.object({
  q: z.string().max(200).optional(),
  category: z.string().max(100).optional(),
  brand: z.string().max(100).optional(),
  minPrice: z.coerce.number().nonnegative().optional(),
  maxPrice: z.coerce.number().nonnegative().optional(),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
  sortBy: z.enum(['price_asc', 'price_desc', 'newest', 'popular', 'rating']).optional(),
});

export type ProductSearchQuery = z.infer<typeof ProductSearchQuerySchema>;
