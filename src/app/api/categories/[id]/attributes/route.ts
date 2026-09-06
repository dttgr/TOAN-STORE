import { NextRequest } from 'next/server';
import { CategoryAttributesRepository } from '@/lib/db/repositories/categoryAttributes';
import { db } from '@/lib/db/drizzle';
import { categories } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { ResponseWrapper } from '@/lib/api/api-response';

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const categoryId = parseInt(id, 10);

    if (isNaN(categoryId)) {
      return ResponseWrapper.error('ID danh mục không hợp lệ', 400);
    }

    const [category] = await db
      .select({ name: categories.name, slug: categories.slug })
      .from(categories)
      .where(eq(categories.id, categoryId))
      .limit(1);

    const customAttributes = await CategoryAttributesRepository.getByCategoryId(categoryId);
    const preset = CategoryAttributesRepository.detectCategoryPreset(
      category ? `${category.name} ${category.slug}` : ''
    );

    return ResponseWrapper.success(
      {
        categoryId,
        categoryName: category?.name,
        preset,
        customAttributes,
      },
      'Lấy danh sách thuộc tính danh mục thành công'
    );
  } catch (error) {
    console.error('[CATEGORY_ATTRIBUTES_GET] Error:', error);
    return ResponseWrapper.serverError('Lỗi khi lấy thuộc tính danh mục', error);
  }
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const categoryId = parseInt(id, 10);

    if (isNaN(categoryId)) {
      return ResponseWrapper.error('ID danh mục không hợp lệ', 400);
    }

    const body = await req.json();
    const { name, type, isFilterable, isRequired, options } = body;

    if (!name) {
      return ResponseWrapper.error('Tên thuộc tính không được để trống', 400);
    }

    const attributeId = await CategoryAttributesRepository.addAttribute({
      categoryId,
      name,
      type,
      isFilterable,
      isRequired,
      options,
    });

    return ResponseWrapper.success({ id: attributeId }, 'Thêm thuộc tính danh mục thành công');
  } catch (error) {
    console.error('[CATEGORY_ATTRIBUTES_POST] Error:', error);
    return ResponseWrapper.serverError('Lỗi khi tạo thuộc tính danh mục', error);
  }
}
