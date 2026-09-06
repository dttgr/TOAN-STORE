'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import AdminLayout from '@/components/admin/AdminLayout';
import Link from 'next/link';
import AdminMediaUpload from '@/components/admin/AdminMediaUpload';
import { Sparkles, Layers, Check, Palette, Plus, Trash2, Link2, Search } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useLanguage } from '@/contexts/LanguageContext';
import {
  CATEGORY_PRESETS,
  CategoryPresetConfig,
  detectCategoryPreset,
} from '@/lib/constants/categoryPresets';
import { POPULAR_NIKE_COLORS, ColorPreset } from '@/lib/constants/colors';

interface ColorItem {
  colorName: string;
  colorCode: string;
  imageUrl?: string;
}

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
  selected_sizes: string[];
  attributes: Record<string, string>;
  colors: ColorItem[];
}

interface CategoryOption {
  id: number;
  name: string;
  slug: string;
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
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [currentPreset, setCurrentPreset] = useState<CategoryPresetConfig>(CATEGORY_PRESETS.shoes);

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
    selected_sizes: ['39', '40', '41', '42'],
    attributes: {},
    colors: [],
  });

  // AI Pricing Suggestion State
  // AI Pricing Suggestion State
  const [loadingPricing, setLoadingPricing] = useState(false);
  const [pricingError, setPricingError] = useState<string | null>(null);
  const [pricingSuggestion, setPricingSuggestion] = useState<{
    recommendedPrice: number;
    priceChangePercent: number;
    reason: string;
    campaignIdea: string;
  } | null>(null);

  // Related Products State
  const [relatedList, setRelatedList] = useState<any[]>([]);
  const [loadingRelated, setLoadingRelated] = useState(false);
  const [addingRelated, setAddingRelated] = useState(false);
  const [relatedSearchQuery, setRelatedSearchQuery] = useState('');
  const [relatedSearchResults, setRelatedSearchResults] = useState<any[]>([]);
  const [selectedRelatedProduct, setSelectedRelatedProduct] = useState<any | null>(null);
  const [selectedRelationType, setSelectedRelationType] = useState<
    'related' | 'cross_sell' | 'up_sell' | 'accessory'
  >('related');
  const [showRelatedDropdown, setShowRelatedDropdown] = useState(false);

  const fetchRelatedProducts = async () => {
    if (!productId) return;
    setLoadingRelated(true);
    try {
      const res = await fetch(`/api/admin/products/related?productId=${productId}`);
      const data = await res.json();
      if (data.success) {
        setRelatedList(data.data || []);
      }
    } catch {
      console.error('Failed to load related products');
    } finally {
      setLoadingRelated(false);
    }
  };

  const handleSearchRelatedProducts = async (q: string) => {
    setRelatedSearchQuery(q);
    if (!q.trim()) {
      setRelatedSearchResults([]);
      setShowRelatedDropdown(false);
      return;
    }
    try {
      const res = await fetch(`/api/admin/products?search=${encodeURIComponent(q)}&limit=10`);
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        // Exclude current product
        const filtered = data.data.filter((p: any) => String(p.id) !== String(productId));
        setRelatedSearchResults(filtered);
        setShowRelatedDropdown(true);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleAddRelatedProduct = async () => {
    if (!selectedRelatedProduct || !productId) {
      toast.error(isEn ? 'Please select a product first' : 'Vui lòng chọn một sản phẩm trước');
      return;
    }
    setAddingRelated(true);
    try {
      const res = await fetch('/api/admin/products/related', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId: Number(productId),
          relatedProductId: selectedRelatedProduct.id,
          relationType: selectedRelationType,
          position: relatedList.length + 1,
          isManual: 1,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toast.success(isEn ? 'Related product added' : 'Đã thêm sản phẩm liên quan');
        setSelectedRelatedProduct(null);
        setRelatedSearchQuery('');
        setShowRelatedDropdown(false);
        fetchRelatedProducts();
      } else {
        toast.error(data.message || (isEn ? 'Failed to add relation' : 'Thêm liên kết thất bại'));
      }
    } catch {
      toast.error(isEn ? 'Server connection error' : 'Lỗi kết nối máy chủ');
    } finally {
      setAddingRelated(false);
    }
  };

  const handleDeleteRelatedProduct = async (relationId: number) => {
    try {
      const res = await fetch(`/api/admin/products/related?id=${relationId}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toast.success(isEn ? 'Relation removed' : 'Đã xóa liên kết');
        fetchRelatedProducts();
      } else {
        toast.error(data.message || (isEn ? 'Failed to delete' : 'Xóa thất bại'));
      }
    } catch {
      toast.error(isEn ? 'Server connection error' : 'Lỗi kết nối máy chủ');
    }
  };

  // Load Categories & Product Details
  useEffect(() => {
    async function loadData() {
      if (!productId) return;
      fetchRelatedProducts();
      try {
        // 1. Load Categories
        const catRes = await fetch('/api/admin/categories');
        const catData = await catRes.json();
        let catList: CategoryOption[] = [];
        if (catData.success && Array.isArray(catData.data)) {
          catList = catData.data;
          setCategories(catList);
        }

        // 2. Load Product Details
        const response = await fetch(`/api/admin/products/${productId}`);
        const result = await response.json();

        if (result.success || response.ok) {
          const product = result.data || result;

          let imageUrl = '';
          let mainMediaType: 'image' | 'video' = 'image';
          const galleryData: { url: string; type: 'image' | 'video' }[] = [];

          if (product.images && product.images.length > 0) {
            const mainImage = product.images.find((img: any) => img.is_main === 1);
            if (mainImage) {
              imageUrl = mainImage.url;
              mainMediaType = mainImage.media_type || 'image';
            } else {
              imageUrl = product.images[0].url;
              mainMediaType = product.images[0].media_type || 'image';
            }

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
          }

          const catId = product.categoryId || product.category_id || 1;
          const currentCat = catList.find((c) => c.id === catId);
          if (currentCat) {
            updateCategoryPreset(currentCat, false);
          }

          setFormData({
            name: product.name || '',
            sku: product.sku || '',
            description: product.description || '',
            price_cache: product.price_cache || 0,
            msrp_price: product.msrp_price || 0,
            category_id: catId,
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
            selected_sizes: product.variants?.map((v: any) => v.size).filter(Boolean) || [
              '39',
              '40',
              '41',
              '42',
            ],
            attributes: {},
            colors: Array.isArray(product.colors)
              ? product.colors.map((c: any) => ({
                  colorName: c.colorName,
                  colorCode: c.colorCode || '#000000',
                  imageUrl: c.imageUrl,
                }))
              : [{ colorName: 'Triple Black', colorCode: '#000000' }],
          });
        }
      } catch (err) {
        setError('Lỗi khi tải dữ liệu sản phẩm');
        console.error(err);
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, [productId]);

  const updateCategoryPreset = async (category: CategoryOption, resetSizes = true) => {
    const fallbackPreset = detectCategoryPreset(`${category.name} ${category.slug}`);

    try {
      const res = await fetch(`/api/categories/${category.id}/attributes`);
      const data = await res.json();
      if (data.success && data.data) {
        const customAttrs = data.data.customAttributes;
        if (Array.isArray(customAttrs) && customAttrs.length > 0) {
          setCurrentPreset({
            ...fallbackPreset,
            attributes: customAttrs.map((a: any) => ({
              name: a.name,
              nameEn: a.name,
              type: a.type || 'select',
              options: Array.isArray(a.options) ? a.options : [],
            })),
          });
          if (resetSizes) {
            setFormData((prev) => ({
              ...prev,
              category_id: category.id,
              selected_sizes: fallbackPreset.availableSizes.slice(0, 4),
            }));
          }
          return;
        }
      }
    } catch (e) {
      console.warn('Could not fetch custom attributes', e);
    }

    setCurrentPreset(fallbackPreset);
    if (resetSizes) {
      setFormData((prev) => ({
        ...prev,
        category_id: category.id,
        selected_sizes: fallbackPreset.availableSizes.slice(0, 4),
      }));
    }
  };

  const handleCategoryChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const catId = parseInt(e.target.value, 10);
    const cat = categories.find((c) => c.id === catId);
    if (cat) {
      updateCategoryPreset(cat, true);
    } else {
      setFormData((prev) => ({ ...prev, category_id: catId }));
    }
  };

  const [customSizeInput, setCustomSizeInput] = useState('');

  const toggleSizeSelection = (size: string) => {
    setFormData((prev) => {
      const exists = prev.selected_sizes.includes(size);
      const newSizes = exists
        ? prev.selected_sizes.filter((s) => s !== size)
        : [...prev.selected_sizes, size];
      return { ...prev, selected_sizes: newSizes };
    });
  };

  const handleAddCustomSize = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = customSizeInput.trim().toUpperCase();
    if (!trimmed) return;
    if (!formData.selected_sizes.includes(trimmed)) {
      setFormData((prev) => ({
        ...prev,
        selected_sizes: [...prev.selected_sizes, trimmed],
      }));
      if (!currentPreset.availableSizes.includes(trimmed)) {
        setCurrentPreset((prev) => ({
          ...prev,
          availableSizes: [...prev.availableSizes, trimmed],
        }));
      }
    }
    setCustomSizeInput('');
  };

  const handleSelectAllSizes = () => {
    setFormData((prev) => ({
      ...prev,
      selected_sizes: [...currentPreset.availableSizes],
    }));
  };

  const handleDeselectAllSizes = () => {
    setFormData((prev) => ({
      ...prev,
      selected_sizes: [],
    }));
  };

  const toggleColorPreset = (color: { name: string; code: string }) => {
    setFormData((prev) => {
      const exists = prev.colors.some((c) => c.colorName === color.name);
      if (exists) {
        return { ...prev, colors: prev.colors.filter((c) => c.colorName !== color.name) };
      } else {
        return {
          ...prev,
          colors: [...prev.colors, { colorName: color.name, colorCode: color.code }],
        };
      }
    });
  };

  const addCustomColor = () => {
    setFormData((prev) => ({
      ...prev,
      colors: [...prev.colors, { colorName: 'Màu mới', colorCode: '#18181B' }],
    }));
  };

  const updateColorItem = (index: number, field: keyof ColorItem, value: string) => {
    setFormData((prev) => {
      const updated = [...prev.colors];
      updated[index] = { ...updated[index], [field]: value };
      return { ...prev, colors: updated };
    });
  };

  const removeColorItem = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      colors: prev.colors.filter((_, i) => i !== index),
    }));
  };

  const handleAttributeChange = (attrName: string, value: string) => {
    setFormData((prev) => ({
      ...prev,
      attributes: {
        ...prev.attributes,
        [attrName]: value,
      },
    }));
  };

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
      const errMsg = 'Không thể kết nối tới máy chủ AI.';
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
    } else {
      setFormData((prev) => ({
        ...prev,
        [name]: type === 'number' ? parseFloat(value) || 0 : value,
      }));
    }
  };

  const handleGalleryUpdate = (index: number, url: string, type: 'image' | 'video') => {
    setFormData((prev) => {
      const updated = [...prev.gallery_images];
      updated[index] = { url, type };
      return { ...prev, gallery_images: updated };
    });
  };

  const addGalleryImage = () => {
    setFormData((prev) => ({
      ...prev,
      gallery_images: [...prev.gallery_images, ''],
    }));
  };

  const removeGalleryImage = (index: number) => {
    setFormData((prev) => {
      const updated = prev.gallery_images.filter((_, i) => i !== index);
      return { ...prev, gallery_images: updated };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');

    try {
      const normalizedGallery = formData.gallery_images
        .filter((item) => (typeof item === 'string' ? item.trim() !== '' : item.url.trim() !== ''))
        .map((item) => (typeof item === 'string' ? { url: item, type: 'image' as const } : item));

      const submissionData = {
        ...formData,
        gallery_images: normalizedGallery,
      };

      const response = await fetch(`/api/admin/products/${productId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(submissionData),
      });

      const result = await response.json();

      if (result.success || response.ok) {
        toast.success(isEn ? 'Product updated successfully' : 'Cập nhật sản phẩm thành công');
        router.push('/admin/products');
      } else {
        setError(result.error || result.message || 'Lỗi khi cập nhật sản phẩm');
      }
    } catch (err) {
      setError(isEn ? 'An error occurred' : 'Có lỗi xảy ra');
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-black" />
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="space-y-6 max-w-6xl mx-auto pb-12">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-black tracking-tight text-zinc-900 uppercase">
              {isEn ? 'Edit Product' : 'Chỉnh Sửa Sản Phẩm'}
            </h1>
            <p className="mt-1 text-sm text-zinc-500 font-medium">
              {isEn
                ? 'Update product details, colors, and multi-category attributes'
                : 'Cập nhật chi tiết sản phẩm, bảng màu sắc (Colors) và thuộc tính đa ngành hàng'}
            </p>
          </div>
          <Link href="/admin/products">
            <button className="px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-zinc-700 bg-white border border-zinc-200 rounded-full hover:bg-zinc-50 transition-colors shadow-sm">
              {isEn ? 'Back' : 'Quay lại'}
            </button>
          </Link>
        </div>

        {/* Form */}
        <div className="bg-white rounded-3xl shadow-sm border border-zinc-200/80 p-8">
          {error && (
            <div className="mb-6 p-4 bg-rose-50 border border-rose-100 text-rose-700 rounded-2xl font-medium text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-8">
            {/* 1. Tên và SKU */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-700 mb-2">
                  {isEn ? 'Product Name *' : 'Tên sản phẩm *'}
                </label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-2xl text-sm font-medium focus:ring-2 focus:ring-black focus:bg-white transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-700 mb-2">
                  SKU *
                </label>
                <input
                  type="text"
                  name="sku"
                  value={formData.sku}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-2xl text-sm font-mono font-bold focus:ring-2 focus:ring-black focus:bg-white transition-all"
                />
              </div>
            </div>

            {/* 2. Danh mục và Brand */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-700 mb-2">
                  {isEn
                    ? 'Category (Multi-Category Engine) *'
                    : 'Danh mục Sản phẩm (Đa Ngành Hàng) *'}
                </label>
                <select
                  name="category_id"
                  value={formData.category_id}
                  onChange={handleCategoryChange}
                  required
                  className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-2xl text-sm font-bold focus:ring-2 focus:ring-black focus:bg-white transition-all"
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name} ({cat.slug})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-700 mb-2">
                  Brand *
                </label>
                <select
                  name="brand_id"
                  value={formData.brand_id}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-2xl text-sm font-bold focus:ring-2 focus:ring-black focus:bg-white transition-all"
                >
                  <option value={1}>Nike</option>
                  <option value={2}>Jordan</option>
                  <option value={3}>Nike SB</option>
                  <option value={4}>Nike ACG</option>
                </select>
              </div>
            </div>

            {/* 3. Bảng Màu Sắc Sản Phẩm (Color Swatches & Palette) */}
            <div className="p-6 bg-zinc-50/80 rounded-3xl border border-zinc-200/80 space-y-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Palette className="w-5 h-5 text-zinc-900" />
                  <h3 className="text-sm font-black uppercase tracking-wider text-zinc-900">
                    {isEn ? 'Color Swatches & Options' : 'Bảng Màu Sắc Sản Phẩm (Color Swatches)'}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={addCustomColor}
                  className="text-xs font-bold uppercase tracking-wider text-black flex items-center gap-1 hover:underline"
                >
                  <Plus className="w-3.5 h-3.5" /> Thêm màu tùy chỉnh
                </button>
              </div>

              {/* Gợi ý Màu Sắc Nổi Tiếng */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-600 mb-2.5">
                  Bảng màu Nike đề xuất (Click để thêm nhanh):
                </label>
                <div className="flex flex-wrap gap-2">
                  {POPULAR_NIKE_COLORS.map((c) => {
                    const isSelected = formData.colors.some((item) => item.colorName === c.name);
                    return (
                      <button
                        key={c.name}
                        type="button"
                        onClick={() => toggleColorPreset(c)}
                        className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-2 border ${
                          isSelected
                            ? 'bg-black text-white border-black shadow-sm'
                            : 'bg-white text-zinc-700 border-zinc-200 hover:border-zinc-400'
                        }`}
                      >
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-black/20"
                          style={{ backgroundColor: c.code }}
                        />
                        {c.name}
                        {isSelected && <Check className="w-3 h-3 ml-1" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Danh sách màu đã chọn */}
              {formData.colors.length > 0 && (
                <div className="space-y-3 pt-4 border-t border-zinc-200/80">
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-600">
                    Danh sách màu đang kích hoạt ({formData.colors.length}):
                  </label>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {formData.colors.map((item, index) => (
                      <div
                        key={index}
                        className="flex items-center gap-3 p-3 bg-white rounded-2xl border border-zinc-200 shadow-sm"
                      >
                        <input
                          type="color"
                          value={item.colorCode.startsWith('#') ? item.colorCode : '#000000'}
                          onChange={(e) => updateColorItem(index, 'colorCode', e.target.value)}
                          className="w-8 h-8 rounded-full border-0 cursor-pointer p-0 shrink-0"
                          title="Chọn mã màu"
                        />
                        <input
                          type="text"
                          value={item.colorName}
                          onChange={(e) => updateColorItem(index, 'colorName', e.target.value)}
                          placeholder="Tên màu (vd: Triple Black)"
                          className="flex-1 px-3 py-1.5 bg-zinc-50 border border-zinc-200 rounded-xl text-xs font-bold focus:bg-white focus:ring-2 focus:ring-black"
                        />
                        <span className="text-[11px] font-mono text-zinc-500 font-bold uppercase">
                          {item.colorCode}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeColorItem(index)}
                          className="p-1.5 text-zinc-400 hover:text-rose-600 rounded-lg transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* 4. Thuộc tính & Kích cỡ tùy biến động */}
            <div className="p-6 bg-zinc-50/80 rounded-3xl border border-zinc-200/80 space-y-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Layers className="w-5 h-5 text-zinc-900" />
                  <h3 className="text-sm font-black uppercase tracking-wider text-zinc-900">
                    {isEn
                      ? 'Dynamic Category Attributes & Sizes'
                      : 'Thuộc Tính & Kích Cỡ Tùy Biến Theo Danh Mục'}
                  </h3>
                </div>
                <Link
                  href="/admin/categories"
                  target="_blank"
                  className="text-xs font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 hover:underline"
                >
                  {isEn ? 'Manage category attributes ↗' : 'Quản lý thuộc tính danh mục ↗'}
                </Link>
              </div>

              {/* Bộ Size Presets */}
              <div className="space-y-3">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-600">
                    {isEn ? currentPreset.sizeLabelEn : currentPreset.sizeLabel} —{' '}
                    <span className="text-zinc-400 font-normal">
                      Click để bật/tắt size ({formData.selected_sizes.length} đã chọn):
                    </span>
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleSelectAllSizes}
                      className="text-[11px] font-bold text-zinc-600 hover:text-black hover:underline"
                    >
                      {isEn ? 'Select all' : 'Chọn tất cả'}
                    </button>
                    <span className="text-zinc-300">|</span>
                    <button
                      type="button"
                      onClick={handleDeselectAllSizes}
                      className="text-[11px] font-bold text-zinc-400 hover:text-rose-600 hover:underline"
                    >
                      {isEn ? 'Deselect all' : 'Bỏ chọn hết'}
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2.5">
                  {currentPreset.availableSizes.map((size) => {
                    const isSelected = formData.selected_sizes.includes(size);
                    return (
                      <button
                        key={size}
                        type="button"
                        onClick={() => toggleSizeSelection(size)}
                        className={`px-4 py-2 rounded-xl text-xs font-black tracking-wider transition-all duration-200 flex items-center gap-1.5 ${
                          isSelected
                            ? 'bg-black text-white shadow-sm scale-105'
                            : 'bg-white text-zinc-600 border border-zinc-200 hover:border-zinc-400'
                        }`}
                      >
                        {isSelected && <Check className="w-3.5 h-3.5" />}
                        {size}
                      </button>
                    );
                  })}
                </div>

                {/* Ô nhập size tùy chỉnh */}
                <div className="flex items-center gap-2 pt-2 max-w-sm">
                  <input
                    type="text"
                    value={customSizeInput}
                    onChange={(e) => setCustomSizeInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddCustomSize();
                      }
                    }}
                    placeholder={
                      isEn
                        ? 'Add custom size (e.g. 35.5, 47, XXL)...'
                        : 'Thêm size tùy chỉnh (vd: 35.5, 47, XXL)...'
                    }
                    className="flex-1 px-3 py-2 bg-white border border-zinc-200 rounded-xl text-xs font-bold focus:ring-2 focus:ring-black"
                  />
                  <button
                    type="button"
                    onClick={handleAddCustomSize}
                    className="px-4 py-2 bg-black text-white rounded-xl text-xs font-bold hover:bg-zinc-800 transition-colors shrink-0"
                  >
                    + {isEn ? 'Add size' : 'Thêm size'}
                  </button>
                </div>
              </div>

              {/* Thuộc tính danh mục */}
              {currentPreset.attributes.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-zinc-200/60">
                  {currentPreset.attributes.map((attr) => (
                    <div key={attr.name}>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-600 mb-1.5">
                        {isEn ? attr.nameEn : attr.name}
                      </label>
                      {attr.type === 'select' && attr.options ? (
                        <select
                          value={formData.attributes[attr.name] || ''}
                          onChange={(e) => handleAttributeChange(attr.name, e.target.value)}
                          className="w-full px-3 py-2 bg-white border border-zinc-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-black"
                        >
                          <option value="">-- Mặc định --</option>
                          {attr.options.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          type="text"
                          value={formData.attributes[attr.name] || ''}
                          onChange={(e) => handleAttributeChange(attr.name, e.target.value)}
                          placeholder="Nhập thông tin..."
                          className="w-full px-3 py-2 bg-white border border-zinc-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-black"
                        />
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* 5. AI Pricing Optimizer */}
            <div className="p-5 bg-gradient-to-br from-zinc-50 to-zinc-100 rounded-3xl border border-zinc-200 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-amber-500" />
                  <span className="text-sm font-black uppercase tracking-wider text-zinc-900">
                    {isEn ? 'AI Dynamic Pricing Assistant' : 'Trợ lý Định giá Thông minh AI'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={fetchPricingSuggestion}
                  disabled={loadingPricing}
                  className="px-4 py-2 bg-black hover:bg-zinc-800 text-white font-bold text-xs rounded-full shadow-sm transition-all disabled:opacity-50"
                >
                  {loadingPricing ? 'AI đang tính...' : 'Phân tích & Đề xuất Giá'}
                </button>
              </div>

              {pricingSuggestion && (
                <div className="space-y-3 p-4 bg-white rounded-2xl border border-zinc-200">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-bold text-zinc-500">Giá đề xuất tối ưu:</span>
                    <span className="text-lg font-black text-black">
                      {new Intl.NumberFormat('vi-VN', {
                        style: 'currency',
                        currency: 'VND',
                      }).format(pricingSuggestion.recommendedPrice)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={applyRecommendedPrice}
                    className="w-full py-2 bg-black text-white rounded-xl font-bold text-xs hover:bg-zinc-800"
                  >
                    Áp dụng giá đề xuất vào Form
                  </button>
                </div>
              )}
            </div>

            {/* 6. Giá bán */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-700 mb-2">
                  {isEn ? 'Price (VND) *' : 'Giá bán thực tế (VND) *'}
                </label>
                <input
                  type="number"
                  name="price_cache"
                  value={formData.price_cache}
                  onChange={handleChange}
                  required
                  min="0"
                  className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-2xl text-sm font-bold focus:ring-2 focus:ring-black focus:bg-white transition-all"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-700 mb-2">
                  {isEn ? 'Retail MSRP Price (VND)' : 'Giá niêm yết gốc (MSRP) (VND)'}
                </label>
                <input
                  type="number"
                  name="msrp_price"
                  value={formData.msrp_price}
                  onChange={handleChange}
                  min="0"
                  className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-2xl text-sm font-bold focus:ring-2 focus:ring-black focus:bg-white transition-all"
                />
              </div>
            </div>

            {/* 7. Mô tả */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-zinc-700 mb-2">
                {isEn ? 'Description' : 'Mô tả chi tiết sản phẩm'}
              </label>
              <textarea
                name="description"
                rows={4}
                value={formData.description}
                onChange={handleChange}
                className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-2xl text-sm font-medium focus:ring-2 focus:ring-black focus:bg-white transition-all"
              />
            </div>

            {/* 8. Media */}
            <div className="p-6 bg-zinc-50/80 rounded-3xl border border-zinc-200/80 space-y-6">
              <h3 className="text-sm font-black uppercase tracking-wider text-zinc-900">
                {isEn ? 'Product Media' : 'Hình ảnh & Video Sản phẩm'}
              </h3>

              <AdminMediaUpload
                label={isEn ? 'Main Image/Video *' : 'Ảnh / Video đại diện chính *'}
                initialUrl={formData.image_url}
                initialType={formData.main_media_type || 'image'}
                onUploadComplete={(url, type) =>
                  setFormData((prev) => ({ ...prev, image_url: url, main_media_type: type }))
                }
                onRemove={() =>
                  setFormData((prev) => ({ ...prev, image_url: '', main_media_type: 'image' }))
                }
              />

              {/* Gallery */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <label className="text-xs font-bold uppercase tracking-wider text-zinc-700">
                    {isEn ? 'Gallery Images' : 'Bộ sưu tập ảnh chi tiết (Gallery)'}
                  </label>
                  <button
                    type="button"
                    onClick={addGalleryImage}
                    className="text-xs font-bold uppercase tracking-wider text-black hover:underline"
                  >
                    + {isEn ? 'Add Image' : 'Thêm ảnh phụ'}
                  </button>
                </div>

                <div className="space-y-3">
                  {formData.gallery_images.map((item, index) => (
                    <div key={index} className="p-3 bg-white rounded-2xl border border-zinc-200/80">
                      <AdminMediaUpload
                        label={isEn ? `Gallery Image ${index + 1}` : `Ảnh phụ ${index + 1}`}
                        initialUrl={typeof item === 'string' ? item : item.url}
                        initialType={typeof item === 'string' ? 'image' : item.type}
                        onUploadComplete={(url, type) => handleGalleryUpdate(index, url, type)}
                        onRemove={() => removeGalleryImage(index)}
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* SẢN PHẨM LIÊN QUAN & PHỤ KIỆN (RELATED & CROSS-SELL PRODUCTS) */}
            <div className="bg-zinc-50/50 p-6 rounded-3xl border border-zinc-200/80 space-y-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-black text-white rounded-xl">
                    <Link2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-zinc-900 uppercase tracking-wider">
                      {isEn
                        ? 'Related Products & Accessories'
                        : 'Sản phẩm Liên quan & Phụ kiện mua kèm'}
                    </h3>
                    <p className="text-xs text-zinc-500 font-medium">
                      {isEn
                        ? 'Link cross-sell, up-sell, and matching accessories for this product'
                        : 'Liên kết sản phẩm bán chéo, nâng cấp hoặc phụ kiện đi kèm để tăng doanh số'}
                    </p>
                  </div>
                </div>
                <span className="text-xs font-bold text-zinc-500 bg-zinc-200/60 px-3 py-1 rounded-full">
                  {relatedList.length} {isEn ? 'linked' : 'đã liên kết'}
                </span>
              </div>

              {/* Form thêm liên kết mới */}
              <div className="bg-white p-4 rounded-2xl border border-zinc-200 space-y-3">
                <div className="text-xs font-bold uppercase tracking-wider text-zinc-700">
                  {isEn ? 'Link New Product' : 'Thêm liên kết sản phẩm mới'}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-start">
                  {/* Tìm kiếm sản phẩm */}
                  <div className="md:col-span-6 relative">
                    <div className="relative">
                      <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-3" />
                      <input
                        type="text"
                        value={relatedSearchQuery}
                        onChange={(e) => handleSearchRelatedProducts(e.target.value)}
                        onFocus={() => {
                          if (relatedSearchResults.length > 0) setShowRelatedDropdown(true);
                        }}
                        placeholder={
                          isEn
                            ? 'Search product by name or SKU...'
                            : 'Nhập tên hoặc SKU sản phẩm cần liên kết...'
                        }
                        className="w-full pl-9 pr-3 py-2 text-xs border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-black/10 font-medium"
                      />
                    </div>

                    {showRelatedDropdown && relatedSearchResults.length > 0 && (
                      <div className="absolute z-50 left-0 right-0 mt-1 bg-white border border-zinc-200 rounded-xl shadow-xl max-h-56 overflow-y-auto divide-y divide-zinc-100">
                        {relatedSearchResults.map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => {
                              setSelectedRelatedProduct(p);
                              setRelatedSearchQuery(`${p.name} (SKU: ${p.sku})`);
                              setShowRelatedDropdown(false);
                            }}
                            className="w-full text-left p-2.5 hover:bg-zinc-50 transition-colors flex items-center gap-3 text-xs"
                          >
                            {p.primaryImage ? (
                              <img
                                src={p.primaryImage}
                                alt={p.name}
                                className="w-9 h-9 object-cover rounded-lg shrink-0 border"
                              />
                            ) : (
                              <div className="w-9 h-9 bg-zinc-100 rounded-lg shrink-0 flex items-center justify-center text-[10px] font-bold text-zinc-400">
                                No IMG
                              </div>
                            )}
                            <div className="flex-1 min-w-0">
                              <p className="font-bold text-zinc-900 truncate">{p.name}</p>
                              <p className="text-[11px] text-zinc-500 font-mono">
                                SKU: {p.sku} • {Number(p.priceCache || 0).toLocaleString()}đ
                              </p>
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Loại liên kết */}
                  <div className="md:col-span-4">
                    <select
                      value={selectedRelationType}
                      onChange={(e: any) => setSelectedRelationType(e.target.value)}
                      className="w-full px-3 py-2 text-xs border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-black/10 font-bold text-zinc-800 bg-white"
                    >
                      <option value="related">
                        {isEn ? '🔗 Similar Product (Related)' : '🔗 Sản phẩm tương tự (Related)'}
                      </option>
                      <option value="cross_sell">
                        {isEn
                          ? '🛒 Cross-Sell (Frequently Bought Together)'
                          : '🛒 Mua kèm cùng nhau (Cross-sell)'}
                      </option>
                      <option value="up_sell">
                        {isEn
                          ? '⭐ Up-Sell (Higher Tier Upgrade)'
                          : '⭐ Phiên bản nâng cấp (Up-sell)'}
                      </option>
                      <option value="accessory">
                        {isEn
                          ? '🧦 Accessory (Socks, Care Kits)'
                          : '🧦 Phụ kiện (Tất, Vệ sinh giày)'}
                      </option>
                    </select>
                  </div>

                  {/* Nút thêm */}
                  <div className="md:col-span-2">
                    <button
                      type="button"
                      disabled={addingRelated || !selectedRelatedProduct}
                      onClick={handleAddRelatedProduct}
                      className="w-full flex items-center justify-center gap-1.5 py-2 px-3 bg-black text-white rounded-xl text-xs font-bold hover:bg-zinc-800 disabled:opacity-40 transition-all shadow-xs"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      {addingRelated
                        ? isEn
                          ? 'Adding...'
                          : 'Đang thêm...'
                        : isEn
                          ? 'Add'
                          : 'Thêm'}
                    </button>
                  </div>
                </div>
              </div>

              {/* Danh sách các sản phẩm đang liên kết */}
              {loadingRelated ? (
                <div className="flex justify-center py-6">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-black" />
                </div>
              ) : relatedList.length === 0 ? (
                <div className="text-center py-8 text-xs text-zinc-400 italic bg-white rounded-2xl border border-zinc-200/60">
                  {isEn
                    ? 'No related products linked yet. Search and add products above.'
                    : 'Chưa có sản phẩm liên quan nào. Tìm kiếm và thêm sản phẩm ở trên.'}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {relatedList.map((item) => {
                    const typeLabels: Record<string, { label: string; bg: string }> = {
                      related: {
                        label: isEn ? 'Similar' : 'Tương tự',
                        bg: 'bg-zinc-100 text-zinc-800 border-zinc-200',
                      },
                      cross_sell: {
                        label: isEn ? 'Cross-Sell' : 'Bán kèm',
                        bg: 'bg-blue-50 text-blue-800 border-blue-200',
                      },
                      up_sell: {
                        label: isEn ? 'Up-Sell' : 'Nâng cấp',
                        bg: 'bg-purple-50 text-purple-800 border-purple-200',
                      },
                      accessory: {
                        label: isEn ? 'Accessory' : 'Phụ kiện',
                        bg: 'bg-emerald-50 text-emerald-800 border-emerald-200',
                      },
                    };
                    const typeConfig = typeLabels[item.relationType] || typeLabels.related;

                    return (
                      <div
                        key={item.id}
                        className="bg-white p-3 rounded-2xl border border-zinc-200 flex items-center justify-between gap-3 shadow-xs hover:border-zinc-300 transition-all"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          {item.relatedProductImage ? (
                            <img
                              src={item.relatedProductImage}
                              alt={item.relatedProductName || ''}
                              className="w-11 h-11 object-cover rounded-xl shrink-0 border border-zinc-100"
                            />
                          ) : (
                            <div className="w-11 h-11 bg-zinc-100 rounded-xl shrink-0 flex items-center justify-center text-[10px] font-bold text-zinc-400">
                              No IMG
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-zinc-900 truncate">
                              {item.relatedProductName || `Product #${item.relatedProductId}`}
                            </p>
                            <p className="text-[11px] text-zinc-400 font-mono">
                              SKU: {item.relatedProductSku || '—'} •{' '}
                              <span className="font-bold text-zinc-700">
                                {Number(item.relatedProductPrice || 0).toLocaleString()}đ
                              </span>
                            </p>
                            <div className="flex items-center gap-1.5 mt-1">
                              <span
                                className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-md border ${typeConfig.bg}`}
                              >
                                {typeConfig.label}
                              </span>
                              <span className="text-[10px] text-zinc-400 font-medium">
                                {item.isManual === 1 ? (
                                  <span className="text-zinc-500">
                                    ✏️ {isEn ? 'Manual' : 'Thủ công'}
                                  </span>
                                ) : (
                                  <span className="text-indigo-600">
                                    ✨ {isEn ? 'AI Vector' : 'AI Gợi ý'}
                                  </span>
                                )}
                              </span>
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleDeleteRelatedProduct(item.id)}
                          className="p-2 text-zinc-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-all shrink-0"
                          title={isEn ? 'Remove relation' : 'Xóa liên kết'}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Checkbox Trạng thái */}
            <div className="flex items-center gap-6">
              <label className="flex items-center gap-2 text-sm font-bold text-zinc-800 cursor-pointer">
                <input
                  type="checkbox"
                  name="is_new_arrival"
                  checked={formData.is_new_arrival}
                  onChange={handleChange}
                  className="w-4 h-4 rounded text-black focus:ring-black"
                />
                {isEn ? 'Mark as New Arrival' : 'Sản phẩm mới (New Arrival)'}
              </label>

              <label className="flex items-center gap-2 text-sm font-bold text-zinc-800 cursor-pointer">
                <input
                  type="checkbox"
                  name="is_active"
                  checked={formData.is_active}
                  onChange={handleChange}
                  className="w-4 h-4 rounded text-black focus:ring-black"
                />
                {isEn ? 'Active (In business)' : 'Đang kinh doanh (Active)'}
              </label>
            </div>

            {/* Nút Submit */}
            <div className="flex gap-4 pt-6 border-t border-zinc-200">
              <button
                type="submit"
                disabled={saving}
                className="px-8 py-3.5 bg-black text-white text-xs font-black uppercase tracking-widest rounded-full hover:bg-zinc-800 disabled:opacity-50 transition-all shadow-md active:scale-95"
              >
                {saving
                  ? isEn
                    ? 'Saving...'
                    : 'Đang lưu...'
                  : isEn
                    ? 'Update Product'
                    : 'Cập Nhật Sản Phẩm'}
              </button>
              <Link href="/admin/products">
                <button
                  type="button"
                  className="px-8 py-3.5 text-xs font-black uppercase tracking-widest text-zinc-700 bg-zinc-100 rounded-full hover:bg-zinc-200 transition-all active:scale-95"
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
