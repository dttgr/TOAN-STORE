'use client';
import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Eye, GitCompareArrows, Heart, Star } from 'lucide-react';
import { useWishlist } from '@/contexts/WishlistContext';
import { useComparison } from '@/contexts/ComparisonContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { imageService } from '@/lib/images/image-service';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/Dialog';

interface ProductCardProps {
  id: string;
  slug?: string;
  name: string;
  category: string;
  price: number;
  sale_price?: number;
  image_url: string;
  imageUrl?: string; // Add camelCase fallback
  colors?: number;
  is_new_arrival?: boolean;
  isNewArrival?: boolean; // Add camelCase fallback
  sold_count?: number;
  soldCount?: number;
  stock?: number;
  average_rating?: number;
  averageRating?: number;
  review_count?: number;
  reviewCount?: number;
  layout?: 'grid' | 'list';
}

const ProductCard = ({
  id,
  slug,
  name,
  category,
  price,
  sale_price,
  image_url,
  imageUrl,
  colors = 1,
  is_new_arrival = false,
  isNewArrival = false,
  sold_count = 0,
  soldCount = 0,
  stock,
  average_rating = 0,
  averageRating = 0,
  review_count = 0,
  reviewCount = 0,
  layout = 'grid',
}: ProductCardProps) => {
  const [quickViewOpen, setQuickViewOpen] = React.useState(false);
  // Use final resolved values with fallbacks
  const finalImageUrl = imageUrl || image_url;
  const finalIsNewArrival = isNewArrival || is_new_arrival;
  const finalSoldCount = Number(soldCount || sold_count || 0);
  const finalAverageRating = Number(averageRating || average_rating || 0);
  const finalReviewCount = Number(reviewCount || review_count || 0);
  const isOutOfStock = typeof stock === 'number' && stock <= 0;
  const isBestSeller = finalSoldCount >= 50;
  const productHref = `/products/${slug || id}`;
  const isListLayout = layout === 'list';
  // Kiểm tra nếu sale_price có giá trị và nhỏ hơn giá gốc, tính % giảm giá
  const hasDiscount = sale_price && sale_price < price;
  const displayPrice = hasDiscount ? sale_price : price;
  const discountPercent = hasDiscount ? Math.round(((price - sale_price) / price) * 100) : 0;

  // Hàm xử lý giá tiền để đảm bảo nó luôn là số và có thể gọi .toFixed()
  const formatPrice = (price: number | undefined) => {
    if (typeof price !== 'number' || isNaN(price)) {
      return '0';
    }
    return price.toLocaleString('vi-VN', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    });
  };

  const { addToWishlist, removeFromWishlist, isInWishlist } = useWishlist();
  const inWishlist = isInWishlist(id);
  const { t } = useLanguage();

  const handleWishlist = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (inWishlist) {
      removeFromWishlist(id);
    } else {
      addToWishlist({ id, slug, name, category, price, sale_price, image_url, is_new_arrival });
    }
  };

  const { addToCompare, removeFromCompare, isInCompare } = useComparison();
  const inCompare = isInCompare(id);

  const handleCompare = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    // Debugging comparison values
    console.log('Adding to compare:', {
      id,
      name,
      category,
      price,
      sale_price,
      image_url,
      is_new_arrival,
    });

    if (inCompare) {
      removeFromCompare(id);
    } else {
      addToCompare({ id, slug, name, category, price, sale_price, image_url, is_new_arrival });
    }
  };

  return (
    <>
      <Link href={productHref} className="block w-full group">
        <div
          className={
            isListLayout
              ? 'relative cursor-pointer rounded-lg border border-gray-100 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3 transition-all hover:border-gray-300 dark:hover:border-zinc-700 hover:shadow-sm sm:grid sm:grid-cols-[180px_1fr] sm:gap-5 sm:p-4'
              : 'relative cursor-pointer'
          }
        >
          {/* Hình ảnh sản phẩm */}
          <div
            className={
              isListLayout
                ? 'relative mb-3 overflow-hidden aspect-square rounded-lg bg-gray-100 sm:mb-0 sm:w-[180px]'
                : 'relative mb-3 overflow-hidden aspect-square rounded-lg bg-gray-100'
            }
          >
            <Image
              src={
                imageService.getUrl(finalImageUrl, { preset: 'PRODUCT_CARD' }) || '/placeholder.png'
              }
              alt={name}
              fill
              className="object-cover transition-transform duration-300 group-hover:scale-105 mix-blend-multiply dark:mix-blend-normal"
              loading="lazy"
              unoptimized={finalImageUrl?.startsWith('http')}
            />
            {/* Wishlist & Compare icons */}
            <div className="absolute top-2 right-2 z-10 flex flex-col gap-1">
              <button
                onClick={handleWishlist}
                className="p-1 rounded-full bg-white/80 hover:bg-white shadow transition-all duration-200"
                aria-label={inWishlist ? 'Bỏ khỏi yêu thích' : 'Thêm vào yêu thích'}
              >
                <Heart
                  size={22}
                  className={`transition-colors duration-200 ${inWishlist ? 'text-red-500 fill-red-500' : 'text-gray-400 hover:text-red-500'}`}
                  fill={inWishlist ? 'currentColor' : 'none'}
                />
              </button>
              <button
                onClick={handleCompare}
                className={`p-1 rounded-full shadow transition-all duration-200 ${inCompare ? 'bg-black text-white' : 'bg-white/80 hover:bg-white text-gray-400 hover:text-black'}`}
                aria-label={inCompare ? 'Bỏ so sánh' : 'Thêm vào so sánh'}
              >
                <GitCompareArrows size={20} />
              </button>
            </div>
            <button
              type="button"
              onClick={(event) => {
                event.preventDefault();
                event.stopPropagation();
                setQuickViewOpen(true);
              }}
              className="absolute bottom-2 left-2 right-2 z-10 inline-flex items-center justify-center gap-2 rounded-md bg-white/95 px-3 py-2 text-xs font-bold text-black shadow-sm transition-all hover:bg-black hover:text-white sm:opacity-0 sm:translate-y-2 sm:group-hover:opacity-100 sm:group-hover:translate-y-0"
              aria-label={`Xem nhanh ${name}`}
            >
              <Eye className="h-4 w-4" />
              Xem nhanh
            </button>
            {/* Các thẻ badges (Giảm giá & Mới) */}
            <div className="absolute left-2 top-2 z-10 flex flex-col gap-1 items-start">
              {!!finalIsNewArrival && (
                <div className="bg-black px-2 py-1 text-xs font-bold text-white rounded shadow-sm min-w-[50px] text-center">
                  {t.product.new || 'Mới'}
                </div>
              )}
              {isBestSeller && (
                <div className="bg-zinc-500 px-2 py-1 text-xs font-bold text-white rounded shadow-sm min-w-[50px] text-center">
                  Bán chạy
                </div>
              )}
              {isOutOfStock && (
                <div className="bg-gray-700 px-2 py-1 text-xs font-bold text-white rounded shadow-sm min-w-[50px] text-center">
                  Hết hàng
                </div>
              )}
              {hasDiscount && (
                <div className="bg-red-600 px-2 py-1 text-xs font-bold text-white rounded shadow-sm min-w-[50px] text-center">
                  -{discountPercent}%
                </div>
              )}
            </div>
          </div>
          {/* Chi tiết sản phẩm */}
          <div
            className={
              isListLayout ? 'flex min-w-0 flex-col justify-center space-y-2' : 'space-y-1'
            }
          >
            <h3
              className={
                isListLayout
                  ? 'text-lg font-semibold line-clamp-2 group-hover:text-gray-600 dark:group-hover:text-gray-300 transition-colors'
                  : 'text-base font-medium line-clamp-2 group-hover:text-gray-600 dark:group-hover:text-gray-300 transition-colors'
              }
            >
              {name}
            </h3>
            <p className="text-sm text-gray-500">{category}</p>
            {(finalAverageRating > 0 || finalSoldCount > 0) && (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-500">
                {finalAverageRating > 0 && (
                  <span className="inline-flex items-center gap-1">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    <span className="font-semibold text-gray-700 dark:text-gray-300">
                      {finalAverageRating.toFixed(1)}
                    </span>
                    {finalReviewCount > 0 && <span>({finalReviewCount})</span>}
                  </span>
                )}
                {finalSoldCount > 0 && <span>Đã bán {finalSoldCount}</span>}
                {isOutOfStock && <span className="font-semibold text-gray-700">Hết hàng</span>}
              </div>
            )}
            <div className="flex items-center justify-between gap-4">
              <div className="text-right">
                {hasDiscount ? (
                  <div className="flex flex-col items-start">
                    <span className="font-semibold text-[#e01f3d]">
                      {formatPrice(sale_price)} ₫
                    </span>
                    <span className="text-sm text-gray-500 line-through">
                      {formatPrice(price)} ₫
                    </span>
                  </div>
                ) : (
                  <span className="font-semibold text-black dark:text-white">
                    {formatPrice(price)} ₫
                  </span>
                )}
              </div>
              {colors > 1 && <div className="text-sm text-gray-500">{colors} màu</div>}
            </div>
            {isListLayout && (
              <p className="text-sm text-gray-500 line-clamp-2">
                Xem chi tiết sản phẩm, chọn size còn hàng và hoàn tất thêm vào giỏ.
              </p>
            )}
          </div>
        </div>
      </Link>

      <Dialog open={quickViewOpen} onOpenChange={setQuickViewOpen}>
        <DialogContent className="max-w-3xl overflow-hidden p-0">
          <div className="grid md:grid-cols-[320px_1fr]">
            <div className="relative aspect-square bg-gray-100">
              <Image
                src={
                  imageService.getUrl(finalImageUrl, { preset: 'PRODUCT_CARD' }) ||
                  '/placeholder.png'
                }
                alt={name}
                fill
                className="object-cover mix-blend-multiply dark:mix-blend-normal"
                sizes="(max-width: 768px) 100vw, 320px"
              />
            </div>
            <div className="flex flex-col gap-5 p-6">
              <DialogHeader>
                <DialogTitle className="text-2xl leading-tight">{name}</DialogTitle>
                <DialogDescription>{category}</DialogDescription>
              </DialogHeader>

              <div className="flex flex-wrap gap-2">
                {!!finalIsNewArrival && (
                  <span className="rounded bg-black px-2 py-1 text-xs font-bold text-white">
                    Mới
                  </span>
                )}
                {isBestSeller && (
                  <span className="rounded bg-zinc-500 px-2 py-1 text-xs font-bold text-white">
                    Bán chạy
                  </span>
                )}
                {isOutOfStock && (
                  <span className="rounded bg-gray-700 px-2 py-1 text-xs font-bold text-white">
                    Hết hàng
                  </span>
                )}
                {hasDiscount && (
                  <span className="rounded bg-red-600 px-2 py-1 text-xs font-bold text-white">
                    -{discountPercent}%
                  </span>
                )}
              </div>

              {(finalAverageRating > 0 || finalSoldCount > 0) && (
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-gray-600">
                  {finalAverageRating > 0 && (
                    <span className="inline-flex items-center gap-1.5">
                      <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                      <span className="font-semibold text-gray-900 dark:text-gray-100">
                        {finalAverageRating.toFixed(1)}
                      </span>
                      {finalReviewCount > 0 && <span>({finalReviewCount} đánh giá)</span>}
                    </span>
                  )}
                  {finalSoldCount > 0 && <span>Đã bán {finalSoldCount}</span>}
                </div>
              )}

              <div>
                {hasDiscount ? (
                  <div className="flex items-end gap-3">
                    <span className="text-2xl font-bold text-[#e01f3d]">
                      {formatPrice(displayPrice)} ₫
                    </span>
                    <span className="text-sm text-gray-500 line-through">
                      {formatPrice(price)} ₫
                    </span>
                  </div>
                ) : (
                  <span className="text-2xl font-bold text-black dark:text-white">
                    {formatPrice(price)} ₫
                  </span>
                )}
              </div>

              <div className="rounded-lg bg-gray-50 dark:bg-zinc-800 p-4 text-sm text-gray-700 dark:text-gray-300">
                {isOutOfStock
                  ? 'Sản phẩm đang hết hàng. Bạn có thể mở trang chi tiết để xem các lựa chọn khác.'
                  : 'Mở trang chi tiết để chọn size, xem tồn kho theo size và thêm vào giỏ hàng.'}
              </div>

              <div className="mt-auto flex flex-col gap-3 sm:flex-row">
                <button
                  type="button"
                  onClick={handleWishlist}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-md border border-gray-200 dark:border-zinc-700 px-4 py-3 text-sm font-bold text-gray-800 dark:text-gray-200 transition-colors hover:border-black dark:hover:border-white"
                >
                  <Heart className={`h-4 w-4 ${inWishlist ? 'fill-red-500 text-red-500' : ''}`} />
                  {inWishlist ? 'Đã yêu thích' : 'Yêu thích'}
                </button>
                <Link
                  href={productHref}
                  onClick={() => setQuickViewOpen(false)}
                  className="inline-flex flex-1 items-center justify-center rounded-md bg-black dark:bg-white px-4 py-3 text-sm font-bold text-white dark:text-black transition-colors hover:bg-gray-800 dark:hover:bg-gray-200"
                >
                  Xem chi tiết
                </Link>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default ProductCard;
