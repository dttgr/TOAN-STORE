import { Metadata, ResolvingMetadata } from 'next';
import { db } from '@/lib/db/drizzle';
import { news as newsTable, adminUsers } from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';
import { notFound } from 'next/navigation';
import NewsDetailClient, { NewsDetail } from './NewsDetailClient';

interface Props {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

async function getArticleBySlug(slug: string): Promise<NewsDetail | null> {
  try {
    const result = await db
      .select({
        id: newsTable.id,
        title: newsTable.title,
        slug: newsTable.slug,
        excerpt: newsTable.excerpt,
        content: newsTable.content,
        imageUrl: newsTable.imageUrl,
        category: newsTable.category,
        authorId: newsTable.authorId,
        authorName: adminUsers.fullName,
        publishedAt: newsTable.publishedAt,
        views: newsTable.views,
      })
      .from(newsTable)
      .leftJoin(adminUsers, eq(newsTable.authorId, adminUsers.id))
      .where(and(eq(newsTable.slug, slug), eq(newsTable.isPublished, 1)))
      .limit(1);

    if (result.length === 0) return null;

    const item = result[0];
    return {
      id: Number(item.id),
      title: item.title || '',
      slug: item.slug || '',
      excerpt: item.excerpt || '',
      content: item.content || '',
      imageUrl: item.imageUrl || '',
      category: item.category || '',
      authorId: item.authorId ?? null,
      authorName: item.authorName || '',
      publishedAt: item.publishedAt
        ? new Date(item.publishedAt).toISOString()
        : new Date().toISOString(),
      views: Number(item.views || 0),
    };
  } catch (error) {
    console.error('Error fetching news in Server Component:', error);
    return null;
  }
}

export async function generateMetadata(
  { params, searchParams }: Props,
  parent: ResolvingMetadata
): Promise<Metadata> {
  const { slug } = await params;
  const news = await getArticleBySlug(slug);

  if (!news) {
    return {
      title: 'Article Not Found | TOAN Store',
    };
  }

  const title = `${news.title} | Tin tức | TOAN Store`;
  const description =
    news.excerpt || news.content.substring(0, 160) || `Đọc bài viết ${news.title} tại TOAN Store.`;
  const imageUrl = news.imageUrl || '/og-image.jpg';
  const canonicalUrl = `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/news/${slug}`;

  return {
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      images: [
        {
          url: imageUrl,
          alt: news.title,
        },
      ],
      type: 'article',
      publishedTime: news.publishedAt,
      authors: news.authorName ? [news.authorName] : undefined,
    },
  };
}

export default async function NewsDetailPage({ params }: Props) {
  const { slug } = await params;
  const news = await getArticleBySlug(slug);

  if (!news) {
    return notFound();
  }

  // Schema.org Structured Data
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'NewsArticle',
        headline: news.title,
        image: news.imageUrl
          ? [news.imageUrl]
          : [`${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/og-image.jpg`],
        datePublished: news.publishedAt,
        dateModified: news.publishedAt,
        author: {
          '@type': 'Person',
          name: news.authorName || 'TOAN Store Editor',
        },
        publisher: {
          '@type': 'Organization',
          name: 'TOAN Store',
          logo: {
            '@type': 'ImageObject',
            url: `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/logo.png`,
          },
        },
        description: news.excerpt || news.content.substring(0, 160),
      },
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
            name: 'News',
            item: `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/news`,
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: news.title,
            item: `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/news/${slug}`,
          },
        ],
      },
    ],
  };

  const safeJsonLd = JSON.stringify(jsonLd).replace(/</g, '\\u003c');

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd }} />
      <NewsDetailClient news={news} />
    </>
  );
}
