import { MetadataRoute } from 'next';
import { executeQuery } from '@/lib/db/mysql';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const rawBaseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
  const baseUrl = rawBaseUrl.replace(/\/$/, '');
  const now = new Date();

  // 1. Static Core Pages
  const staticPages: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      lastModified: now,
      changeFrequency: 'daily',
      priority: 1.0,
    },
    {
      url: `${baseUrl}/products`,
      lastModified: now,
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/vouchers`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/size-charts`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${baseUrl}/stores`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${baseUrl}/help/contact`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.6,
    },
    {
      url: `${baseUrl}/help/shipping-policy`,
      lastModified: now,
      changeFrequency: 'yearly',
      priority: 0.4,
    },
    {
      url: `${baseUrl}/help/return-policy`,
      lastModified: now,
      changeFrequency: 'yearly',
      priority: 0.4,
    },
    {
      url: `${baseUrl}/help/privacy-policy`,
      lastModified: now,
      changeFrequency: 'yearly',
      priority: 0.4,
    },
    {
      url: `${baseUrl}/help/terms`,
      lastModified: now,
      changeFrequency: 'yearly',
      priority: 0.4,
    },
  ];

  // 2. Dynamic Product Pages
  let productPages: MetadataRoute.Sitemap = [];
  try {
    const products = (await executeQuery(
      `SELECT slug, updated_at FROM products WHERE is_active = 1 AND deleted_at IS NULL ORDER BY updated_at DESC LIMIT 5000`
    )) as { slug: string; updated_at: string | Date }[];

    productPages = products.map((p) => ({
      url: `${baseUrl}/products/${p.slug}`,
      lastModified: p.updated_at ? new Date(p.updated_at) : now,
      changeFrequency: 'daily',
      priority: 0.9,
    }));
  } catch (error) {
    console.error('[SITEMAP_ERROR] Failed to fetch products for sitemap:', error);
  }

  // 3. Dynamic Category Pages
  let categoryPages: MetadataRoute.Sitemap = [];
  try {
    const categories = (await executeQuery(
      `SELECT slug, updated_at FROM categories WHERE is_active = 1 AND deleted_at IS NULL ORDER BY name ASC`
    )) as { slug: string; updated_at?: string | Date }[];

    categoryPages = categories.map((c) => ({
      url: `${baseUrl}/category/${c.slug}`,
      lastModified: c.updated_at ? new Date(c.updated_at) : now,
      changeFrequency: 'weekly',
      priority: 0.8,
    }));
  } catch (error) {
    console.error('[SITEMAP_ERROR] Failed to fetch categories for sitemap:', error);
  }

  // 4. Dynamic News / Articles Pages
  let newsPages: MetadataRoute.Sitemap = [];
  try {
    const news = (await executeQuery(
      `SELECT slug, updated_at FROM news WHERE is_published = 1 AND deleted_at IS NULL ORDER BY published_at DESC LIMIT 1000`
    )) as { slug: string; updated_at?: string | Date }[];

    newsPages = news.map((n) => ({
      url: `${baseUrl}/news/${n.slug}`,
      lastModified: n.updated_at ? new Date(n.updated_at) : now,
      changeFrequency: 'weekly',
      priority: 0.7,
    }));
  } catch (error) {
    console.error('[SITEMAP_ERROR] Failed to fetch news for sitemap:', error);
  }

  return [...staticPages, ...categoryPages, ...productPages, ...newsPages];
}
