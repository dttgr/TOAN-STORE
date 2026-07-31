'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import AdminLayout from '@/components/admin/AdminLayout';
import Link from 'next/link';
import AdminMediaUpload from '@/components/admin/AdminMediaUpload';
import { Sparkles } from 'lucide-react';
import { toast } from 'react-hot-toast';

import { useLanguage } from '@/contexts/LanguageContext';

interface ProductFormData {
  name: string;
  sku: string;
  description: string;
  price_cache: number;
  msrp_price: number;
  category_id: number;
  brand_id: number;
  is_new_arrival: boolean;
  is_active: boolean;
  image_url: string;
  main_media_type?: 'image' | 'video';
  gallery_images: ({ url: string; type: 'image' | 'video' } | string)[];
}

export default function EditProductPage() {
  const router = useRouter();
  const params = useParams();
  const productId = params?.id;
  const { language } = useLanguage();
  const isEn = language === 'en';

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [formData, setFormData] = useState<ProductFormData>({
    name: '',
    sku: '',
    description: '',
    price_cache: 0,
    msrp_price: 0,
    category_id: 1,
    brand_id: 1,
    is_new_arrival: false,
    is_active: true,
    image_url: '',
    main_media_type: 'image',
    gallery_images: [],
  });

  // AI Pricing Suggestion State
  const [loadingPricing, setLoadingPricing] = useState(false);
  const [pricingError, setPricingError] = useState<string | null>(null);
  const [pricingSuggestion, setPricingSuggestion] = useState<{
    recommendedPrice: number;
    priceChangePercent: number;
    reason: string;
    campaignIdea: string;
  } | null>(null);

  useEffect(() => {
    if (!productId) return;

    const fetchProduct = async () => {
      try {
        const response = await fetch(`/api/admin/products/${productId}`);
        const result = await response.json();

        if (result.success || response.ok) {
          const product = result.data || result;

          // Extract image URL from various sources
          let imageUrl = '';
          let mainMediaType: 'image' | 'video' = 'image';
          const galleryData: { url: string; type: 'image' | 'video' }[] = [];

          if (product.images && product.images.length > 0) {
            // Find main image or use first image
            const mainImage = product.images.find((img: any) => img.is_main === 1);
            if (mainImage) {
              imageUrl = mainImage.url;
              mainMediaType = mainImage.media_type || 'image';
            } else {
              imageUrl = product.images[0].url;
              mainMediaType = product.images[0].media_type || 'image';
            }

            // Get gallery images
            product.images.forEach((img: any) => {
              if (img.is_main === 0) {
                galleryData.push({
                  url: img.url,
                  type: img.media_type || 'image',
                });
              }
            });
          } else if (product.image_url) {
            imageUrl = product.image_url;
          } else if (product.featured_image) {
            imageUrl = product.featured_image;
          }

          setFormData({
            name: product.name || '',
            sku: product.sku || '',
            description: product.description || '',
            price_cache: product.price_cache || 0,
            msrp_price: product.msrp_price || 0,
            category_id: product.categoryId || product.category_id || 1,
            brand_id: product.brandId || product.brand_id || 1,
            is_new_arrival:
              product.isNewArrival === 1 ||
              product.isNewArrival === true ||
              product.is_new_arrival === 1 ||
              product.is_new_arrival === true,
            is_active:
              product.isActive === 1 ||
              product.isActive === true ||
              product.is_active === 1 ||
              product.is_active === true,
            image_url: imageUrl,
            main_media_type: mainMediaType,
            gallery_images: galleryData,
          });
        }
      } catch (err) {
        setError('Lỗi khi tải sản phẩm');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchProduct();
  }, [productId]);

  const fetchPricingSuggestion = async () => {
    if (!productId) return;
    setLoadingPricing(true);
    setPricingError(null);
    setPricingSuggestion(null);
    try {
      const res = await fetch(`/api/admin/ai/dynamic-pricing?productId=${productId}`);
      const data = await res.json();
      if (data.success) {
        setPricingSuggestion(data.data);
        toast.success('Đã nhận đề xuất giá từ AI!');
      } else {
        const errMsg = data.error || data.message || 'Lỗi khi lấy đề xuất định giá.';
        setPricingError(errMsg);
        toast.error(errMsg, { duration: 6000 });
      }
    } catch (error) {
      const errMsg = 'Không thể kết nối tới máy chủ API. Kiểm tra lại mạng hoặc Docker logs.';
      setPricingError(errMsg);
      toast.error(errMsg);
    } finally {
      setLoadingPricing(false);
    }
  };

  const applyRecommendedPrice = () => {
    if (!pricingSuggestion) return;
    setFormData((prev) => ({
      ...prev,
      price_cache: pricingSuggestion.recommendedPrice,
    }));
    toast.success('Đã áp dụng giá đề xuất vào Form!');
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value, type } = e.target;

    if (type === 'checkbox') {
      setFormData((prev) => ({
        ...prev,
        [name]: (e.target as HTMLInputElement).checked,
      }));
    } else if (type === 'number') {
      setFormData((prev) => ({
        ...prev,
        [name]: parseFloat(value),
      }));
    } else {
      setFormData((prev) => ({
        ...prev,
        [name]: value,
      }));
    }
  };

  const handleGalleryUpdate = (index: number, url: string, type: 'image' | 'video') => {
    const newGallery = [...formData.gallery_images];
    newGallery[index] = { url, type };
    setFormData((prev) => ({ ...prev, gallery_images: newGallery }));
  };

  const addGalleryImage = () => {
    setFormData((prev) => ({
      ...prev,
      gallery_images: [...prev.gallery_images, { url: '', type: 'image' }],
    }));
  };

  const removeGalleryImage = (index: number) => {
    const newGallery = formData.gallery_images.filter((_, i) => i !== index);
    setFormData((prev) => ({ ...prev, gallery_images: newGallery }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');

    try {
      const submissionData = {
        ...formData,
        is_new_arrival: Boolean(formData.is_new_arrival),
        is_active: Boolean(formData.is_active),
      };

      const response = await fetch(`/api/admin/products/${productId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(submissionData),
      });

      const result = await response.json();

      if (result.success || response.ok) {
        router.push('/admin/products');
      } else {
        setError(result.error || result.message || 'Lỗi khi cập nhật sản phẩm');
      }
    } catch (err) {
      setError('Có lỗi xảy ra');
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
            <p className="mt-2 text-gray-600">Đang tải...</p>
          </div>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-zinc-900">
              {isEn ? 'Edit Product' : 'Chỉnh sửa sản phẩm'}
            </h1>
            <p className="mt-1 text-sm text-zinc-500">
              {isEn ? 'Update product details' : 'Cập nhật thông tin sản phẩm'}
            </p>
          </div>
          <Link href="/admin/products">
            <button className="px-4 py-2 text-zinc-700 border border-zinc-200 rounded-lg hover:bg-gray-50">
              {isEn ? 'Back' : 'Quay lại'}
            </button>
          </Link>
        </div>

        {/* Form */}
        <div className="bg-white rounded-lg shadow p-6">
          {error && (
            <div className="mb-4 p-4 bg-rose-50 border border-rose-100 text-rose-700 rounded-lg font-medium text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Tên sản phẩm */}
            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1">
                {isEn ? 'Product Name *' : 'Tên sản phẩm *'}
              </label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                required
                className="w-full px-4 py-2 border border-zinc-200 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent"
              />
            </div>

            {/* SKU */}
            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1">SKU *</label>
              <input
                type="text"
                name="sku"
                value={formData.sku}
                onChange={handleChange}
                required
                className="w-full px-4 py-2 border border-zinc-200 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent"
              />
            </div>

            {/* Mô tả */}
            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1">
                {isEn ? 'Description' : 'Mô tả'}
              </label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleChange}
                rows={4}
                className="w-full px-4 py-2 border border-zinc-200 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent"
              />
            </div>

            {/* AI Dynamic Pricing Widget */}
            <div className="p-5 bg-zinc-50 border border-zinc-200 rounded-2xl space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-black animate-pulse" />
                  <span className="font-bold text-zinc-900 text-sm">
                    {isEn
                      ? 'AI Pricing & Promotion Recommendation'
                      : 'Gợi ý Định giá & Khuyến mãi AI'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={fetchPricingSuggestion}
                  disabled={loadingPricing}
                  className="px-4 py-2 bg-black hover:bg-zinc-800 text-white font-bold text-xs rounded-xl shadow-sm transition-all disabled:opacity-50"
                >
                  {loadingPricing
                    ? isEn
                      ? 'AI Calculating...'
                      : 'AI đang tính toán...'
                    : isEn
                      ? 'Analyze & Suggest'
                      : 'Phân tích & Đề xuất'}
                </button>
              </div>

              {/* Error Banner */}
              {pricingError && !pricingSuggestion && (
                <div className="flex items-start gap-3 p-4 bg-red-50 border border-red-200 rounded-xl">
                  <span className="text-red-500 text-lg leading-none mt-0.5">⚠️</span>
                  <div>
                    <p className="text-xs font-bold text-red-700 mb-0.5">
                      {isEn ? 'Failed to fetch AI suggestions' : 'Không thể lấy đề xuất AI'}
                    </p>
                    <p className="text-xs text-red-600 leading-relaxed">{pricingError}</p>
                  </div>
                </div>
              )}

              {pricingSuggestion && (
                <div className="space-y-3 p-4 bg-white rounded-xl border border-zinc-200 animate-in fade-in slide-in-from-top-2 duration-300">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-[10px] uppercase font-bold text-zinc-400">
                        {isEn ? 'Suggested Price' : 'Giá đề xuất'}
                      </p>
                      <p className="text-lg font-extrabold text-zinc-950">
                        {new Intl.NumberFormat(isEn ? 'en-US' : 'vi-VN', {
                          style: 'currency',
                          currency: 'VND',
                        }).format(pricingSuggestion.recommendedPrice)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase font-bold text-zinc-400">
                        {isEn ? 'Change' : 'Thay đổi'}
                      </p>
                      <p className="text-base font-extrabold flex items-center gap-1 text-zinc-900">
                        {pricingSuggestion.priceChangePercent > 0 ? '+' : ''}
                        {pricingSuggestion.priceChangePercent}%
                      </p>
                    </div>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase font-bold text-zinc-400">
                      {isEn ? 'Pricing Reason' : 'Lý do định giá'}
                    </p>
                    <p className="text-sm text-zinc-700 leading-relaxed mt-0.5">
                      {pricingSuggestion.reason}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase font-bold text-zinc-400">
                      {isEn ? 'Marketing Campaign Suggestion' : 'Gợi ý Chiến dịch Marketing'}
                    </p>
                    <p className="text-xs text-zinc-700 bg-zinc-50 p-2 rounded-lg border border-zinc-200 mt-1 font-medium italic">
                      💡 {pricingSuggestion.campaignIdea}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={applyRecommendedPrice}
                    className="w-full mt-2 py-2 bg-zinc-950 text-white rounded-lg hover:bg-zinc-800 transition-colors font-bold text-xs"
                  >
                    {isEn ? 'Apply suggested price to Form' : 'Áp dụng giá đề xuất vào Form'}
                  </button>
                </div>
              )}
            </div>

            {/* Giá sản phẩm */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-zinc-700 mb-1">
                  {isEn ? 'Price (base price) *' : 'Giá bán (base price) *'}
                </label>
                <input
                  type="number"
                  name="price_cache"
                  value={formData.price_cache}
                  onChange={handleChange}
                  required
                  step="0.01"
                  min="0"
                  className="w-full px-4 py-2 border border-zinc-200 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-zinc-700 mb-1">
                  {isEn ? 'Retail Price (msrp)' : 'Giá gốc (retail price)'}
                </label>
                <input
                  type="number"
                  name="msrp_price"
                  value={formData.msrp_price}
                  onChange={handleChange}
                  step="0.01"
                  min="0"
                  className="w-full px-4 py-2 border border-zinc-200 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent"
                />
              </div>
            </div>

            {/* Danh mục và Brand */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-zinc-700 mb-1">
                  {isEn ? 'Category *' : 'Danh mục *'}
                </label>
                <select
                  name="category_id"
                  value={formData.category_id}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-2 border border-zinc-200 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent"
                >
                  <option value={1}>Running</option>
                  <option value={2}>Basketball</option>
                  <option value={3}>Training</option>
                  <option value={4}>Lifestyle</option>
                  <option value={5}>Jordan</option>
                  <option value={6}>Football</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-zinc-700 mb-1">Brand *</label>
                <select
                  name="brand_id"
                  value={formData.brand_id}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-2 border border-zinc-200 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent"
                >
                  <option value={1}>Nike</option>
                  <option value={2}>Jordan</option>
                  <option value={3}>Nike SB</option>
                </select>
              </div>
            </div>

            {/* URL ảnh chính */}
            <div className="p-4 bg-gray-50 rounded-lg border border-zinc-200">
              <h3 className="text-lg font-semibold mb-4">
                {isEn ? 'Product Media' : 'Hình ảnh sản phẩm'}
              </h3>

              <div className="mb-6">
                <AdminMediaUpload
                  label={isEn ? 'Main Image/Video *' : 'Ảnh/Video chính *'}
                  initialUrl={formData.image_url}
                  initialType={formData.main_media_type || 'image'}
                  onUploadComplete={(url, type) =>
                    setFormData((prev) => ({ ...prev, image_url: url, main_media_type: type }))
                  }
                  onRemove={() =>
                    setFormData((prev) => ({ ...prev, image_url: '', main_media_type: 'image' }))
                  }
                />
              </div>

              {/* Gallery */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-sm font-medium text-zinc-700">
                    {isEn ? 'Gallery Images' : 'Ảnh phụ (Gallery)'}
                  </label>
                  <button
                    type="button"
                    onClick={addGalleryImage}
                    className="text-sm text-zinc-600 hover:text-zinc-900 font-medium"
                  >
                    + {isEn ? 'Add Image' : 'Thêm ảnh'}
                  </button>
                </div>

                <div className="space-y-4">
                  {formData.gallery_images.map((item, index) => (
                    <div
                      key={index}
                      className="flex flex-col gap-2 p-3 bg-white rounded border border-zinc-200"
                    >
                      <AdminMediaUpload
                        label={isEn ? `Gallery Image ${index + 1}` : `Ảnh phụ ${index + 1}`}
                        initialUrl={typeof item === 'string' ? item : item.url}
                        initialType={typeof item === 'string' ? 'image' : item.type}
                        onUploadComplete={(url, type) => handleGalleryUpdate(index, url, type)}
                        onRemove={() => removeGalleryImage(index)}
                      />
                    </div>
                  ))}
                  {formData.gallery_images.length === 0 && (
                    <p className="text-sm text-gray-400 italic">
                      {isEn ? 'No gallery images yet' : 'Chưa có ảnh phụ nào'}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Checkbox */}
            <div className="flex items-center">
              <input
                type="checkbox"
                name="is_new_arrival"
                checked={formData.is_new_arrival}
                onChange={handleChange}
                className="w-4 h-4 border-zinc-200 rounded focus:ring-black"
              />
              <label className="ml-2 text-sm font-medium text-zinc-700">
                {isEn ? 'Mark as New Arrival' : 'Đánh dấu là sản phẩm mới'}
              </label>
            </div>

            <div className="flex items-center">
              <input
                type="checkbox"
                name="is_active"
                checked={formData.is_active}
                onChange={handleChange}
                className="w-4 h-4 border-zinc-200 rounded focus:ring-black"
              />
              <label className="ml-2 text-sm font-medium text-zinc-700">
                {isEn ? 'Active (In business)' : 'Đang kinh doanh (Active)'}
              </label>
            </div>

            {/* Buttons */}
            <div className="flex gap-4 pt-6 border-t border-zinc-200">
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2 bg-black text-white rounded-lg hover:bg-gray-800 disabled:opacity-50"
              >
                {saving
                  ? isEn
                    ? 'Saving...'
                    : 'Đang lưu...'
                  : isEn
                    ? 'Save Changes'
                    : 'Lưu thay đổi'}
              </button>
              <Link href="/admin/products">
                <button
                  type="button"
                  className="px-6 py-2 text-zinc-700 border border-zinc-200 rounded-lg hover:bg-gray-50"
                >
                  {isEn ? 'Cancel' : 'Hủy'}
                </button>
              </Link>
            </div>
          </form>
        </div>
      </div>
    </AdminLayout>
  );
}
