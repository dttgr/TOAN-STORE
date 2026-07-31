'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { formatDate } from '@/lib/utils/date-utils';
import NewsComments from '@/components/news/NewsComments';
import { Facebook, Twitter, Link2, Check } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useLanguage } from '@/contexts/LanguageContext';

export interface NewsDetail {
  id: number;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  imageUrl: string;
  category: string;
  authorId: number | null;
  authorName: string;
  publishedAt: string;
  views: number;
}

function SafeImage({ src, alt, className }: { src: string; alt: string; className?: string }) {
  const [error, setError] = useState(false);

  const isUrlValid =
    src && (src.startsWith('/') || src.startsWith('http') || src.startsWith('blob:'));

  if (error || !isUrlValid) {
    return (
      <div className="absolute inset-0 w-full h-full bg-gray-100 flex flex-col items-center justify-center text-zinc-400">
        <svg
          className="w-16 h-16 mb-2 opacity-30"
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
        <span className="text-xs font-bold uppercase tracking-wider">No Image Available</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      onError={() => setError(true)}
      className={className || 'absolute inset-0 w-full h-full object-cover'}
    />
  );
}

export default function NewsDetailClient({ news }: { news: NewsDetail }) {
  const { language } = useLanguage();
  const isEn = language === 'en';
  const [copied, setCopied] = useState(false);
  const [views, setViews] = useState(news.views);

  const shareOnFacebook = () => {
    if (typeof window !== 'undefined') {
      window.open(
        `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(window.location.href)}`,
        '_blank',
        'noopener,noreferrer'
      );
    }
  };

  const shareOnTwitter = () => {
    if (typeof window !== 'undefined') {
      window.open(
        `https://twitter.com/intent/tweet?url=${encodeURIComponent(window.location.href)}&text=${encodeURIComponent(news.title)}`,
        '_blank',
        'noopener,noreferrer'
      );
    }
  };

  const copyToClipboard = async () => {
    if (typeof window !== 'undefined') {
      try {
        await navigator.clipboard.writeText(window.location.href);
        setCopied(true);
        toast.success(isEn ? 'Copied link to clipboard!' : 'Đã sao chép liên kết chia sẻ!');
        setTimeout(() => setCopied(false), 2000);
      } catch (err) {
        console.error('Failed to copy: ', err);
        toast.error(isEn ? 'Failed to copy link' : 'Không thể sao chép liên kết');
      }
    }
  };

  // Tracking view increment once on load
  useEffect(() => {
    let active = true;
    const incrementView = async () => {
      try {
        const response = await fetch(`/api/news/${news.slug}`, { method: 'POST' });
        if (response.ok) {
          const data = await response.json();
          if (data.success && active) {
            setViews(Number(data.data?.views || views + 1));
          }
        }
      } catch (err) {
        console.error('Failed to increment view:', err);
      }
    };
    incrementView();
    return () => {
      active = false;
    };
  }, [news.slug]);

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="toan-container py-12">
        <div className="max-w-4xl mx-auto">
          {/* Breadcrumb */}
          <div className="mb-6">
            <Link href="/news" className="text-gray-600 hover:text-black">
              ← {isEn ? 'Back to news' : 'Quay lại tin tức'}
            </Link>
          </div>

          {/* Article */}
          <article className="bg-white rounded-lg shadow-sm overflow-hidden">
            {/* Header Image */}
            {news.imageUrl && (
              <div className="relative h-96">
                <SafeImage
                  src={news.imageUrl}
                  alt={news.title}
                  className="absolute inset-0 w-full h-full object-cover"
                />
              </div>
            )}

            <div className="p-8 md:p-12">
              {/* Category Badge */}
              {news.category && (
                <span className="inline-block px-3 py-1 bg-black text-white text-sm rounded mb-4">
                  {news.category}
                </span>
              )}

              {/* Title */}
              <h1 className="text-4xl font-bold mb-4">{news.title}</h1>

              {/* Meta */}
              <div className="flex items-center gap-4 text-sm text-gray-600 mb-6 pb-6 border-b">
                {news.authorName && (
                  <span>
                    {isEn ? 'Author' : 'Tác giả'}:{' '}
                    {news.authorId ? (
                      <Link
                        href={`/news/author/${news.authorId}`}
                        className="font-medium text-black hover:underline"
                      >
                        {news.authorName}
                      </Link>
                    ) : (
                      news.authorName
                    )}
                  </span>
                )}
                <span>•</span>
                <span>{formatDate(news.publishedAt)}</span>
                <span>•</span>
                <span>
                  {views} {isEn ? 'views' : 'lượt xem'}
                </span>
              </div>

              {/* Excerpt */}
              {news.excerpt && (
                <p className="text-xl text-gray-700 leading-relaxed mb-8 font-helvetica-medium">
                  {news.excerpt}
                </p>
              )}

              {/* Content */}
              <div
                className="prose prose-lg max-w-none"
                style={{
                  whiteSpace: 'pre-wrap',
                  lineHeight: '1.8',
                }}
              >
                {news.content}
              </div>

              {/* Share Buttons */}
              <div className="mt-12 pt-8 border-t border-gray-100">
                <p className="text-sm font-semibold text-zinc-700 mb-4 flex items-center gap-1.5">
                  {isEn ? 'Share article:' : 'Chia sẻ bài viết:'}
                </p>
                <div className="flex flex-wrap gap-3">
                  <button
                    onClick={shareOnFacebook}
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#1877F2] text-white hover:bg-[#166FE5] shadow-sm hover:shadow-md transition-all duration-300 rounded-xl text-sm font-semibold hover:-translate-y-0.5 active:translate-y-0"
                  >
                    <Facebook className="w-4 h-4 fill-white stroke-none" />
                    Facebook
                  </button>
                  <button
                    onClick={shareOnTwitter}
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-black text-white hover:bg-zinc-800 shadow-sm hover:shadow-md transition-all duration-300 rounded-xl text-sm font-semibold hover:-translate-y-0.5 active:translate-y-0"
                  >
                    <Twitter className="w-4 h-4 fill-white stroke-none" />
                    Twitter (X)
                  </button>
                  <button
                    onClick={copyToClipboard}
                    className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 transition-all duration-300 rounded-xl text-sm font-semibold hover:-translate-y-0.5 active:translate-y-0 ${
                      copied
                        ? 'bg-emerald-500 text-white shadow-emerald-100 shadow-lg'
                        : 'bg-zinc-100 text-zinc-800 hover:bg-zinc-200 border border-zinc-200/60 shadow-sm hover:shadow-md'
                    }`}
                  >
                    {copied ? (
                      <>
                        <Check className="w-4.5 h-4.5" />
                        {isEn ? 'Copied' : 'Đã sao chép'}
                      </>
                    ) : (
                      <>
                        <Link2 className="w-4.5 h-4.5" />
                        {isEn ? 'Copy link' : 'Sao chép Link'}
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </article>

          {/* News Comments Section */}
          <NewsComments slug={news.slug} />

          {/* Back to News */}
          <div className="mt-8 text-center">
            <Link
              href="/news"
              className="inline-block px-6 py-3 bg-black text-white rounded-lg hover:bg-gray-800 transition"
            >
              {isEn ? 'View more news' : 'Xem thêm tin tức khác'}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
