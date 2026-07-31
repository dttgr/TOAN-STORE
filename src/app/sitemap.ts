import { MetadataRoute } from 'next';
import { db } from '@/lib/db/drizzle';
import {
  products as productsTable,
  categories as categoriesTable,
  news as newsTable,
} from '@/lib/db/schema';
import { eq, and, isNull } from 'drizzle-orm';

export const dynamic = 'force-dynamic';
export const revalidate = 86400; // Cache sitemap for 24 hours

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const rawBaseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
  const baseUrl = rawBaseUrl.replace(/\/$/, '');

  // Fetch all active products
  let products: any[] = [];
  try {
    products = await db
      .select({
        id: productsTable.id,
        slug: productsTable.slug,
        updatedAt: productsTable.updatedAt,
      })
      .from(productsTable)
      .where(and(eq(productsTable.isActive, 1), isNull(productsTable.deletedAt)));
  } catch (error) {
    console.error('Sitemap Products Error:', error);
  }

  // Fetch all active categories
  let categories: any[] = [];
  try {
    categories = await db
      .select({
        slug: categoriesTable.slug,
        updatedAt: categoriesTable.updatedAt,
      })
      .from(categoriesTable)
      .where(and(eq(categoriesTable.isActive, 1), isNull(categoriesTable.deletedAt)));
  } catch (error) {
    console.error('Sitemap Categories Error:', error);
  }

  // Fetch all active news articles
  let news: any[] = [];
  try {
    news = await db
      .select({
        slug: newsTable.slug,
        updatedAt: newsTable.updatedAt,
      })
      .from(newsTable)
      .where(eq(newsTable.isPublished, 1));
  } catch (error) {
    console.error('Sitemap News Error:', error);
  }

  const productEntries: MetadataRoute.Sitemap = products.map((product) => ({
    url: `${baseUrl}/products/${product.slug || product.id}`,
    lastModified: product.updatedAt ? new Date(product.updatedAt) : new Date(),
    changeFrequency: 'weekly',
    priority: 0.7,
  }));

  const categoryEntries: MetadataRoute.Sitemap = categories.map((category) => ({
    url: `${baseUrl}/category/${category.slug}`,
    lastModified: category.updatedAt ? new Date(category.updatedAt) : new Date(),
    changeFrequency: 'monthly',
    priority: 0.8,
  }));

  const newsEntries: MetadataRoute.Sitemap = news.map((item) => ({
    url: `${baseUrl}/news/${item.slug}`,
    lastModified: item.updatedAt ? new Date(item.updatedAt) : new Date(),
    changeFrequency: 'weekly',
    priority: 0.6,
  }));

  const staticLandingRoutes = [
    '',
    '/men',
    '/women',
    '/kids',
    '/shoes',
    '/clothing',
    '/categories',
    '/flash-sales',
    '/about',
    '/help',
    '/careers',
    '/investors',
    '/sustainability',
    '/privacy-policy',
    '/terms',
  ];

  const staticEntries: MetadataRoute.Sitemap = staticLandingRoutes.map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date(),
    changeFrequency: route === '' ? 'daily' : 'weekly',
    priority: route === '' ? 1.0 : 0.8,
  }));

  return [...staticEntries, ...categoryEntries, ...productEntries, ...newsEntries];
}
