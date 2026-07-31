import { Suspense } from 'react';
import { Metadata, ResolvingMetadata } from 'next';
import { executeQuery } from '@/lib/db/mysql';
import ProductDetailClient from './ProductDetailClient';
import { notFound } from 'next/navigation';
import { SimilarProducts } from '@/components/product/SimilarProducts';

export const dynamic = 'force-dynamic';

interface Props {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export async function generateStaticParams() {
  if (process.env.NEXT_PHASE === 'phase-production-build') {
    return [];
  }
  try {
    const products = (await executeQuery(
      'SELECT slug FROM products WHERE is_active = 1 AND deleted_at IS NULL LIMIT 20'
    )) as any[];
    return products.map((product) => ({
      slug: product.slug,
    }));
  } catch (e) {
    return [];
  }
}

export async function generateMetadata(
  { params, searchParams }: Props,
  parent: ResolvingMetadata
): Promise<Metadata> {
  const slug = (await params).slug;

  const isNumericId = /^\d+$/.test(slug);
  const condition = isNumericId ? 'id = ?' : 'slug = ?';
  const paramValue = isNumericId ? parseInt(slug) : slug;

  // 1. Fetch default product data
  const products = (await executeQuery(
    `SELECT id, name, description, category_id, msrp_price, price_cache, (SELECT url FROM product_images WHERE product_id = products.id AND is_main = 1 LIMIT 1) as image_url FROM products WHERE ${condition}`,
    [paramValue]
  )) as any[];

  if (products.length === 0) {
    return notFound();
  }

  const product = products[0];

  // 3. Auto-redirect to Slug if accessed via ID
  if (isNumericId && product.slug) {
    const { redirect } = await import('next/navigation');
    return redirect(`/products/${product.slug}`);
  }

  const productId = product.id;

  // 2. Fetch Dynamic SEO Metadata from repository
  const { getSeoMetadata } = await import('@/lib/db/repositories/seo');
  const dynamicSeo = await getSeoMetadata('product', productId);

  // 3. Merge Metadata (Dynamic > Database > Default)
  const title = dynamicSeo?.title || `${product.name} | TOAN Store`;
  const description =
    dynamicSeo?.description ||
    (product.description
      ? product.description.substring(0, 160)
      : `Mua ${product.name} tại TOAN Store`);
  const imageUrl = dynamicSeo?.og_image_url || product.image_url || '/og-image.jpg';

  const rawBaseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
  const baseUrl = rawBaseUrl.replace(/\/$/, '');

  return {
    title,
    description,
    keywords: dynamicSeo?.keywords,
    alternates: {
      canonical: dynamicSeo?.canonical_url || `${baseUrl}/products/${product.slug || product.id}`,
    },
    openGraph: {
      title,
      description,
      images: [
        {
          url: imageUrl,
          width: 1200,
          height: 630,
          alt: product.name,
        },
      ],
      type: 'website',
    },
    other: dynamicSeo?.structured_data
      ? {
          'structured-data': JSON.stringify(dynamicSeo.structured_data),
        }
      : undefined,
  };
}

// --- Skeleton placeholders for Suspense boundaries ---
function SimilarProductsSkeleton() {
  return (
    <div className="mt-10 animate-pulse">
      <div className="h-6 w-48 bg-zinc-100 rounded-xl mb-6" />
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="space-y-3">
            <div className="aspect-square bg-zinc-100 rounded-2xl" />
            <div className="h-4 bg-zinc-100 rounded w-3/4" />
            <div className="h-4 bg-zinc-100 rounded w-1/2" />
          </div>
        ))}
      </div>
    </div>
  );
}

export default async function Page({ params }: Props) {
  const { slug } = await params;

  const isNumericId = /^\d+$/.test(slug);
  const condition = isNumericId ? 'p.id = ?' : 'p.slug = ?';
  const paramValue = isNumericId ? parseInt(slug) : slug;

  // fetch data
  const products = (await executeQuery(
    `SELECT 
      p.name, 
      p.description, 
      p.category_id, 
      p.msrp_price, 
      p.price_cache, 
      p.id,
      p.slug,
      (SELECT url FROM product_images WHERE product_id = p.id AND is_main = 1 LIMIT 1) as image_url,
      c.name as category_name,
      c.slug as category_slug
    FROM products p
    LEFT JOIN categories c ON p.category_id = c.id
    WHERE ${condition}`,
    [paramValue]
  )) as any[];

  if (products.length === 0) {
    return notFound();
  }

  const product = products[0];

  // 1. Auto-redirect to Slug if accessed via ID
  if (isNumericId && product.slug) {
    const { redirect } = await import('next/navigation');
    return redirect(`/products/${product.slug}`);
  }

  const rawBaseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
  const baseUrl = rawBaseUrl.replace(/\/$/, '');

  // Schema.org Structured Data
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Product',
        name: product.name,
        image: product.image_url
          ? product.image_url.startsWith('http')
            ? product.image_url
            : `${baseUrl}${product.image_url}`
          : `${baseUrl}/og-image.jpg`,
        description: product.description,
        sku: String(product.id),
        brand: {
          '@type': 'Brand',
          name: 'TOAN Store',
        },
        offers: {
          '@type': 'Offer',
          priceCurrency: 'VND',
          price: product.price_cache,
          itemCondition: 'https://schema.org/NewCondition',
          availability: 'https://schema.org/InStock',
          url: `${baseUrl}/products/${product.slug || product.id}`,
        },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: baseUrl,
          },
          ...(product.category_slug
            ? [
                {
                  '@type': 'ListItem',
                  position: 2,
                  name: product.category_name || 'Category',
                  item: `${baseUrl}/category/${product.category_slug}`,
                },
              ]
            : []),
          {
            '@type': 'ListItem',
            position: product.category_slug ? 3 : 2,
            name: product.name,
            item: `${baseUrl}/products/${product.slug || product.id}`,
          },
        ],
      },
    ],
  };
  const safeJsonLd = JSON.stringify(jsonLd).replace(/</g, '\\u003c');

  return (
    <div className="pb-20">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd }} />

      {/* Core product detail loads immediately */}
      <ProductDetailClient slug={slug} initialProductId={product.id} />

      {/* Deferred heavy sections via Suspense for streaming */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Suspense fallback={<SimilarProductsSkeleton />}>
          <SimilarProducts slug={slug} />
        </Suspense>
      </div>
    </div>
  );
}
