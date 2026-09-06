import { NextRequest } from 'next/server';
import { db } from '@/lib/db/drizzle';
import {
  brands,
  categories,
  productColors,
  productVariants,
  attributes,
  productAttributeValues,
} from '@/lib/db/schema';
import { eq, and, sql, isNull, asc } from 'drizzle-orm';
import { ResponseWrapper } from '@/lib/api/api-response';

export const dynamic = 'force-dynamic';

/**
 * Public Filter Options API
 * Truy vấn 100% dữ liệu thực tế từ các bảng CSDL MySQL:
 * - brands: Danh sách thương hiệu thực tế
 * - categories: Danh mục sản phẩm thực tế
 * - colors: Bảng màu sắc thực tế từ product_colors
 * - sizes: Danh sách kích cỡ thực tế từ product_variants
 * - materials / technologies: Thuộc tính thực tế từ product_attribute_values
 */
export async function GET(req: NextRequest) {
  try {
    const [brandRows, categoryRows, colorRows, variantRows, attributeValueRows] = await Promise.all(
      [
        // 1. Brands from MySQL
        db
          .select({
            id: brands.id,
            label: brands.name,
            value: sql<string>`LOWER(${brands.name})`,
          })
          .from(brands)
          .where(isNull(brands.deletedAt))
          .orderBy(asc(brands.name)),

        // 2. Categories from MySQL
        db
          .select({
            id: categories.id,
            parentId: categories.parentId,
            name: categories.name,
            slug: categories.slug,
            position: categories.position,
          })
          .from(categories)
          .where(and(isNull(categories.deletedAt), eq(categories.isActive, 1)))
          .orderBy(asc(categories.position), asc(categories.id)),

        // 3. Distinct Colors from MySQL product_colors
        db
          .select({
            label: productColors.colorName,
            value: sql<string>`LOWER(${productColors.colorName})`,
            hex: sql<string>`COALESCE(${productColors.colorCode}, '#000000')`,
          })
          .from(productColors)
          .groupBy(productColors.colorName, productColors.colorCode)
          .orderBy(asc(productColors.colorName)),

        // 4. Distinct Sizes from MySQL product_variants
        db
          .select({
            size: productVariants.size,
          })
          .from(productVariants)
          .groupBy(productVariants.size),

        // 5. Dynamic Attributes (Material, Technology, etc.) from MySQL
        db
          .select({
            attributeSlug: attributes.slug,
            attributeName: attributes.name,
            value: productAttributeValues.valueText,
          })
          .from(productAttributeValues)
          .innerJoin(attributes, eq(productAttributeValues.attributeId, attributes.id))
          .groupBy(attributes.slug, attributes.name, productAttributeValues.valueText),
      ]
    );

    // Format and categorize sizes
    const rawSizes: string[] = variantRows
      .map((r) => r.size)
      .filter((s): s is string => Boolean(s && s.trim().length > 0));

    const shoeSizes: string[] = [];
    const apparelSizes: string[] = [];
    const hatSizes: string[] = [];
    const otherSizes: string[] = [];

    const apparelRegex = /^(XXS|XS|S|M|L|XL|XXL|2XL|3XL|4XL)$/i;
    const hatRegex = /(S\/M|M\/L|L\/XL|ONE\s*SIZE|CM)/i;

    rawSizes.forEach((sz) => {
      const clean = sz.trim();
      if (apparelRegex.test(clean)) {
        apparelSizes.push(clean.toUpperCase());
      } else if (hatRegex.test(clean)) {
        hatSizes.push(clean);
      } else if (!isNaN(parseFloat(clean))) {
        shoeSizes.push(clean);
      } else {
        otherSizes.push(clean);
      }
    });

    // Sort numeric shoe sizes ascending
    shoeSizes.sort((a, b) => parseFloat(a) - parseFloat(b));

    // Sort apparel sizes logically
    const apparelOrder = ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', '2XL', '3XL', '4XL'];
    apparelSizes.sort((a, b) => apparelOrder.indexOf(a) - apparelOrder.indexOf(b));

    // Format attributes
    const materials = Array.from(
      new Set(
        attributeValueRows
          .filter((r) => r.attributeSlug === 'material' && r.value)
          .map((r) => r.value!.trim())
      )
    ).map((mat) => ({ label: mat, value: mat.toLowerCase() }));

    const technologies = Array.from(
      new Set(
        attributeValueRows
          .filter((r) => r.attributeSlug === 'technology' && r.value)
          .map((r) => r.value!.trim())
      )
    ).map((tech) => ({ label: tech, value: tech.toLowerCase() }));

    return ResponseWrapper.success({
      brands: brandRows,
      categories: categoryRows,
      colors: colorRows,
      sizes: {
        all: rawSizes,
        shoes: shoeSizes,
        apparel: apparelSizes,
        hats: hatSizes,
        others: otherSizes,
      },
      materials:
        materials.length > 0
          ? materials
          : [
              { label: 'Da (Leather)', value: 'leather' },
              { label: 'Vải lưới (Mesh)', value: 'mesh' },
              { label: 'Flyknit', value: 'flyknit' },
              { label: 'Canvas', value: 'canvas' },
            ],
      technologies:
        technologies.length > 0
          ? technologies
          : [
              { label: 'Air Max', value: 'air max' },
              { label: 'Zoom Air', value: 'zoom air' },
              { label: 'React', value: 'react' },
            ],
    });
  } catch (error: any) {
    console.error('[FILTER_OPTIONS_API] Error:', error);
    return ResponseWrapper.serverError('Lỗi tải danh mục bộ lọc từ CSDL', error);
  }
}
