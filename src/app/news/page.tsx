'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { formatDate } from '@/lib/utils/date-utils';
import { useLanguage } from '@/contexts/LanguageContext';

interface NewsItem {
  id: number;
  title: string;
  slug: string;
  excerpt: string;
  imageUrl: string;
  category: string;
  publishedAt: string;
}

function normalizeNewsItem(item: any): NewsItem {
  return {
    id: Number(item.id),
    title: item.title || '',
    slug: item.slug || '',
    excerpt: item.excerpt || '',
    imageUrl: item.imageUrl || item.image_url || '',
    category: item.category || '',
    publishedAt: item.publishedAt || item.published_at || item.createdAt || item.created_at || '',
  };
}

function SafeImage({ src, alt, className }: { src: string; alt: string; className?: string }) {
  const [error, setError] = useState(false);

  const isUrlValid =
    src && (src.startsWith('/') || src.startsWith('http') || src.startsWith('blob:'));

  if (error || !isUrlValid) {
    return (
      <div className="w-full h-full bg-gray-100 flex flex-col items-center justify-center text-zinc-400">
        <svg
          className="w-8 h-8 mb-1 opacity-40"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.5"
            d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
          />
        </svg>
        <span className="text-[10px] font-bold uppercase tracking-wider">No Image</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      onError={() => setError(true)}
      className={
        className ||
        'w-full h-full object-cover group-hover:scale-105 transition-transform duration-500'
      }
    />
  );
}

export default function NewsPage() {
  const { language } = useLanguage();
  const isVi = language === 'vi';

  const [newsItems, setNewsItems] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState('');
  const [categories, setCategories] = useState<string[]>([]);

  const fetchNews = useCallback(
    async (category = '') => {
      try {
        setLoading(true);
        const params = new URLSearchParams({ limit: '20' });
        if (category) params.set('category', category);

        const response = await fetch(`/api/news?${params}`);
        const data = await response.json();

        if (data.success) {
          const rawNews = Array.isArray(data.data) ? data.data : data.data?.news || [];
          const items = rawNews.map(normalizeNewsItem);
          setNewsItems(items);

          // Extract unique categories on initial full load
          if (!category && categories.length === 0) {
            const categoryNames: string[] = items
              .map((n: NewsItem) => n.category)
              .filter((name: string) => Boolean(name));
            const cats: string[] = Array.from(new Set<string>(categoryNames));
            setCategories(cats);
          }
        }
      } catch (error) {
        console.error('Error fetching news:', error);
      } finally {
        setLoading(false);
      }
    },
    [categories.length]
  );

  useEffect(() => {
    fetchNews(activeCategory);
  }, [activeCategory, fetchNews]);

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="toan-container py-12">
        <div className="max-w-6xl mx-auto">
          <h1 className="text-4xl font-bold mb-4">{isVi ? 'Tin Tức' : 'News'}</h1>
          <p className="text-gray-600 mb-8">
            {isVi ? 'Cập nhật những tin tức mới nhất từ TOAN Store' : 'Latest news from TOAN Store'}
          </p>

          {/* Category Filter */}
          {categories.length > 0 && (
            <div className="flex gap-2 overflow-x-auto pb-4 mb-6 scrollbar-hide">
              <button
                onClick={() => setActiveCategory('')}
                className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all ${
                  !activeCategory
                    ? 'bg-black text-white'
                    : 'bg-white text-gray-600 border border-gray-200 hover:border-gray-400'
                }`}
              >
                {isVi ? 'Tất cả' : 'All'}
              </button>
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setActiveCategory(cat)}
                  className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all ${
                    activeCategory === cat
                      ? 'bg-black text-white'
                      : 'bg-white text-gray-600 border border-gray-200 hover:border-gray-400'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          )}

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div
                  key={i}
                  className="bg-white rounded-xl border border-gray-100 overflow-hidden shadow-sm animate-pulse"
                >
                  <div className="h-48 bg-gray-200" />
                  <div className="p-6 space-y-3">
                    <div className="h-4 bg-gray-200 rounded w-1/4" />
                    <div className="h-6 bg-gray-200 rounded w-3/4" />
                    <div className="h-4 bg-gray-200 rounded w-full" />
                    <div className="h-4 bg-gray-200 rounded w-2/3" />
                  </div>
                </div>
              ))}
            </div>
          ) : newsItems.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-gray-500">Chưa có tin tức nào</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {newsItems.map((item) => (
                <Link
                  key={item.id}
                  href={`/news/${item.slug}`}
                  className="group bg-white rounded-xl shadow-sm overflow-hidden hover:shadow-lg transition-all duration-300 flex flex-col cursor-pointer border border-gray-100 hover:border-gray-300"
                >
                  <div className="relative h-48 overflow-hidden">
                    <SafeImage src={item.imageUrl} alt={item.title} />
                    {item.category && (
                      <div className="absolute top-4 left-4">
                        <span className="bg-black text-white text-xs px-2.5 py-1 rounded-full font-medium">
                          {item.category}
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="p-6 flex-1 flex flex-col">
                    <p className="text-sm text-gray-400 mb-2 font-medium">
                      {formatDate(item.publishedAt)}
                    </p>
                    <h2 className="text-xl font-helvetica-medium mb-3 text-gray-900 group-hover:text-black transition-colors line-clamp-2">
                      {item.title}
                    </h2>
                    <p className="text-gray-600 text-sm mb-6 flex-1 line-clamp-3">{item.excerpt}</p>
                    <span className="text-black font-helvetica-medium text-sm inline-flex items-center group-hover:translate-x-1 transition-transform">
                      {isVi ? 'Đọc thêm' : 'Read more'} →
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
