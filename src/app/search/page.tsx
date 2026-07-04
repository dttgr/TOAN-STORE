'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import ProductCard from '@/components/ui/products/ProductCard';
import { useProductSearch } from '@/hooks/queries/useProductSearch';
import { useLanguage } from '@/contexts/LanguageContext';
import {
  addRecentSearch,
  clearRecentSearches,
  readRecentSearches,
  removeRecentSearch,
} from '@/lib/search/recent-searches';

function SearchContent() {
  const { t } = useLanguage();
  const searchParams = useSearchParams();
  const query = searchParams?.get('q') || '';
  const { data: searchData, isLoading: loading } = useProductSearch({
    q: query,
    limit: 12,
  });

  const products = searchData?.products || [];

  const [searchQuery, setSearchQuery] = useState(query);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);

  useEffect(() => {
    setRecentSearches(readRecentSearches());
  }, []);

  // Effect to sync search query input when URL matches
  useEffect(() => {
    if (query) {
      setSearchQuery(query);
      setRecentSearches(addRecentSearch(query));
    }
  }, [query]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      setRecentSearches(addRecentSearch(searchQuery));
      window.location.href = `/search?q=${encodeURIComponent(searchQuery)}`;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="toan-container py-12">
        <div className="max-w-6xl mx-auto">
          <h1 className="text-4xl font-bold mb-6">{t.search.title}</h1>

          <form onSubmit={handleSubmit} className="mb-8" suppressHydrationWarning>
            <div className="flex gap-4">
              <input
                suppressHydrationWarning
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.search.placeholder}
                className="flex-1 border border-gray-300 rounded-lg px-4 py-3 focus:ring-2 focus:ring-black focus:border-transparent"
              />
              <button
                suppressHydrationWarning
                type="submit"
                className="px-8 py-3 bg-black text-white rounded-lg hover:bg-gray-800 transition"
              >
                {t.search.button}
              </button>
            </div>
          </form>

          {recentSearches.length > 0 && (
            <div className="mb-8 rounded-lg bg-white p-5 shadow-sm border border-gray-100">
              <div className="mb-4 flex items-center justify-between gap-3">
                <h2 className="text-sm font-bold uppercase tracking-wider text-gray-500">
                  {t.search.recent}
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    clearRecentSearches();
                    setRecentSearches([]);
                  }}
                  className="text-xs font-bold uppercase text-gray-400 hover:text-black"
                >
                  {t.search.clear_all}
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {recentSearches.map((term) => (
                  <span
                    key={term}
                    className="inline-flex max-w-full items-center gap-2 rounded-full border border-gray-200 bg-gray-50 px-3 py-2 text-sm font-medium text-gray-700"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery(term);
                        setRecentSearches(addRecentSearch(term));
                        window.location.href = `/search?q=${encodeURIComponent(term)}`;
                      }}
                      className="truncate hover:text-black"
                    >
                      {term}
                    </button>
                    <button
                      type="button"
                      onClick={() => setRecentSearches(removeRecentSearch(term))}
                      className="text-gray-400 hover:text-black"
                      aria-label={t.search.clear_item_label.replace('{term}', term)}
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>
          )}

          {loading ? (
            <div className="text-center py-12">
              <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-black"></div>
              <p className="mt-4 text-gray-600">{t.search.loading}</p>
            </div>
          ) : query ? (
            <>
              <p className="text-gray-600 mb-6">
                {t.search.results
                  .replace('{count}', String(products.length))
                  .replace('{query}', query)}
              </p>
              {products.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                  {products.map((product) => (
                    <ProductCard
                      key={product.id}
                      id={String(product.id)}
                      slug={product.slug}
                      name={product.name}
                      category={product.category || ''}
                      price={product.msrp_price || product.price_cache || 0}
                      sale_price={
                        product.price_cache &&
                        product.msrp_price &&
                        product.price_cache < product.msrp_price
                          ? product.price_cache
                          : undefined
                      }
                      image_url={product.image_url || '/placeholder.png'}
                      is_new_arrival={Boolean(product.is_new_arrival)}
                    />
                  ))}
                </div>
              ) : (
                <div className="text-center py-12 bg-white rounded-lg">
                  <p className="text-gray-600 mb-4">{t.search.no_results}</p>
                  <Link href="/" className="text-black underline">
                    {t.search.back_home}
                  </Link>
                </div>
              )}
            </>
          ) : (
            <div className="text-center py-12 bg-white rounded-lg">
              <p className="text-gray-600">{t.search.enter_keywords}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function SearchPage() {
  const { t } = useLanguage();
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-gray-50 flex items-center justify-center">
          {t.search.loading}
        </div>
      }
    >
      <SearchContent />
    </Suspense>
  );
}
