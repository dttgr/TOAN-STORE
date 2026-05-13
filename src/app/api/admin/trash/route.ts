import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { categories as categoriesSchema, products as productsSchema } from '@/lib/db/schema';
import { sql, isNotNull } from 'drizzle-orm';
import { checkAdminAuth } from '@/lib/auth/auth';

export async function GET(request: NextRequest) {
  try {
    const admin = await checkAdminAuth();
    if (!admin)
      return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });

    const searchParams = request.nextUrl.searchParams;
    const type = searchParams.get('type') || 'categories';

    let data: any[] = [];

    if (type === 'categories') {
      data = await db.select().from(categoriesSchema).where(isNotNull(categoriesSchema.deletedAt));
    } else if (type === 'products') {
      // Assuming products also has deletedAt
      data = await db.select().from(productsSchema).where(isNotNull(productsSchema.deletedAt));
    }

    return NextResponse.json({ success: true, data });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
