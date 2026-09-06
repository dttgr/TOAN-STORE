'use client';
import { notFound } from 'next/navigation';
import { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import { toast } from 'react-hot-toast';
import { useCart } from '@/contexts/CartContext';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import AddToCartButton from '@/components/ui/AddToCartButton';
import {
  Heart,
  Video,
  Play,
  Printer,
  GitCompareArrows,
  ChevronLeft,
  ChevronRight,
  Package,
  RotateCcw,
  Star,
  ThumbsUp,
  Sparkles,
  Loader2,
  Zap,
  Check,
} from 'lucide-react';
import { formatCurrency, formatDate } from '@/lib/utils/date-utils';
import { useWishlist } from '@/contexts/WishlistContext';
import { useComparison } from '@/contexts/ComparisonContext';
import { useModal } from '@/contexts/ModalContext';
import { useRouter } from 'next/navigation';
import ReviewMediaUpload from '@/components/reviews/ReviewMediaUpload';
import ProductRecommendations from '@/components/ui/products/ProductRecommendations';
import ShopTheLook from '@/components/product/ShopTheLook';
import RecentlyViewed from '@/components/ui/products/RecentlyViewed';
import SizeGuide from '@/components/ui/products/SizeGuide';
import SocialShare from '@/components/ui/products/SocialShare';
import { useProduct } from '@/hooks/queries/useProduct';
import { useReviews } from '@/hooks/queries/useReviews';
import { useCheckPurchase } from '@/hooks/queries/useCheckPurchase';
import { useQueryClient } from '@tanstack/react-query';
import { useSocket } from '@/hooks/useSocket';
import AISizeRecommenderModal from '@/components/products/AISizeRecommenderModal';
import BackInStockModal from '@/components/products/BackInStockModal';
import { Languages } from 'lucide-react';

interface ProductSize {
  size: string;
  stock: number;
  allow_backorder?: number;
  expected_restock_date?: string | null;
  sku?: string;
}

interface Product {
  id: string | number;
  name: string;
  slug: string;
  category: string;
  price?: number;
  sale_price?: number;
  price_cache?: number;
  msrp_price?: number;
  priceCache?: number;
  msrpPrice?: number;
  image_url?: string;
  imageUrl?: string;
  description?: string;
  is_new_arrival?: boolean | number;
  isNewArrival?: boolean | number;
  created_at?: string;
  createdAt?: string;
  images?: Array<{ url: string; alt_text?: string; media_type?: 'image' | 'video' }>;
  sizes?: Array<{ size: string; stock: number; reserved?: number; sku?: string }>;
  attributes?: Array<{
    name: string;
    slug: string;
    type: string;
    value_text?: string;
    option_label?: string;
    option_value?: string;
  }>;
}

interface ReviewMedia {
  id: number;
  media_type: 'image' | 'video';
  media_url: string;
  thumbnail_url?: string;
}

interface Review {
  id: number;
  user_id: number;
  user_name: string;
  user_avatar?: string;
  rating: number;
  title: string;
  comment: string;
  created_at: string;
  helpful_count: number;
  is_verified_purchase: boolean;
  media?: ReviewMedia[];
  admin_reply?: string;
}

interface ReviewStats {
  average_rating: number;
  total_reviews: number;
  five_star: number;
  four_star: number;
  three_star: number;
  two_star: number;
  one_star: number;
}

export default function ProductDetailClient({
  slug,
  initialProductId,
}: {
  slug: string;
  initialProductId: number;
}) {
  const queryClient = useQueryClient();
  const socket = useSocket();
  const { user } = useAuth();
  const { t, language } = useLanguage();
  const { showAlert } = useModal();
  const router = useRouter();
  const [product, setProduct] = useState<Product | null>(null);

  // Handle Real-time Stock Updates
  useEffect(() => {
    if (socket) {
      const handleStockUpdate = (data: any) => {
        // data looks like: { productVariantId: number, productId: number, newStock: number, size: string }
        if (Number(data.productId) === Number(initialProductId)) {
          setSizes((prev) =>
            prev.map((s) => (s.size === data.size ? { ...s, stock: data.newStock } : s))
          );
        }
      };

      socket.on('stock-update', handleStockUpdate);
      return () => {
        socket.off('stock-update', handleStockUpdate);
      };
    }
  }, [socket, initialProductId]);

  // ... (keep existing state)

  // ... (keep existing useEffects)

  const [sizes, setSizes] = useState<ProductSize[]>([]);
  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [selectedColor, setSelectedColor] = useState<{
    colorName: string;
    colorCode?: string;
    imageUrl?: string;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { addToCart } = useCart();
  const { addToWishlist, removeFromWishlist, isInWishlist } = useWishlist();
  const { addToCompare, removeFromCompare, isInCompare } = useComparison();
  const inCompare = isInCompare(initialProductId);
  const inWishlist = isInWishlist(initialProductId);
  const [wishlistLoading, setWishlistLoading] = useState(false);
  const [buyingNow, setBuyingNow] = useState(false);

  const [reviewMediaFiles, setReviewMediaFiles] = useState<File[]>([]);

  // Image gallery state
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [productImages, setProductImages] = useState<{ url: string; type: 'image' | 'video' }[]>(
    []
  );

  const { data: productData, isLoading: productLoading, error: productError } = useProduct(slug);
  const { data: reviewsData, isLoading: reviewsLoading } = useReviews(String(initialProductId));
  const { data: purchaseData, isLoading: purchaseLoading } = useCheckPurchase(
    user?.id,
    String(initialProductId)
  );

  // Dynamic states that might need local management (for optimistic updates or form sync)
  const [reviews, setReviews] = useState<Review[]>([]);
  const [reviewStats, setReviewStats] = useState<ReviewStats | null>(null);
  const [hasPurchased, setHasPurchased] = useState(false);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [reviewForm, setReviewForm] = useState({
    rating: 5,
    title: '',
    comment: '',
  });
  const [submittingReview, setSubmittingReview] = useState(false);
  const [editingReviewId, setEditingReviewId] = useState<number | null>(null);
  const [editForm, setEditForm] = useState({
    rating: 5,
    title: '',
    comment: '',
  });
  const [showSizeGuide, setShowSizeGuide] = useState(false);

  // AI Size States
  const [showAiSizeModal, setShowAiSizeModal] = useState(false);
  const [showBackInStockModal, setShowBackInStockModal] = useState(false);
  const [footLength, setFootLength] = useState(25);
  const [footWidth, setFootWidth] = useState(10);
  const [aiSizeLoading, setAiSizeLoading] = useState(false);
  const sizeSectionRef = useRef<HTMLDivElement>(null);
  const [sizeHighlight, setSizeHighlight] = useState(false);

  const handleBuyNow = async () => {
    if (!activeProduct) return;
    const numericId =
      typeof activeProduct.id === 'number'
        ? activeProduct.id
        : parseInt(activeProduct.id as string);
    if (!selectedSize && sizes.length > 0) {
      toast.error('Vui lòng chọn Size trước khi Mua Ngay!');
      setSizeHighlight(true);
      sizeSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setTimeout(() => setSizeHighlight(false), 2500);
      return;
    }
    setBuyingNow(true);
    try {
      const chosenColor =
        selectedColor?.colorName || (activeProduct as any).colors?.[0]?.colorName || undefined;
      const success = await addToCart(numericId, 1, selectedSize || undefined, chosenColor);
      if (success) {
        router.push('/checkout');
      }
    } catch {
      toast.error('Có lỗi xảy ra khi xử lý mua hàng');
    } finally {
      setBuyingNow(false);
    }
  };
  const [aiSizeResult, setAiSizeResult] = useState<{
    recommendedSize: string;
    confidence: 'High' | 'Medium' | 'Low';
    reason: string;
    advice: string;
  } | null>(null);

  const handleAiSizeRecommend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product?.id) return;
    try {
      setAiSizeLoading(true);
      const response = await fetch('/api/ai/recommend-size', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          footLength,
          footWidth,
          productId: Number(product.id),
          language,
        }),
      });
      const data = await response.json();
      if (data.success) {
        setAiSizeResult(data.data);
        if (data.data.recommendedSize) {
          setSelectedSize(data.data.recommendedSize);
        }
      } else {
        toast.error(data.error || t.product.ai_size.api_error);
      }
    } catch (err) {
      console.error('AI Size error:', err);
      toast.error(t.product.ai_size.connect_error);
    } finally {
      setAiSizeLoading(false);
    }
  };

  // Helpful toggle state
  const [likedReviews, setLikedReviews] = useState<number[]>([]);

  // Auto-translate reviews state (Feature #24)
  const [translatedReviews, setTranslatedReviews] = useState<Record<number, string>>({});
  const [translatingReviews, setTranslatingReviews] = useState<Record<number, boolean>>({});

  const translateReview = async (reviewId: number, comment: string) => {
    if (translatedReviews[reviewId]) {
      // Toggle off: show original
      setTranslatedReviews((prev) => {
        const n = { ...prev };
        delete n[reviewId];
        return n;
      });
      return;
    }
    setTranslatingReviews((prev) => ({ ...prev, [reviewId]: true }));
    try {
      const targetLang = language === 'vi' ? 'en' : 'vi';
      const res = await fetch('/api/ai/translate-review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: comment, targetLang }),
      });
      const json = await res.json();
      if (json.success) {
        setTranslatedReviews((prev) => ({ ...prev, [reviewId]: json.data.translatedText }));
      }
    } catch {
      toast.error(language === 'vi' ? 'Không thể dịch đánh giá này' : 'Failed to translate review');
    } finally {
      setTranslatingReviews((prev) => ({ ...prev, [reviewId]: false }));
    }
  };

  useEffect(() => {
    // Load liked reviews from localStorage on mount
    const savedLikes = localStorage.getItem('liked_reviews');
    if (savedLikes) {
      try {
        setLikedReviews(JSON.parse(savedLikes));
      } catch (e) {
        console.error('Error parsing liked reviews:', e);
      }
    }
  }, []);

  useEffect(() => {
    if (productData) {
      setProduct(productData as any);
      // Set product images (main image + additional images if available)
      let images: { url: string; type: 'image' | 'video' }[] = [];
      if (productData.images && productData.images.length > 0) {
        images = productData.images
          .filter((img: any) => img.url && img.url.trim() !== '')
          .map((img: any) => ({
            url: img.url,
            type: img.media_type || 'image',
          }));
      }

      // If no valid images found, use the main imageUrl
      if (images.length === 0 && productData.imageUrl) {
        images = [{ url: productData.imageUrl, type: 'image' }];
      } else if (images.length === 0 && (productData as any).image_url) {
        images = [{ url: (productData as any).image_url, type: 'image' }];
      }

      // Final fallback if still no images
      if (images.length === 0) {
        images = [{ url: '/placeholder.png', type: 'image' }];
      }

      setProductImages(images);

      // Set sizes directly from product data (no need for separate fetch)
      if (productData.sizes && Array.isArray(productData.sizes)) {
        // Merge duplicates if any (defensive)
        const uniqueSizesMap = (productData.sizes as any[]).reduce((acc: any, curr: any) => {
          const sizeKey = String(curr.size).trim();
          if (!acc[sizeKey]) {
            acc[sizeKey] = {
              size: sizeKey,
              stock: Number(curr.stock || 0) - Number(curr.reserved || 0),
              allow_backorder: curr.allow_backorder,
              expected_restock_date: curr.expected_restock_date,
              sku: curr.sku,
            };
          } else {
            acc[sizeKey].stock += Number(curr.stock || 0) - Number(curr.reserved || 0);
          }
          return acc;
        }, {});

        const productSizes = Object.values(uniqueSizesMap).sort(
          (a: any, b: any) => parseFloat(a.size) - parseFloat(b.size)
        );
        setSizes(productSizes as any);
      }
    }
  }, [productData]);

  useEffect(() => {
    if (reviewsData) {
      setReviews(reviewsData.reviews);
      setReviewStats(reviewsData.statistics);
    }
  }, [reviewsData]);

  useEffect(() => {
    if (purchaseData !== undefined) {
      setHasPurchased(purchaseData);
    }
  }, [purchaseData]);

  useEffect(() => {
    if (productError) {
      setError('Không thể tải thông tin sản phẩm');
    }
  }, [productError]);

  // Save to Recently Viewed
  useEffect(() => {
    if (product) {
      try {
        const viewedItem = {
          id: product.id,
          slug: product.slug || String(product.id),
          name: product.name,
          category: product.category,
          price:
            product.msrpPrice || product.msrp_price || product.priceCache || product.price || 0,
          sale_price:
            (product.priceCache || product.price_cache) &&
            (product.msrpPrice || product.msrp_price) &&
            (product.priceCache || product.price_cache)! <
              (product.msrpPrice || product.msrp_price)!
              ? product.priceCache || product.price_cache
              : undefined,
          image_url: product.imageUrl || product.image_url || '/placeholder.png',
          is_new_arrival: product.isNewArrival || product.is_new_arrival,
        };

        const stored = localStorage.getItem('recently_viewed');
        let current: any[] = stored ? JSON.parse(stored) : [];

        // Remove duplicate if exists
        current = current.filter((p: any) => String(p.id) !== String(product.id));

        // Add to front
        current.unshift(viewedItem);

        // Limit to 6
        if (current.length > 6) current = current.slice(0, 6);

        localStorage.setItem('recently_viewed', JSON.stringify(current));
      } catch (e) {
        console.error('Error saving recently viewed:', e);
      }
    }
  }, [product]);

  if (productLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col md:flex-row gap-8">
          <div className="w-full md:w-1/2">
            <div className="aspect-square bg-gray-200 rounded-lg animate-pulse"></div>
          </div>
          <div className="w-full md:w-1/2 space-y-4">
            <div className="h-8 bg-gray-200 rounded animate-pulse w-3/4"></div>
            <div className="h-6 bg-gray-200 rounded animate-pulse w-1/2"></div>
            <div className="h-8 bg-gray-200 rounded animate-pulse w-1/3"></div>
            <div className="h-32 bg-gray-200 rounded animate-pulse"></div>
          </div>
        </div>
      </div>
    );
  }

  if (productError) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 text-center">
        <div className="bg-zinc-50 border border-zinc-200 rounded-lg p-6">
          <h2 className="text-lg font-semibold text-zinc-800 mb-2">Đã xảy ra lỗi</h2>
          <p className="text-zinc-600">{error || 'Không thể tải thông tin sản phẩm'}</p>
        </div>
      </div>
    );
  }

  if (!productData) {
    return notFound();
  }

  // Assign productData to product for the rest of the component
  // (Or use productData directly, but keeping product variable for minimal changes)
  const activeProduct = product || productData;

  // Xác định giá hiển thị
  const displayPrice =
    (activeProduct as any).msrpPrice ||
    (activeProduct as any).msrp_price ||
    (activeProduct as any).priceCache ||
    (activeProduct as any).price ||
    0;
  const salePrice =
    ((activeProduct as any).priceCache || (activeProduct as any).price_cache) &&
    ((activeProduct as any).msrpPrice || (activeProduct as any).msrp_price) &&
    ((activeProduct as any).priceCache || (activeProduct as any).price_cache)! <
      ((activeProduct as any).msrpPrice || (activeProduct as any).msrp_price)!
      ? (activeProduct as any).priceCache || (activeProduct as any).price_cache
      : activeProduct.sale_price;

  const discountPercent =
    salePrice && displayPrice > salePrice
      ? Math.round(((displayPrice - salePrice) / displayPrice) * 100)
      : 0;

  // formatPrice removed, use formatCurrency from @/lib/date-utils

  const handleWishlist = async () => {
    if (!user) {
      showAlert({
        title: 'Xác nhận thông tin',
        message: t.common?.login || 'Vui lòng đăng nhập để xem hoặc thêm vào danh sách yêu thích',
        type: 'auth',
        onConfirm: () => router.push('/sign-in'),
      });
      return;
    }

    if (!activeProduct) return;

    setWishlistLoading(true);
    try {
      if (inWishlist) {
        await removeFromWishlist(initialProductId);
      } else {
        await addToWishlist({
          id: String(activeProduct.id),
          slug: activeProduct.slug,
          name: activeProduct.name,
          category: activeProduct.category,
          price: Number(
            (activeProduct as any).msrp_price ||
              (activeProduct as any).msrpPrice ||
              (activeProduct as any).price ||
              0
          ),
          sale_price: salePrice,
          image_url:
            (activeProduct as any).imageUrl ||
            (activeProduct as any).image_url ||
            '/placeholder.png',
          is_new_arrival: !!(
            (activeProduct as any).isNewArrival || (activeProduct as any).is_new_arrival
          ),
        });
      }
    } catch (error) {
      console.error('Error updating wishlist:', error);
    } finally {
      setWishlistLoading(false);
    }
  };

  const handleCompare = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!activeProduct) return;

    if (inCompare) {
      removeFromCompare(activeProduct.id);
    } else {
      addToCompare({
        id: String(activeProduct.id),
        slug: activeProduct.slug,
        name: activeProduct.name,
        category: activeProduct.category,
        price: Number(
          (activeProduct as any).msrp_price ||
            (activeProduct as any).msrpPrice ||
            (activeProduct as any).price ||
            0
        ),
        msrp_price: (activeProduct as any).msrpPrice || (activeProduct as any).msrp_price,
        sale_price: salePrice,
        image_url:
          (activeProduct as any).imageUrl || (activeProduct as any).image_url || '/placeholder.png',
        is_new_arrival: !!(
          (activeProduct as any).isNewArrival || (activeProduct as any).is_new_arrival
        ),
      });
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!user) {
      showAlert({
        title: 'Xác nhận thông tin',
        message: t.reviews.login_req,
        type: 'auth',
        onConfirm: () => router.push('/sign-in'),
      });
      return;
    }

    if (!reviewForm.comment.trim()) {
      showAlert({
        title: 'Thông báo',
        message: t.reviews.content_placeholder,
        type: 'info',
      });
      return;
    }

    setSubmittingReview(true);

    try {
      const response = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user.id,
          productId: initialProductId,
          rating: reviewForm.rating,
          title: reviewForm.title,
          comment: reviewForm.comment,
        }),
      });

      const result = await response.json();

      if (result.success) {
        // Upload media if any
        if (reviewMediaFiles.length > 0 && result.data?.reviewId) {
          const formData = new FormData();
          formData.append('reviewId', result.data.reviewId.toString());
          reviewMediaFiles.forEach((file) => {
            formData.append('media', file);
          });

          await fetch('/api/reviews/media', {
            method: 'POST',
            body: formData,
          });
        }

        showAlert({
          title: 'Thành công',
          message: t.reviews.success,
          type: 'success',
        });
        setShowReviewForm(false);
        setReviewForm({ rating: 5, title: '', comment: '' });
        setReviewMediaFiles([]);
        // Invalidate reviews to refetch
        queryClient.invalidateQueries({ queryKey: ['reviews', initialProductId] });
      } else {
        toast.error(result.message || t.common?.error || 'Error');
      }
    } catch (error) {
      console.error('Error submitting review:', error);
      toast.error(t.common?.error || 'Error');
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleEditReview = async (reviewId: number) => {
    if (!user) return;

    setSubmittingReview(true);

    try {
      const response = await fetch('/api/reviews', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reviewId,
          userId: user.id,
          rating: editForm.rating,
          title: editForm.title,
          comment: editForm.comment,
        }),
      });

      const result = await response.json();

      if (result.success) {
        showAlert({
          title: 'Thành công',
          message: result.message || t.common?.success || 'Cập nhật thành công',
          type: 'success',
        });
        setEditingReviewId(null);
        // Invalidate reviews to refetch
        queryClient.invalidateQueries({ queryKey: ['reviews', initialProductId] });
      } else {
        showAlert({
          title: 'Lỗi',
          message: result.message || t.common?.error || 'Đã xảy ra lỗi',
          type: 'error',
        });
      }
    } catch (error) {
      console.error('Error updating review:', error);
      showAlert({
        title: 'Lỗi',
        message: t.common?.error || 'Đã xảy ra lỗi',
        type: 'error',
      });
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleDeleteReview = async (reviewId: number) => {
    if (!user) return;

    showAlert({
      title: 'Xác nhận xóa',
      message: t.reviews.delete_confirm || 'Bạn có chắc chắn muốn xóa đánh giá này?',
      confirmText: 'Xóa',
      cancelText: 'Hủy',
      onConfirm: async () => {
        try {
          const response = await fetch(`/api/reviews?reviewId=${reviewId}&userId=${user.id}`, {
            method: 'DELETE',
          });

          const result = await response.json();

          if (result.success) {
            showAlert({
              title: 'Thành công',
              message: result.message || t.common?.success || 'Xóa thành công',
              type: 'success',
            });
            // Invalidate reviews to refetch
            queryClient.invalidateQueries({ queryKey: ['reviews', initialProductId] });
          } else {
            showAlert({
              title: 'Lỗi',
              message: result.message || t.common?.error || 'Đã xảy ra lỗi',
              type: 'error',
            });
          }
        } catch (error) {
          console.error('Error deleting review:', error);
          showAlert({
            title: 'Lỗi',
            message: t.common?.error || 'Đã xảy ra lỗi',
            type: 'error',
          });
        }
      },
    });
  };

  const handleHelpful = async (reviewId: number) => {
    if (!user) {
      showAlert({
        title: 'Xác nhận thông tin',
        message: t.reviews?.login_req || 'Vui lòng đăng nhập để thực hiện chức năng này',
        type: 'auth',
        onConfirm: () => router.push('/sign-in'),
      });
      return;
    }

    const isLiked = likedReviews.includes(reviewId);
    const action = isLiked ? 'unlike' : 'like';

    // Optimistic update
    setReviews((prev) =>
      prev.map((r) =>
        r.id === reviewId
          ? {
              ...r,
              helpful_count: isLiked ? Math.max(0, r.helpful_count - 1) : r.helpful_count + 1,
            }
          : r
      )
    );

    // Update local state and localStorage
    const newLikedReviews = isLiked
      ? likedReviews.filter((id) => id !== reviewId)
      : [...likedReviews, reviewId];

    setLikedReviews(newLikedReviews);
    localStorage.setItem('liked_reviews', JSON.stringify(newLikedReviews));

    try {
      await fetch('/api/reviews/helpful', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reviewId, action }),
      });
    } catch (error) {
      console.error('Failed to update helpful status:', error);
      // Revert on error (optional, skipping for simplicity)
    }
  };

  const startEditReview = (review: Review) => {
    setEditingReviewId(review.id);
    setEditForm({
      rating: review.rating,
      title: review.title,
      comment: review.comment,
    });
  };

  const goToPrevImage = () => {
    setCurrentImageIndex((prev) => (prev === 0 ? productImages.length - 1 : prev - 1));
  };

  const goToNextImage = () => {
    setCurrentImageIndex((prev) => (prev === productImages.length - 1 ? 0 : prev + 1));
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="no-print">
        <div className="flex flex-col lg:flex-row gap-8">
          <div className="w-full lg:w-1/2">
            {/* Image Gallery - Sticky on desktop */}
            <div className="flex flex-col-reverse lg:flex-row gap-4 lg:sticky lg:top-4">
              {/* Thumbnail List */}
              <div className="flex flex-row lg:flex-col gap-2 overflow-x-auto w-full lg:w-20 shrink-0 pb-2 lg:pb-0">
                {productImages.map((media, index) => (
                  <button
                    key={`${index}-${media.url}`}
                    onClick={() => setCurrentImageIndex(index)}
                    className={`relative w-16 h-16 lg:w-auto lg:h-auto shrink-0 aspect-square overflow-hidden rounded-lg bg-gray-100 dark:bg-zinc-800 border-2 transition-all ${
                      currentImageIndex === index
                        ? 'border-black dark:border-white'
                        : 'border-transparent hover:border-gray-300 dark:hover:border-zinc-700'
                    }`}
                  >
                    {media.type === 'video' ? (
                      <div className="w-full h-full flex items-center justify-center bg-gray-900">
                        <Video className="text-white w-6 h-6" />
                      </div>
                    ) : (
                      media.url && (
                        <Image
                          src={media.url || '/placeholder.png'}
                          alt={`${activeProduct.name} ${index + 1}`}
                          fill
                          className="object-cover"
                          unoptimized={media.url?.startsWith('http')}
                        />
                      )
                    )}
                  </button>
                ))}
              </div>

              {/* Main Image with Navigation */}
              <div className="flex-1 relative aspect-square overflow-hidden rounded-lg bg-gray-100 group">
                {productImages[currentImageIndex]?.type === 'video' ? (
                  <div className="relative w-full h-full bg-black flex items-center justify-center">
                    <video
                      src={productImages[currentImageIndex].url}
                      className="w-full h-full object-contain"
                      controls
                      autoPlay
                      muted
                      loop
                      playsInline
                    />
                  </div>
                ) : (
                  <Image
                    src={
                      productImages[currentImageIndex]?.url ||
                      (activeProduct as any).imageUrl ||
                      (activeProduct as any).image_url ||
                      '/placeholder.png'
                    }
                    alt={activeProduct.name}
                    fill
                    className="object-cover"
                    priority
                    unoptimized={(
                      productImages[currentImageIndex]?.url ||
                      (activeProduct as any).imageUrl ||
                      (activeProduct as any).image_url ||
                      ''
                    ).startsWith('http')}
                  />
                )}

                {/* Badges */}
                {!!(
                  (activeProduct as any).isNewArrival || (activeProduct as any).is_new_arrival
                ) && (
                  <div className="absolute top-4 left-4 bg-black text-white px-3 py-1 text-sm font-medium rounded z-10">
                    {t.product.new || 'Mới'}
                  </div>
                )}
                {discountPercent > 0 && (
                  <div className="absolute top-4 right-4 bg-red-600 text-white px-3 py-1 text-sm font-medium rounded z-10">
                    -{discountPercent}%
                  </div>
                )}

                {/* Navigation Buttons */}
                {productImages.length > 1 && (
                  <>
                    <button
                      onClick={goToPrevImage}
                      className="absolute left-4 top-1/2 -translate-y-1/2 bg-white/80 hover:bg-white p-3 rounded-full shadow-lg opacity-0 group-hover:opacity-100 transition-opacity z-10"
                      aria-label="Previous image"
                    >
                      <ChevronLeft className="w-6 h-6" />
                    </button>
                    <button
                      onClick={goToNextImage}
                      className="absolute right-4 top-1/2 -translate-y-1/2 bg-white/80 hover:bg-white p-3 rounded-full shadow-lg opacity-0 group-hover:opacity-100 transition-opacity z-10"
                      aria-label="Next image"
                    >
                      <ChevronRight className="w-6 h-6" />
                    </button>
                  </>
                )}

                {/* Image Counter */}
                {productImages.length > 1 && (
                  <div className="absolute bottom-4 right-4 bg-black/60 text-white px-3 py-1 text-sm rounded z-10">
                    {currentImageIndex + 1} / {productImages.length}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="w-full lg:w-1/2">
            <div className="space-y-6">
              <div className="flex items-start justify-between">
                <div>
                  <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
                    {activeProduct.name}
                  </h1>
                  <p className="text-lg text-gray-500 uppercase tracking-wide">
                    {activeProduct.category}
                  </p>
                </div>
              </div>
              <div className="text-2xl font-bold">
                {salePrice ? (
                  <div className="flex items-center space-x-3">
                    <span className="text-[#e01f3d] font-bold">{formatCurrency(salePrice)}</span>
                    <span className="text-gray-500 line-through text-lg">
                      {formatCurrency(displayPrice)}
                    </span>
                    <span className="bg-red-50 text-red-600 text-sm px-2 py-1 rounded font-medium border border-red-100">
                      Tiết kiệm {formatCurrency(displayPrice - salePrice)}
                    </span>
                  </div>
                ) : (
                  <span className="text-gray-900 dark:text-white">
                    {formatCurrency(displayPrice)}
                  </span>
                )}
              </div>

              {/* Dynamic Color Swatches */}
              {(activeProduct as any).colors && (activeProduct as any).colors.length > 0 && (
                <div className="border-t pt-6">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-sm font-black uppercase tracking-wider text-zinc-900 dark:text-zinc-100">
                      Màu Sắc:{' '}
                      <span className="text-zinc-500 font-medium normal-case">
                        {selectedColor?.colorName || (activeProduct as any).colors[0]?.colorName}
                      </span>
                    </h3>
                  </div>
                  <div className="flex flex-wrap gap-2.5">
                    {(activeProduct as any).colors.map((c: any, idx: number) => {
                      const isSelected =
                        (selectedColor?.colorName ||
                          (activeProduct as any).colors[0]?.colorName) === c.colorName;
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setSelectedColor(c)}
                          className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-2 border-2 ${
                            isSelected
                              ? 'border-black dark:border-white bg-zinc-900 text-white dark:bg-white dark:text-black shadow-md scale-105'
                              : 'border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:border-zinc-400'
                          }`}
                        >
                          <span
                            className="w-4 h-4 rounded-full border border-black/20 shrink-0 shadow-inner"
                            style={{ backgroundColor: c.colorCode || '#000000' }}
                          />
                          <span>{c.colorName}</span>
                          {isSelected && <Check className="w-3.5 h-3.5" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div
                ref={sizeSectionRef}
                className={`border-t pt-6 transition-all rounded-2xl p-2.5 ${
                  sizeHighlight
                    ? 'ring-2 ring-red-500 bg-red-50/50 dark:bg-red-950/20 shadow-lg animate-pulse'
                    : ''
                }`}
              >
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-semibold">{t.product.select_size}</h3>
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => {
                        setShowAiSizeModal(true);
                        setAiSizeResult(null);
                      }}
                      className="text-sm font-medium text-black dark:text-white bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5"
                    >
                      <Sparkles
                        size={14}
                        className="text-zinc-800 dark:text-zinc-200 animate-pulse"
                      />
                      {t.product.ai_size_advisor}
                    </button>
                    <button
                      onClick={() => setShowSizeGuide(true)}
                      className="text-sm font-medium underline hover:text-gray-600 transition-colors"
                    >
                      Bảng size
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2">
                  {sizes.map((sizeObj, idx) => (
                    <button
                      key={`size-${sizeObj.size}-${idx}`}
                      className={`border-2 px-4 py-3 rounded-lg text-center font-medium transition-all ${
                        sizeObj.stock <= 0 && !sizeObj.allow_backorder
                          ? 'opacity-30 cursor-not-allowed border-gray-200 dark:border-zinc-800 text-gray-400'
                          : selectedSize === sizeObj.size
                            ? 'border-black dark:border-white bg-black dark:bg-white text-white dark:text-black'
                            : 'border-gray-300 dark:border-zinc-700 hover:border-gray-400 dark:hover:border-zinc-500 text-gray-900 dark:text-gray-100'
                      }`}
                      disabled={sizeObj.stock <= 0 && !sizeObj.allow_backorder}
                      onClick={() => setSelectedSize(sizeObj.size)}
                    >
                      <div className="text-base">{sizeObj.size}</div>
                      {sizeObj.stock <= 0 ? (
                        sizeObj.allow_backorder ? (
                          <div className="text-xs mt-1 text-zinc-500 font-bold">Đặt trước</div>
                        ) : (
                          <div className="text-xs mt-1">{t.product.out_of_stock}</div>
                        )
                      ) : (
                        <div
                          className={`text-xs mt-1 ${selectedSize === sizeObj.size ? 'text-white dark:text-black' : 'text-gray-500 dark:text-gray-400'}`}
                        >
                          {t.product.left_in_stock} {sizeObj.stock}
                        </div>
                      )}
                    </button>
                  ))}
                </div>
                {selectedSize &&
                  (() => {
                    const sizeObj = sizes.find((s) => s.size === selectedSize);
                    return (
                      <div className="mt-4 flex items-center justify-between text-sm text-gray-600">
                        <p>
                          Selected:{' '}
                          <span className="font-medium text-black dark:text-white">
                            {selectedSize}
                          </span>
                        </p>
                        {sizeObj?.sku && (
                          <p>
                            SKU: <span className="font-mono text-gray-500">{sizeObj.sku}</span>
                          </p>
                        )}
                      </div>
                    );
                  })()}
              </div>

              {activeProduct.description && (
                <div className="border-t pt-6">
                  <h3 className="text-lg font-semibold mb-3">{t.product.description}</h3>
                  <p className="text-gray-600 leading-relaxed">{activeProduct.description}</p>
                </div>
              )}

              {/* NEW: Dynamic Specifications (EAV) */}
              {activeProduct.attributes && activeProduct.attributes.length > 0 && (
                <div className="border-t pt-6">
                  <h3 className="text-lg font-semibold mb-3">Thông số sản phẩm</h3>
                  <div className="grid grid-cols-1 gap-y-2">
                    {activeProduct.attributes.map(
                      (
                        attr: { name: string; option_label?: string; value_text?: string },
                        idx: number
                      ) => (
                        <div
                          key={idx}
                          className="flex justify-between py-2 border-b border-gray-50 text-sm"
                        >
                          <span className="text-gray-500 font-medium">{attr.name}</span>
                          <span className="text-black dark:text-white font-semibold">
                            {attr.option_label || attr.value_text || '—'}
                          </span>
                        </div>
                      )
                    )}
                  </div>
                </div>
              )}

              <div className="border-t pt-6 space-y-4">
                <div className="flex flex-col sm:flex-row gap-3">
                  <AddToCartButton
                    productId={
                      typeof activeProduct.id === 'number'
                        ? activeProduct.id
                        : parseInt(activeProduct.id as string)
                    }
                    size={selectedSize || ''}
                    color={
                      selectedColor?.colorName ||
                      (activeProduct as any).colors?.[0]?.colorName ||
                      ''
                    }
                    disabled={!selectedSize && sizes.length > 0}
                    className="flex-1"
                  >
                    {t.product.add_to_cart}
                  </AddToCartButton>

                  <button
                    onClick={handleBuyNow}
                    disabled={(!selectedSize && sizes.length > 0) || buyingNow}
                    className="flex-1 py-4 px-6 rounded-full bg-gradient-to-r from-red-600 to-amber-600 hover:from-red-700 hover:to-amber-700 active:scale-[0.98] text-white font-bold flex items-center justify-center gap-2 transition-all duration-200 shadow-lg shadow-red-500/25 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Zap className="w-5 h-5 fill-current text-yellow-300" />
                    {buyingNow ? 'Đang xử lý...' : language === 'en' ? 'Buy Now' : 'Mua Ngay'}
                  </button>
                </div>

                <div className="flex flex-col sm:flex-row gap-4 mb-4">
                  <button
                    onClick={handleWishlist}
                    disabled={wishlistLoading}
                    className={`flex-1 py-4 px-6 rounded-full border-2 font-medium flex items-center justify-center gap-2 transition-all duration-300 ${
                      inWishlist
                        ? 'border-red-500 bg-red-50 dark:bg-red-950/20 text-red-500 hover:bg-red-100 dark:hover:bg-red-950/40'
                        : 'border-gray-200 dark:border-zinc-700 hover:border-red-500 text-black dark:text-white hover:text-red-500'
                    } hover:scale-[1.02] group`}
                  >
                    <Heart
                      className={`w-5 h-5 transition-colors duration-200 ${inWishlist ? 'fill-red-500 text-red-500' : 'text-gray-400 group-hover:text-red-500 group-hover:fill-red-500'}`}
                    />
                    {inWishlist ? t.product.in_wishlist : t.product.add_to_wishlist}
                  </button>

                  <button
                    onClick={handleCompare}
                    className={`flex-1 py-4 px-6 rounded-full border-2 font-medium flex items-center justify-center gap-2 transition-all duration-300 ${
                      inCompare
                        ? 'border-black dark:border-white bg-black dark:bg-white text-white dark:text-black hover:bg-gray-800 dark:hover:bg-gray-200'
                        : 'border-gray-200 dark:border-zinc-700 hover:border-black dark:hover:border-white text-black dark:text-white'
                    } hover:scale-[1.02]`}
                  >
                    <GitCompareArrows className="w-5 h-5" />
                    {inCompare ? 'Bỏ so sánh' : 'So sánh'}
                  </button>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-4 border-t border-b border-gray-100">
                  <SocialShare productName={activeProduct.name} />
                  <button
                    onClick={() => window.print()}
                    className="flex items-center gap-2 text-sm font-medium text-gray-500 hover:text-black dark:hover:text-white transition-colors"
                  >
                    <Printer className="w-4 h-4" />
                    <span>In chi tiết</span>
                  </button>
                </div>
              </div>

              <div className="border-t pt-6 space-y-3 text-sm text-gray-600">
                <div className="flex items-center">
                  <Package className="w-5 h-5 mr-2" />
                  {t.product.free_shipping}
                </div>
                <div className="flex items-center">
                  <RotateCcw className="w-5 h-5 mr-2" />
                  {t.product.free_return}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Reviews Section */}
        <div className="mt-16 border-t pt-12 no-print">
          <div className="flex justify-between items-center mb-8">
            <h2 className="text-2xl font-bold uppercase">{t.product.reviews}</h2>
            {user && hasPurchased && (
              <button
                onClick={() => setShowReviewForm(!showReviewForm)}
                className="px-6 py-2 border border-black rounded-full hover:bg-black hover:text-white transition-colors"
              >
                {t.product.write_review}
              </button>
            )}
          </div>

          {/* Purchase requirement message */}
          {user && !hasPurchased && !purchaseLoading && (
            <div className="bg-zinc-50 border border-zinc-200 rounded-lg p-4 mb-6">
              <p className="text-sm text-zinc-800">
                <strong>{t.common?.note || 'Note'}:</strong> {t.reviews.purchase_req}
              </p>
            </div>
          )}

          {!user && (
            <div className="bg-zinc-50 border border-zinc-200 rounded-lg p-4 mb-6">
              <p className="text-sm text-zinc-800">{t.reviews.login_req}</p>
            </div>
          )}

          {/* Review Stats */}
          {reviewStats && reviewStats.total_reviews > 0 && (
            <div className="bg-gray-50 rounded-lg p-6 mb-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="text-center">
                  <div className="text-5xl font-bold mb-2">
                    {(reviewStats.average_rating || 0).toFixed(1)}
                  </div>
                  <div className="flex justify-center mb-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        size={24}
                        className={
                          star <= Math.round(reviewStats.average_rating)
                            ? 'text-amber-400 fill-amber-400'
                            : 'text-gray-300'
                        }
                      />
                    ))}
                  </div>
                  <p className="text-gray-600">
                    {reviewStats.total_reviews} {t.product.reviews}
                  </p>
                </div>

                <div className="space-y-2">
                  {[
                    { stars: 5, count: reviewStats.five_star },
                    { stars: 4, count: reviewStats.four_star },
                    { stars: 3, count: reviewStats.three_star },
                    { stars: 2, count: reviewStats.two_star },
                    { stars: 1, count: reviewStats.one_star },
                  ].map((item) => (
                    <div key={item.stars} className="flex items-center gap-2">
                      <span className="text-sm w-8">{item.stars} ⭐</span>
                      <div className="flex-1 bg-gray-200 rounded-full h-2">
                        <div
                          className="bg-zinc-400 h-2 rounded-full"
                          style={{
                            width: `${reviewStats.total_reviews > 0 ? (item.count / reviewStats.total_reviews) * 100 : 0}%`,
                          }}
                        />
                      </div>
                      <span className="text-sm text-gray-600 w-12 text-right">{item.count}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Review Form */}
          {showReviewForm && (
            <form onSubmit={handleSubmitReview} className="bg-gray-50 rounded-lg p-6 mb-8">
              <h3 className="font-bold text-lg mb-4">{t.reviews.write}</h3>

              <div className="mb-4">
                <label className="block font-medium mb-2">{t.reviews.rating}</label>
                <div className="flex gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setReviewForm({ ...reviewForm, rating: star })}
                      className="text-3xl"
                    >
                      {star <= reviewForm.rating ? '⭐' : '☆'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mb-4">
                <label className="block font-medium mb-2">{t.reviews.review_title}</label>
                <input
                  type="text"
                  value={reviewForm.title}
                  onChange={(e) => setReviewForm({ ...reviewForm, title: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-black"
                  placeholder={t.reviews.review_title_placeholder}
                />
              </div>

              <div className="mb-4">
                <label className="block font-medium mb-2">{t.reviews.content}</label>
                <textarea
                  value={reviewForm.comment}
                  onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-black h-32"
                  placeholder={t.reviews.content_placeholder}
                  required
                />
              </div>

              <div className="mb-4">
                <label className="block font-medium mb-2">{t.reviews.media}</label>
                <ReviewMediaUpload
                  onMediaChange={(files) => setReviewMediaFiles(files)}
                  maxImages={5}
                  maxVideos={1}
                />
              </div>

              <div className="flex gap-3">
                <button
                  type="submit"
                  disabled={submittingReview}
                  className="px-6 py-2 bg-black text-white rounded-full hover:bg-gray-800 transition-colors disabled:bg-gray-400"
                >
                  {submittingReview ? t.reviews.submitting : t.reviews.submit}
                </button>
                <button
                  type="button"
                  onClick={() => setShowReviewForm(false)}
                  className="px-6 py-2 border border-gray-300 rounded-full hover:border-black transition-colors"
                >
                  {t.common?.cancel || 'Hủy'}
                </button>
              </div>
            </form>
          )}

          {/* Reviews List */}
          <div className="space-y-6">
            {reviews.length > 0 ? (
              reviews.map((review) => (
                <div key={review.id} className="border-b pb-6">
                  {editingReviewId === review.id ? (
                    /* Edit Form */
                    <div className="bg-gray-50 p-4 rounded-lg">
                      <div className="mb-4">
                        <label className="block font-medium mb-2">Đánh giá *</label>
                        <div className="flex gap-2">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <button
                              key={star}
                              type="button"
                              onClick={() => setEditForm({ ...editForm, rating: star })}
                              className="text-3xl focus:outline-none"
                            >
                              {star <= editForm.rating ? '⭐' : '☆'}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="mb-4">
                        <label className="block font-medium mb-2">Tiêu đề (tùy chọn)</label>
                        <input
                          type="text"
                          value={editForm.title}
                          onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-black"
                          placeholder="Tóm tắt đánh giá của bạn"
                        />
                      </div>

                      <div className="mb-4">
                        <label className="block font-medium mb-2">Nội dung đánh giá *</label>
                        <textarea
                          value={editForm.comment}
                          onChange={(e) => setEditForm({ ...editForm, comment: e.target.value })}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-black h-32"
                          placeholder="Chia sẻ trải nghiệm của bạn về sản phẩm này"
                          required
                        />
                      </div>

                      <div className="flex gap-3">
                        <button
                          onClick={() => handleEditReview(review.id)}
                          disabled={submittingReview || !editForm.comment.trim()}
                          className="px-6 py-2 bg-black text-white rounded-full hover:bg-gray-800 transition-colors disabled:bg-gray-400"
                        >
                          {submittingReview ? 'Đang lưu...' : 'Lưu thay đổi'}
                        </button>
                        <button
                          onClick={() => setEditingReviewId(null)}
                          className="px-6 py-2 border border-gray-300 rounded-full hover:border-black transition-colors"
                        >
                          Hủy
                        </button>
                      </div>
                    </div>
                  ) : (
                    /* Display Review */
                    <>
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <div className="flex items-center gap-3 mb-1">
                            <div className="w-8 h-8 rounded-full overflow-hidden bg-gray-200 border border-white shadow-sm flex-shrink-0">
                              {review.user_avatar ? (
                                <Image
                                  src={review.user_avatar}
                                  alt={review.user_name || 'Avatar'}
                                  width={32}
                                  height={32}
                                  className="w-full h-full object-cover"
                                  unoptimized={review.user_avatar.startsWith('http')}
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center bg-black text-white text-xs font-bold">
                                  {(review.user_name && review.user_name.trim() !== ''
                                    ? review.user_name
                                    : 'U'
                                  )
                                    .charAt(0)
                                    .toUpperCase()}
                                </div>
                              )}
                            </div>
                            <span className="font-bold text-gray-900 dark:text-gray-100 leading-none">
                              {review.user_name && review.user_name !== '0'
                                ? review.user_name
                                : 'Người dùng ẩn danh'}
                            </span>
                            {review.is_verified_purchase && (
                              <span className="text-xs bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 px-2 py-1 rounded">
                                ✓ {t.reviews.verified_purchase}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="flex">
                              {[1, 2, 3, 4, 5].map((star) => (
                                <span key={star} className="text-zinc-400">
                                  {star <= review.rating ? '⭐' : '☆'}
                                </span>
                              ))}
                            </div>
                            <span className="text-sm text-gray-500">
                              {formatDate(review.created_at)}
                            </span>
                          </div>
                        </div>

                        {user && user.id === review.user_id && (
                          <div className="flex gap-2">
                            <button
                              onClick={() => startEditReview(review)}
                              className="text-sm text-zinc-600 hover:text-zinc-800"
                            >
                              Sửa
                            </button>
                            <button
                              onClick={() => handleDeleteReview(review.id)}
                              className="text-sm text-red-600 hover:text-red-700 font-medium"
                            >
                              Xóa
                            </button>
                          </div>
                        )}
                      </div>

                      {review.title && <h4 className="font-medium mb-2">{review.title}</h4>}

                      <p className="text-gray-700 mb-2">
                        {translatedReviews[review.id] || review.comment}
                      </p>
                      {/* AI Auto-Translation Button */}
                      <button
                        onClick={() => translateReview(review.id, review.comment)}
                        disabled={translatingReviews[review.id]}
                        className="flex items-center gap-1.5 text-xs text-zinc-400 hover:text-indigo-600 transition-colors mb-3 disabled:opacity-50"
                        title={
                          language === 'vi'
                            ? 'Dịch sang tiếng Anh bằng AI'
                            : 'Translate to Vietnamese with AI'
                        }
                      >
                        <Languages
                          size={12}
                          className={translatingReviews[review.id] ? 'animate-spin' : ''}
                        />
                        {translatingReviews[review.id]
                          ? language === 'vi'
                            ? 'Đang dịch...'
                            : 'Translating...'
                          : translatedReviews[review.id]
                            ? language === 'vi'
                              ? 'Xem gốc'
                              : 'Show original'
                            : language === 'vi'
                              ? 'Dịch sang EN'
                              : 'Translate to VI'}
                      </button>

                      {/* Review Media */}
                      {review.media && review.media.length > 0 && (
                        <div className="grid grid-cols-4 gap-2 mb-4">
                          {review.media.map((media) => (
                            <div
                              key={media.id}
                              className="relative aspect-square rounded-lg overflow-hidden bg-gray-100"
                            >
                              {media.media_type === 'image' ? (
                                <Image
                                  src={media.media_url}
                                  alt="Review image"
                                  fill
                                  className="object-cover"
                                  unoptimized
                                />
                              ) : (
                                <video
                                  src={media.media_url}
                                  controls
                                  className="w-full h-full object-cover"
                                />
                              )}
                            </div>
                          ))}
                        </div>
                      )}

                      {review.admin_reply && (
                        <div className="mt-3 p-3 bg-zinc-50 rounded border border-zinc-200">
                          <p className="text-sm font-medium text-zinc-900">Trả lời từ cửa hàng:</p>
                          <p className="text-sm text-zinc-800 mt-1">{review.admin_reply}</p>
                        </div>
                      )}

                      <button
                        onClick={() => handleHelpful(review.id)}
                        className={`text-sm transition-colors flex items-center gap-1 ${
                          likedReviews.includes(review.id)
                            ? 'text-zinc-600 font-medium'
                            : 'text-gray-600 hover:text-black'
                        }`}
                      >
                        <ThumbsUp
                          size={14}
                          className={likedReviews.includes(review.id) ? 'fill-current' : ''}
                        />
                        Hữu ích ({review.helpful_count})
                      </button>
                    </>
                  )}
                </div>
              ))
            ) : (
              <p className="text-gray-500 text-center py-8">{t.product.no_reviews_yet}</p>
            )}
          </div>
        </div>

        {/* Related & Recently Viewed & Shop The Look */}
        {activeProduct && (
          <div className="mt-12 space-y-8 no-print">
            <ShopTheLook
              currentProduct={{
                id: Number(activeProduct.id),
                name: activeProduct.name,
                price: Number(activeProduct.price_cache || activeProduct.price || 0),
                image: activeProduct.image_url || activeProduct.imageUrl || '/placeholder.png',
                category: activeProduct.category || 'Giày',
              }}
            />
            <ProductRecommendations currentProductId={Number(activeProduct.id)} />
            <RecentlyViewed />
          </div>
        )}

        <SizeGuide isOpen={showSizeGuide} onClose={() => setShowSizeGuide(false)} />

        {/* AI Size Recommendation Modal */}
        {showAiSizeModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black bg-opacity-50 p-4 backdrop-blur-sm">
            <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
              {/* Header */}
              <div className="p-6 border-b flex justify-between items-center bg-zinc-50">
                <div>
                  <h3 className="text-lg font-bold text-zinc-900 flex items-center gap-1.5">
                    <Sparkles className="w-5 h-5 text-zinc-800" />
                    {t.product.shoe_size.title}
                  </h3>
                  <p className="text-xs text-zinc-500 mt-1">{t.product.shoe_size.desc}</p>
                </div>
                <button
                  onClick={() => setShowAiSizeModal(false)}
                  className="text-zinc-400 hover:text-zinc-600 transition-colors text-2xl"
                >
                  &times;
                </button>
              </div>

              {/* Form Content */}
              <form
                onSubmit={handleAiSizeRecommend}
                className="flex-1 overflow-y-auto p-6 space-y-4"
              >
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-zinc-700 ml-1">
                      {t.product.shoe_size.foot_length}
                    </label>
                    <input
                      type="number"
                      required
                      step="0.1"
                      min="15"
                      max="35"
                      value={footLength}
                      onChange={(e) => setFootLength(parseFloat(e.target.value))}
                      className="w-full px-4 py-2.5 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:ring-2 focus:ring-black outline-none transition-all font-semibold"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-zinc-700 ml-1">
                      {t.product.shoe_size.foot_width}
                    </label>
                    <input
                      type="number"
                      required
                      step="0.1"
                      min="5"
                      max="20"
                      value={footWidth}
                      onChange={(e) => setFootWidth(parseFloat(e.target.value))}
                      className="w-full px-4 py-2.5 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:ring-2 focus:ring-black outline-none transition-all font-semibold"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={aiSizeLoading}
                  className="w-full bg-black hover:bg-zinc-800 text-white py-3 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-all active:scale-[0.99] disabled:bg-zinc-300"
                >
                  {aiSizeLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      {t.product.shoe_size.analyzing}
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      {t.product.shoe_size.analyze_btn}
                    </>
                  )}
                </button>

                {/* AI Result Card */}
                {aiSizeResult && (
                  <div className="mt-6 p-5 bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 space-y-3 animate-fade-in">
                    <div className="flex justify-between items-center">
                      <span className="text-xs font-bold text-zinc-500">
                        {t.product.shoe_size.suggested_size}
                      </span>
                      <span className="text-xl font-black text-black dark:text-white bg-white dark:bg-zinc-800 px-3 py-1 rounded-xl shadow-sm border dark:border-zinc-700">
                        {aiSizeResult.recommendedSize}
                      </span>
                    </div>

                    <div className="flex justify-between items-center text-xs">
                      <span className="font-semibold text-zinc-500">
                        {t.product.shoe_size.confidence}
                      </span>
                      <span
                        className={`font-black uppercase tracking-wider px-2 py-0.5 rounded ${
                          aiSizeResult.confidence === 'High'
                            ? 'bg-green-100 text-green-800'
                            : aiSizeResult.confidence === 'Medium'
                              ? 'bg-yellow-100 text-yellow-800'
                              : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {aiSizeResult.confidence}
                      </span>
                    </div>

                    <div className="h-px bg-zinc-200 my-2" />

                    <div className="space-y-1 text-xs">
                      <span className="font-bold text-zinc-500 block">
                        {t.product.shoe_size.ai_reason}
                      </span>
                      <p className="text-zinc-700 leading-relaxed">{aiSizeResult.reason}</p>
                    </div>

                    <div className="p-3 bg-zinc-900 text-white rounded-xl text-xs space-y-1">
                      <span className="font-black text-zinc-400 uppercase text-[9px] tracking-wider block">
                        {t.product.shoe_size.brand_advice}
                      </span>
                      <p className="leading-relaxed italic">"{aiSizeResult.advice}"</p>
                    </div>
                  </div>
                )}

                {/* Footer buttons */}
                <div className="pt-4 border-t flex justify-end gap-3 bg-white">
                  <button
                    type="button"
                    onClick={() => setShowAiSizeModal(false)}
                    className="px-6 py-2 border border-zinc-200 text-zinc-700 rounded-xl text-xs font-bold hover:bg-zinc-50 transition-colors uppercase"
                  >
                    {t.product.shoe_size.close}
                  </button>
                  {aiSizeResult && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedSize(aiSizeResult.recommendedSize);
                        setShowAiSizeModal(false);
                      }}
                      className="px-6 py-2 bg-black text-white rounded-xl text-xs font-bold hover:bg-zinc-800 transition-colors uppercase"
                    >
                      {t.product.shoe_size.apply}
                    </button>
                  )}
                </div>
              </form>
            </div>
          </div>
        )}
      </div>

      {/* Product Print Catalog (Visible only on print) */}
      <div className="hidden print:block bg-white p-0">
        <ProductPrintSection product={activeProduct} selectedSize={selectedSize} />
      </div>

      <style jsx global>{`
        @media print {
          /* Global layout cleanups */
          header,
          footer,
          nav,
          aside,
          .no-print {
            display: none !important;
          }

          @page {
            size: A4;
            margin: 10mm;
          }

          body {
            background-color: #fff !important;
            margin: 0 !important;
            padding: 0 !important;
            -webkit-print-color-adjust: exact;
          }

          .print-catalog-root {
            width: 100%;
          }
        }
      `}</style>

      {/* AI Size & Back In Stock Modals */}
      {activeProduct && (
        <>
          <AISizeRecommenderModal
            isOpen={showAiSizeModal}
            onClose={() => setShowAiSizeModal(false)}
            productName={activeProduct.name}
            category={activeProduct.category || 'Thời trang'}
          />
          <BackInStockModal
            isOpen={showBackInStockModal}
            onClose={() => setShowBackInStockModal(false)}
            productId={Number(activeProduct.id)}
            productName={activeProduct.name}
            size={selectedSize || undefined}
          />
        </>
      )}
    </div>
  );
}

