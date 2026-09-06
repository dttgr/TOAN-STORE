'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import AdminLayout from '@/components/admin/AdminLayout';
import Link from 'next/link';
import { Sparkles, Layers, Tag, Check, Palette, Plus, Trash2 } from 'lucide-react';
import AdminMediaUpload from '@/components/admin/AdminMediaUpload';
import { useLanguage } from '@/contexts/LanguageContext';
import { toast } from 'react-hot-toast';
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

export default function NewProductPage() {
  const router = useRouter();
  const { language } = useLanguage();
  const isEn = language === 'en';

  const [categories, setCategories] = useState<{ id: number; name: string; slug: string }[]>([]);
  const [brands, setBrands] = useState<{ id: number; name: string }[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [fetchingData, setFetchingData] = useState(true);

  // Active Category Preset (Dynamic sizes & attributes)
  const [currentPreset, setCurrentPreset] = useState<CategoryPresetConfig>(CATEGORY_PRESETS.shoes);
  const [useCategoryPreset, setUseCategoryPreset] = useState(true);

  const [formData, setFormData] = useState<ProductFormData>({
    name: '',
    sku: '',
    description: '',
    price_cache: 0,
    msrp_price: 0,
    category_id: 0,
    brand_id: 0,
    is_new_arrival: false,
    is_active: true,
    image_url: '',
    main_media_type: 'image',
    gallery_images: [],
    selected_sizes: [],
    attributes: {},
    colors: [],
  });

  const updateCategoryPreset = async (category: { id: number; name: string; slug: string }) => {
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
          setFormData((prev) => ({
            ...prev,
            category_id: category.id,
            selected_sizes:
              prev.selected_sizes.length > 0
                ? prev.selected_sizes
                : fallbackPreset.availableSizes.slice(0, 4),
          }));
          return;
        }
      }
    } catch (e) {
      console.warn('Could not fetch custom attributes, using preset fallback', e);
    }

    setCurrentPreset(fallbackPreset);
    setFormData((prev) => ({
      ...prev,
      category_id: category.id,
      selected_sizes:
        prev.selected_sizes.length > 0
          ? prev.selected_sizes
          : fallbackPreset.availableSizes.slice(0, 4),
    }));
  };

  // Fetch Categories and Brands on mount
  useEffect(() => {
    async function loadMeta() {
      try {
        const [catRes, brandRes] = await Promise.all([
          fetch('/api/admin/categories'),
          fetch('/api/admin/brands'),
        ]);

        if (catRes.ok) {
          const catData = await catRes.json();
          if (catData.success && Array.isArray(catData.data)) {
            setCategories(catData.data);
            if (catData.data.length > 0) {
              updateCategoryPreset(catData.data[0]);
            }
          }
        }
        if (brandRes.ok) {
          const brandData = await brandRes.json();
          if (brandData.success && Array.isArray(brandData.data)) {
            setBrands(brandData.data);
          }
        }
      } catch (err) {
        console.error('Failed to load metadata:', err);
      } finally {
        setFetchingData(false);
      }
    }
    loadMeta();
  }, []);

  const handleCategoryChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const catId = parseInt(e.target.value, 10);
    const cat = categories.find((c) => c.id === catId);
    if (cat) {
      updateCategoryPreset(cat);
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
    setLoading(true);
    setError('');

    if (!formData.name.trim()) {
      setError(isEn ? 'Product name is required' : 'Vui lòng nhập tên sản phẩm');
      setLoading(false);
      return;
    }
    if (!formData.sku.trim()) {
      setError(isEn ? 'SKU is required' : 'Vui lòng nhập mã SKU');
      setLoading(false);
      return;
    }

    try {
      const normalizedGallery = formData.gallery_images
        .filter((item) => (typeof item === 'string' ? item.trim() !== '' : item.url.trim() !== ''))
        .map((item) => (typeof item === 'string' ? { url: item, type: 'image' as const } : item));

      const submissionData = {
        ...formData,
        gallery_images: normalizedGallery,
      };

      const response = await fetch('/api/admin/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(submissionData),
      });

      const result = await response.json();

      if (result.success || response.ok) {
        toast.success(isEn ? 'Product created successfully' : 'Tạo sản phẩm thành công');
        router.push('/admin/products');
      } else {
        setError(
          result.error ||
            result.message ||
            (isEn ? 'Error creating product' : 'Lỗi khi tạo sản phẩm')
        );
      }
    } catch (err) {
      setError(isEn ? 'An error occurred' : 'Có lỗi xảy ra');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6 max-w-6xl mx-auto pb-12">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-black tracking-tight text-zinc-900 uppercase">
              {isEn ? 'Create New Product' : 'Tạo Sản Phẩm Mới'}
            </h1>
            <p className="mt-1 text-sm text-zinc-500 font-medium">
              {isEn
                ? 'Multi-category apparel, shoes, colors, and accessory manager'
                : 'Hỗ trợ đa ngành hàng: Giày dép, Quần áo, Màu sắc (Color Swatches), Mũ nón, Phụ kiện'}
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
            {/* 1. Thông tin Cơ bản */}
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
                  placeholder="Nike Club Fleece Hoodie / Air Force 1..."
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
                  placeholder="NK-APP-001"
                />
              </div>
            </div>

            {/* 2. Danh mục và Thương hiệu */}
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
                  {categories.length > 0 ? (
                    categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name} ({cat.slug})
                      </option>
                    ))
                  ) : (
                    <>
                      <option value={1}>Giày Chạy Bộ (Running Shoes)</option>
                      <option value={2}>Áo Thun & Hoodie (Apparel / Tops)</option>
                      <option value={3}>Quần Thể Thao (Pants / Shorts)</option>
                      <option value={4}>Mũ & Nón (Hats / Caps)</option>
                      <option value={5}>Balo & Phụ Kiện (Bags / Accessories)</option>
                    </>
                  )}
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

            {/* 3. Phân Hệ Quản Lý Màu Sắc Đa Năng (Color Palette & Swatches) */}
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

              {/* Danh sách màu đã chọn & Tùy chỉnh chi tiết */}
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

            {/* 4. Phân Hệ Thuộc Tính & Kích Cỡ Tùy Biến Động Theo Danh Mục */}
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

              {/* Thuộc tính mở rộng đặc thù của danh mục */}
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

            {/* 5. Giá bán */}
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
                  placeholder="1500000"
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
                  placeholder="2000000"
                />
              </div>
            </div>

            {/* 6. Mô tả sản phẩm */}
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
                placeholder="Nhập mô tả chất liệu, phom dáng, hướng dẫn bảo quản..."
              />
            </div>

            {/* 7. Media */}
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
                disabled={loading}
                className="px-8 py-3.5 bg-black text-white text-xs font-black uppercase tracking-widest rounded-full hover:bg-zinc-800 disabled:opacity-50 transition-all shadow-md active:scale-95"
              >
                {loading
                  ? isEn
                    ? 'Saving...'
                    : 'Đang lưu...'
                  : isEn
                    ? 'Create Product'
                    : 'Tạo Sản Phẩm'}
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
