import { db } from '../drizzle';
import { bulkDiscounts, categories } from '../schema';
import { eq, desc } from 'drizzle-orm';
import { parseVietnamDateTime } from '@/lib/utils/date-utils';

export async function getBulkDiscounts() {
  return await db
    .select({
      id: bulkDiscounts.id,
      name: bulkDiscounts.name,
      discountPercentage: bulkDiscounts.discountPercentage,
      categoryId: bulkDiscounts.categoryId,
      categoryName: categories.name,
      startTime: bulkDiscounts.startTime,
      endTime: bulkDiscounts.endTime,
      isActive: bulkDiscounts.isActive,
    })
    .from(bulkDiscounts)
    .leftJoin(categories, eq(bulkDiscounts.categoryId, categories.id))
    .orderBy(desc(bulkDiscounts.createdAt));
}

export async function createBulkDiscount(data: {
  name: string;
  discountPercentage: number;
  categoryId?: number | null;
  startTime: string | Date;
  endTime: string | Date;
}) {
  const startTime = parseVietnamDateTime(data.startTime) || new Date();
  const endTime = parseVietnamDateTime(data.endTime) || new Date();

  const [result] = await db.insert(bulkDiscounts).values({
    name: data.name,
    discountPercentage: data.discountPercentage,
    categoryId: data.categoryId || null,
    startTime: startTime,
    endTime: endTime,
    isActive: 1,
  });
  return result.insertId;
}

export async function updateBulkDiscount(
  id: number,
  data: {
    name?: string;
    discountPercentage?: number;
    categoryId?: number | null;
    startTime?: string | Date;
    endTime?: string | Date;
  }
) {
  const updateData: any = {};
  if (data.name !== undefined) updateData.name = data.name;
  if (data.discountPercentage !== undefined)
    updateData.discountPercentage = data.discountPercentage;
  if (data.categoryId !== undefined) updateData.categoryId = data.categoryId || null;
  if (data.startTime !== undefined) {
    updateData.startTime = parseVietnamDateTime(data.startTime) || new Date();
  }
  if (data.endTime !== undefined) {
    updateData.endTime = parseVietnamDateTime(data.endTime) || new Date();
  }

  await db.update(bulkDiscounts).set(updateData).where(eq(bulkDiscounts.id, id));
}

export async function deleteBulkDiscount(id: number) {
  await db.delete(bulkDiscounts).where(eq(bulkDiscounts.id, id));
}

export async function toggleBulkDiscount(id: number, isActive: number) {
  await db.update(bulkDiscounts).set({ isActive }).where(eq(bulkDiscounts.id, id));
}
