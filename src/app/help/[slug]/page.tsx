import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { db } from '@/lib/db/drizzle';
import { pages } from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';
import { cookies } from 'next/headers';
import { dictionary } from '@/lib/utils/dictionary';

import SafeHtml from '@/components/ui/SafeHtml';

interface PageProps {
  params: Promise<{
    slug: string;
  }>;
}

export async function generateMetadata({ params }: PageProps) {
  const { slug } = await params;
  const cookieStore = await cookies();
  const lang = (cookieStore.get('language')?.value || 'vi') as 'vi' | 'en';

  try {
    const [page] = await db
      .select()
      .from(pages)
      .where(and(eq(pages.slug, slug), eq(pages.isActive, 1)))
      .limit(1);

    if (!page) {
      return {
        title: lang === 'en' ? 'Page not found | TOAN Store' : 'Không tìm thấy trang | TOAN Store',
      };
    }

    let displayTitle = page.title;
    if (lang === 'en') {
      const t = dictionary[lang];
      const enPage = (t.helpPages as Record<string, { title?: string; content?: string }>)?.[slug];
      if (enPage && enPage.title) {
        displayTitle = enPage.title;
      }
    }

    return {
      title:
        lang === 'en'
          ? `${displayTitle} | TOAN Store`
          : page.metaTitle || `${page.title} | TOAN Store`,
      description: page.metaDescription || '',
    };
  } catch (error) {
    console.error('Error generating metadata:', error);
    return {
      title: lang === 'en' ? 'Help Page | TOAN Store' : 'Trang Trợ Giúp | TOAN Store',
    };
  }
}

export default async function DynamicHelpPage({ params }: PageProps) {
  const { slug } = await params;
  const cookieStore = await cookies();
  const lang = (cookieStore.get('language')?.value || 'vi') as 'vi' | 'en';
  const t = dictionary[lang];

  const [page] = await db
    .select()
    .from(pages)
    .where(and(eq(pages.slug, slug), eq(pages.isActive, 1)))
    .limit(1);

  if (!page) {
    notFound();
  }

  // Override content for English from dictionary if available
  let displayTitle = page.title;
  let displayContent = page.content || '';

  if (lang === 'en') {
    const enPage = (t.helpPages as Record<string, { title?: string; content?: string }>)?.[slug];
    if (enPage) {
      displayTitle = enPage.title || displayTitle;
      displayContent = enPage.content || displayContent;
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="toan-container max-w-4xl mx-auto px-4 sm:px-6">
        <div className="bg-white rounded-lg p-8 shadow-sm border border-gray-100">
          {/* Header */}
          <h1 className="text-4xl font-bold mb-6 text-gray-900 border-b pb-4">{displayTitle}</h1>

          {/* Content */}
          <SafeHtml
            html={displayContent}
            className="prose max-w-none text-gray-700 leading-relaxed space-y-6"
          />

          {/* Navigation Back */}
          <div className="mt-12 border-t pt-6">
            <Link
              href="/help"
              className="inline-flex items-center text-sm font-medium text-zinc-600 hover:text-black hover:underline gap-2 transition"
            >
              {t.help.back_to_help}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
