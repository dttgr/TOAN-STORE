'use client';
import { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { ProductsGrid } from '@/components/ui/products';
import ProductFilter from '@/components/ui/products/ProductFilter';
import { AlertTriangle } from 'lucide-react';

interface FilterParams {
  [key: string]: string;
}

import { useLanguage } from '@/contexts/LanguageContext';

export default function CategoriesPage() {
  return (
    <Suspense
      fallback={<div className="min-h-screen flex items-center justify-center">Đang tải...</div>}
    >
      <CategoriesContent />
    </Suspense>
  );
}

function CategoriesContent() {
  const { t } = useLanguage();
  const searchParams = useSearchParams();
  const router = useRouter();
  const [filterParams, setFilterParams] = useState<FilterParams>({});
  const [error, setError] = useState<string | null>(null);

  // Initialize filters from URL on mount
  useEffect(() => {
    const params: FilterParams = {};
    if (searchParams) {
      searchParams.forEach((value, key) => {
        params[key] = value;
      });
    }
    setFilterParams(params);
  }, [searchParams]);

  const handleFilterChange = (newFilters: FilterParams) => {
    // Replace completely instead of merging to ensure proper state update
    const cleanedFilters: FilterParams = {};
    Object.keys(newFilters).forEach((key) => {
      if (newFilters[key] && newFilters[key] !== '') {
        cleanedFilters[key] = newFilters[key];
      }
    });

    // Sync to URL to maintain state on refresh
    const params = new URLSearchParams();
    Object.entries(cleanedFilters).forEach(([key, value]) => {
      params.set(key, value);
    });
    const query = params.toString();
    const url = `/categories${query ? '?' + query : ''}`;

    // Sync to URL to maintain state on refresh without triggering full reload
    router.push(url, { scroll: false });

    setFilterParams(cleanedFilters);
  };

  if (error) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 text-center">
        <div className="bg-zinc-50 border border-zinc-200 rounded-lg p-6">
          <div className="flex justify-center items-center mb-4">
            <AlertTriangle className="w-12 h-12 text-zinc-400" />
          </div>
          <h3 className="text-lg font-medium text-zinc-800 mb-2">{t.plp.error_title}</h3>
          <p className="text-zinc-600">{error}</p>
          <button
            onClick={() => setError(null)}
            className="mt-4 bg-zinc-600 text-white px-4 py-2 rounded-md hover:bg-zinc-700 transition-colors"
          >
            {t.plp.try_again}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">{t.plp.title}</h1>
        <p className="text-gray-600">{t.plp.description}</p>
      </div>

      <div className="flex flex-col lg:flex-row gap-8">
        <aside className="w-full lg:w-64 flex-shrink-0">
          <div className="lg:sticky lg:top-4 lg:max-h-[calc(100vh-2rem)] lg:overflow-y-auto">
            <ProductFilter filterParams={filterParams} onFilterChange={handleFilterChange} />
          </div>
        </aside>

        <div className="flex-1">
          <ProductsGrid
            title={t.plp.all_products}
            showSortOptions={true}
            filterParams={filterParams}
            onError={(err: Error) => setError(err.message)}
          />
        </div>
      </div>
    </div>
  );
}
