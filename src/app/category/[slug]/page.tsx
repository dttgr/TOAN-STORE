import { Metadata, ResolvingMetadata } from 'next';
import { executeQuery } from '@/lib/db/mysql';
import ProductsGrid from '@/components/ui/products/ProductsGrid';
import { notFound } from 'next/navigation';

interface Props {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export async function generateMetadata(
  { params, searchParams }: Props,
  parent: ResolvingMetadata
): Promise<Metadata> {
  const slug = (await params).slug;

  // fetch data
  const categories = (await executeQuery(
    'SELECT id, name, description FROM categories WHERE slug = ?',
    [slug]
  )) as any[];

  if (categories.length === 0) {
    return {
      title: 'Category Not Found | TOAN Store',
    };
  }

  const category = categories[0];

  // Fetch Dynamic SEO Metadata
  const { getSeoMetadata } = await import('@/lib/db/repositories/seo');
  const dynamicSeo = await getSeoMetadata('category', category.id);

  const title = dynamicSeo?.title || `${category.name} | TOAN Store`;
  const description =
    dynamicSeo?.description ||
    category.description ||
    `Mua sắm sản phẩm ${category.name} tại TOAN Store.`;
  const canonicalUrl =
    dynamicSeo?.canonicalUrl ||
    `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/category/${slug}`;
  const ogImageUrl = dynamicSeo?.ogImageUrl || '/og-image.jpg';

  return {
    title,
    description,
    keywords: dynamicSeo?.keywords,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      images: [
        {
          url: ogImageUrl,
          alt: category.name,
        },
      ],
      type: 'website',
    },
  };
}

export default async function CategoryPage({ params }: Props) {
  const { slug } = await params;

  // Verify category existence
  const categories = (await executeQuery(
    'SELECT id, name, description FROM categories WHERE slug = ?',
    [slug]
  )) as any[];

  if (categories.length === 0) {
    return notFound();
  }

  const category = categories[0];

  // Schema.org Structured Data
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: category.name,
            item: `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/category/${slug}`,
          },
        ],
      },
    ],
  };
  const safeJsonLd = JSON.stringify(jsonLd).replace(/</g, '\\u003c');

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd }} />
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">{category.name}</h1>
        <p className="text-gray-600">
          {category.description || `Tất cả sản phẩm thuộc danh mục ${category.name}`}
        </p>
      </div>

      <ProductsGrid title={`Sản phẩm: ${category.name}`} filterParams={{ category: slug }} />
    </div>
  );
}