// Dedicated component for professional product catalog printing
function ProductPrintSection({
  product,
  selectedSize,
}: {
  product: any;
  selectedSize: string | null;
}) {
  return (
    <div className="max-w-4xl mx-auto py-10 px-8 text-black print-catalog-root border">
      {/* Header */}
      <div className="flex justify-between items-center border-b-2 border-black pb-6 mb-8">
        <div>
          <h1 className="text-4xl font-bold toan-heading tracking-tighter">TOAN Store</h1>
          <p className="text-sm text-gray-500 italic mt-1 uppercase tracking-widest">
            Product Catalog / Spec Sheet
          </p>
        </div>
        <div className="text-right">
          <p className="text-xs font-bold text-gray-600">
            Printed: {new Date().toLocaleDateString('vi-VN')}
          </p>
        </div>
      </div>

      {/* Main product overview */}
      <div className="grid grid-cols-12 gap-8 border-b pb-8 mb-8">
        <div className="col-span-5">
          <div className="aspect-square relative rounded-xl overflow-hidden border border-gray-200">
            <Image
              src={product.imageUrl || product.image_url || '/placeholder.png'}
              alt={product.name}
              fill
              className="object-cover"
              unoptimized
            />
          </div>
        </div>
        <div className="col-span-7 flex flex-col justify-between">
          <div>
            <div className="text-xs font-bold text-gray-600 uppercase tracking-widest mb-1">
              {product.category}
            </div>
            <h2 className="text-2xl font-bold mb-3">{product.name}</h2>
            <div className="text-xl font-bold mb-4">
              {product.msrp_price || product.price
                ? formatCurrency(product.msrp_price || product.price)
                : 'Liên hệ'}
            </div>

            {selectedSize && (
              <div className="p-3 bg-gray-100 rounded text-sm font-bold flex justify-between">
                <span>Kích thước đã chọn:</span>
                <span>{selectedSize}</span>
              </div>
            )}

            <div className="space-y-4 pt-2">
              <h3 className="font-bold border-b pb-2 text-sm uppercase text-gray-500 tracking-wider">
                Mô tả sản phẩm
              </h3>
              <p className="text-sm leading-relaxed text-gray-700 whitespace-pre-line">
                {product.description || 'Không có mô tả sản phẩm.'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Specs / Attributes */}
      {product.attributes && product.attributes.length > 0 && (
        <div className="mt-12">
          <h3 className="font-bold border-b-2 border-black pb-3 mb-4 text-lg uppercase tracking-wider">
            Thông số kỹ thuật / Specifications
          </h3>
          <div className="grid grid-cols-2 gap-x-12 gap-y-3">
            {product.attributes.map((attr: any, idx: number) => (
              <div
                key={idx}
                className="flex justify-between items-center py-2 border-b border-gray-100 italic text-sm"
              >
                <span className="text-gray-600 font-medium">{attr.name}</span>
                <span className="font-bold text-gray-800">
                  {attr.option_label || attr.value_text || '—'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Footer info */}
      <div className="mt-20 pt-8 border-t border-gray-100 text-center space-y-2">
        <p className="text-xs text-gray-600 dark:text-zinc-400">
          © 2026 TOAN Store. Tất cả quyền được bảo lưu.
        </p>
        <p className="text-[10px] text-gray-500 dark:text-zinc-400 italic">
          Lưu ý: Giá cả và thông số sản phẩm có thể thay đổi tùy theo thời điểm thực tế.
        </p>
      </div>
    </div>
  );
}
