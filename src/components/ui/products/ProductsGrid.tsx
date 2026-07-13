'use client';

import { useState, useEffect, useCallback, useMemo, useRef, memo } from 'react';
import ProductCard from './ProductCard';
import Pagination from './Pagination';
import { ArrowDown, Grid2X2, LayoutList, List } from 'lucide-react';

interface ProductType {
  id: number;
  slug?: string;
  name: string;
  category: string;
  price: number;
  sale_price?: number;
  image_url: string;
  imageUrl?: string;
  is_new_arrival?: boolean;
  isNewArrival?: boolean;
  created_at: string;
  price_cache?: number;
  priceCache?: number;
  msrp_price?: number;
  msrpPrice?: number;
  sale_count?: number;
  saleCount?: number;
  stock?: number;
  average_rating?: number;
  averageRating?: number;
  review_count?: number;
  reviewCount?: number;
}

interface PaginationData {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

interface ProductsGridProps {
  title?: string;
  showSortOptions?: boolean;
  filterParams?: Record<string, string>;
  onError?: (error: Error) => void;
  enableInfiniteScroll?: boolean;
}

// Loading skeleton component
const LoadingSkeleton = memo(() => (
  <div className="space-y-6">
    <div className="flex justify-between items-center">
      <div className="h-8 w-48 bg-gray-200 rounded animate-pulse"></div>
      <div className="w-48 h-10 bg-gray-200 rounded animate-pulse"></div>
    </div>
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
      {[...Array(8)].map((_, index) => (
        <div key={index} className="space-y-3">
          <div className="aspect-square bg-gray-200 rounded-lg animate-pulse"></div>
          <div className="h-4 bg-gray-200 rounded animate-pulse w-3/4"></div>
          <div className="h-4 bg-gray-200 rounded animate-pulse w-1/2"></div>
        </div>
      ))}
    </div>
  </div>
));
LoadingSkeleton.displayName = 'LoadingSkeleton';

// Error state component
interface ErrorStateProps {
  error: string;
  onRetry: () => void;
}

import { useLanguage } from '@/contexts/LanguageContext';

const ErrorState = memo(({ error, onRetry }: ErrorStateProps) => {
  const { t } = useLanguage();
  return (
    <div className="text-center py-12">
      <div className="bg-zinc-50 border border-zinc-200 rounded-lg p-6 max-w-md mx-auto">
        <h3 className="text-lg font-semibold text-zinc-800 mb-2">{t.plp.error_title}</h3>
        <p className="text-zinc-600">{error}</p>
        <button
          onClick={onRetry}
          className="mt-4 px-4 py-2 bg-zinc-600 text-white rounded hover:bg-zinc-700 transition-colors"
        >
          {t.plp.try_again}
        </button>
      </div>
    </div>
  );
});
ErrorState.displayName = 'ErrorState';

// Empty state component
const EmptyState = memo(() => {
  const { t } = useLanguage();
  return (
    <div className="text-center py-12">
      <div className="bg-gray-50 border border-gray-200 rounded-lg p-8">
        <h3 className="text-lg font-semibold text-gray-800 mb-2">{t.plp.empty_title}</h3>
        <p className="text-gray-600">{t.plp.empty_desc}</p>
      </div>
    </div>
  );
});
EmptyState.displayName = 'EmptyState';

const ProductsGrid = ({
  title,
  showSortOptions = true,
  filterParams = {},
  onError,
  enableInfiniteScroll: enableInfiniteScrollProp = true,
}: ProductsGridProps) => {
  const { t } = useLanguage();
  const [products, setProducts] = useState<ProductType[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pagination, setPagination] = useState<PaginationData>({
    page: 1,
    limit: 12,
    total: 0,
    totalPages: 0,
  });
  const [sortOrder, setSortOrder] = useState('newest');
  const [infiniteScroll, setInfiniteScroll] = useState(enableInfiniteScrollProp);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const sentinelRef = useRef<HTMLDivElement>(null);

  // Memoize filter params string to avoid unnecessary re-fetches
  const filterParamsString = useMemo(() => JSON.stringify(filterParams), [filterParams]);

  const fetchProducts = useCallback(
    async (page: number = 1, sort: string = 'newest', append: boolean = false) => {
      try {
        if (append) {
          setLoadingMore(true);
        } else {
          setLoading(true);
        }
        setError(null);

        const params = new URLSearchParams({
          page: page.toString(),
          limit: '12',
          sort,
          ...filterParams,
        });

        const response = await fetch(`/api/products?${params}`);

        if (!response.ok) {
          throw new Error(t.plp.loading_error);
        }

        const data = await response.json();
        // Support both ResponseWrapper format (data.data) and legacy format (data.products)
        const newProducts = (Array.isArray(data.data) ? data.data : data.products) || [];
        const newPagination = data.pagination || { page: 1, limit: 12, total: 0, totalPages: 0 };

        if (append) {
          setProducts((prev) => [...prev, ...newProducts]);
        } else {
          setProducts(newProducts);
        }
        setPagination(newPagination);
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : t.plp.generic_error;
        setError(errorMessage);
        onError?.(err instanceof Error ? err : new Error(errorMessage));
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [filterParams, onError, t]
  );

  useEffect(() => {
    fetchProducts(1, sortOrder);
  }, [filterParamsString, sortOrder, fetchProducts]);

  // Infinite scroll: IntersectionObserver
  useEffect(() => {
    if (!infiniteScroll || !sentinelRef.current) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const first = entries[0];
        if (first.isIntersecting && !loadingMore && pagination.page < pagination.totalPages) {
          fetchProducts(pagination.page + 1, sortOrder, true);
        }
      },
      { threshold: 0.1 }
    );

    observer.observe(sentinelRef.current);
    return () => observer.disconnect();
  }, [
    infiniteScroll,
    loadingMore,
    pagination.page,
    pagination.totalPages,
    sortOrder,
    fetchProducts,
  ]);

  const handleSortChange = useCallback(
    (newSort: string) => {
      setSortOrder(newSort);
      fetchProducts(1, newSort);
    },
    [fetchProducts]
  );

  const handlePageChange = useCallback(
    (newPage: number) => {
      fetchProducts(newPage, sortOrder);
    },
    [fetchProducts, sortOrder]
  );

  const handleRetry = useCallback(() => {
    fetchProducts(pagination.page, sortOrder);
  }, [fetchProducts, pagination.page, sortOrder]);

  const toggleScrollMode = useCallback(() => {
    setInfiniteScroll((prev) => {
      const next = !prev;
      localStorage.setItem('toan_scroll_mode', next ? 'infinite' : 'pagination');
      // Reset to page 1 when switching modes
      fetchProducts(1, sortOrder);
      return next;
    });
  }, [fetchProducts, sortOrder]);

  const handleViewModeChange = useCallback((mode: 'grid' | 'list') => {
    setViewMode(mode);
    localStorage.setItem('toan_product_view_mode', mode);
  }, []);

  // Load preference from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('toan_scroll_mode');
    if (saved === 'infinite') setInfiniteScroll(true);

    const savedViewMode = localStorage.getItem('toan_product_view_mode');
    if (savedViewMode === 'grid' || savedViewMode === 'list') {
      setViewMode(savedViewMode);
    }
  }, []);

  if (loading) {
    return <LoadingSkeleton />;
  }

  if (error) {
    return <ErrorState error={error} onRetry={handleRetry} />;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center flex-wrap gap-2">
        <h2 className="text-2xl font-bold">{title || t.plp.all_products}</h2>

        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center rounded-lg border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-1">
            <button
              type="button"
              onClick={() => handleViewModeChange('grid')}
              aria-pressed={viewMode === 'grid'}
              aria-label="Hiển thị dạng lưới"
              title="Dạng lưới"
              className={`flex h-8 w-8 items-center justify-center rounded-md transition-colors ${
                viewMode === 'grid'
                  ? 'bg-black dark:bg-white text-white dark:text-black'
                  : 'text-gray-500 hover:bg-gray-100 dark:hover:bg-zinc-800'
              }`}
            >
              <Grid2X2 size={16} />
            </button>
            <button
              type="button"
              onClick={() => handleViewModeChange('list')}
              aria-pressed={viewMode === 'list'}
              aria-label="Hiển thị dạng danh sách"
              title="Dạng danh sách"
              className={`flex h-8 w-8 items-center justify-center rounded-md transition-colors ${
                viewMode === 'list'
                  ? 'bg-black dark:bg-white text-white dark:text-black'
                  : 'text-gray-500 hover:bg-gray-100 dark:hover:bg-zinc-800'
              }`}
            >
              <List size={16} />
            </button>
          </div>

          {/* Scroll mode toggle */}
          <button
            onClick={toggleScrollMode}
            className="hidden sm:flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-gray-200 dark:border-zinc-700 rounded-lg hover:border-gray-400 dark:hover:border-zinc-500 transition-all"
            title={infiniteScroll ? 'Switch to Pagination' : 'Switch to Infinite Scroll'}
          >
            {infiniteScroll ? (
              <>
                <LayoutList size={14} />
                Pagination
              </>
            ) : (
              <>
                <ArrowDown size={14} />
                Infinite Scroll
              </>
            )}
          </button>

          {showSortOptions && (
            <select
              value={sortOrder}
              onChange={(e) => handleSortChange(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-black focus:border-black"
            >
              <option value="newest">{t.plp.sort_newest}</option>
              <option value="price-asc">{t.plp.sort_price_asc}</option>
              <option value="price-desc">{t.plp.sort_price_desc}</option>
              <option value="discount">{t.plp.sort_discount}</option>
              <option value="name-asc">{t.plp.sort_name_asc || 'Tên: A-Z'}</option>
              <option value="name-desc">{t.plp.sort_name_desc || 'Tên: Z-A'}</option>
            </select>
          )}
        </div>
      </div>

      {products.length === 0 ? (
        <EmptyState />
      ) : (
        <>
          <div
            className={
              viewMode === 'list'
                ? 'grid grid-cols-1 gap-4'
                : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6'
            }
          >
            {products.map((product, index) => {
              // Ensure msrpPrice/priceCache parsing and correct display mapping
              const originalPrice =
                product.msrpPrice || product.msrp_price
                  ? Number(product.msrpPrice || product.msrp_price)
                  : Number(product.priceCache || product.price_cache || product.price || 0);

              const salePriceValue =
                (product.priceCache || product.price_cache) &&
                (product.msrpPrice || product.msrp_price) &&
                Number(product.priceCache || product.price_cache) <
                  Number(product.msrpPrice || product.msrp_price)
                  ? Number(product.priceCache || product.price_cache)
                  : product.sale_price
                    ? Number(product.sale_price)
                    : undefined;

              return (
                <ProductCard
                  key={`${product.id}-${index}`}
                  id={product.id.toString()}
                  slug={product.slug}
                  name={product.name}
                  category={product.category}
                  price={originalPrice}
                  sale_price={salePriceValue}
                  image_url={product.imageUrl || product.image_url || '/placeholder.png'}
                  is_new_arrival={Boolean(product.isNewArrival || product.is_new_arrival)}
                  sold_count={Number(product.saleCount || product.sale_count || 0)}
                  stock={product.stock !== undefined ? Number(product.stock) : undefined}
                  average_rating={Number(product.averageRating || product.average_rating || 0)}
                  review_count={Number(product.reviewCount || product.review_count || 0)}
                  layout={viewMode}
                />
              );
            })}
          </div>

          {infiniteScroll ? (
            <div className="w-full mt-8">
              {/* Infinite scroll sentinel */}
              <div ref={sentinelRef} className="h-4 w-full" />
              {loadingMore && (
                <div className="flex justify-center py-6">
                  <div className="flex items-center gap-3 text-gray-500 bg-white dark:bg-zinc-900 px-4 py-2 rounded-full shadow-sm border border-gray-100 dark:border-zinc-800">
                    <div className="w-5 h-5 border-2 border-gray-300 dark:border-zinc-700 border-t-black dark:border-t-white rounded-full animate-spin" />
                    <span className="text-sm font-medium">{t.plp.loading_more}</span>
                  </div>
                </div>
              )}
              {pagination.page >= pagination.totalPages && products.length > 0 && (
                <p className="text-center text-sm text-gray-400 py-8">
                  {t.plp.showing_all
                    ? t.plp.showing_all.replace('{count}', String(pagination.total))
                    : `Đã hiển thị tất cả ${pagination.total} sản phẩm`}
                </p>
              )}
            </div>
          ) : (
            pagination.totalPages > 1 && (
              <div className="flex justify-center">
                <Pagination
                  currentPage={pagination.page}
                  totalPages={pagination.totalPages}
                  onPageChange={handlePageChange}
                />
              </div>
            )
          )}
        </>
      )}
    </div>
  );
};

export default memo(ProductsGrid);
