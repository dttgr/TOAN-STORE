'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import AdminLayout from '@/components/admin/AdminLayout';
import Link from 'next/link';
import { Sparkles } from 'lucide-react';
import AdminMediaUpload from '@/components/admin/AdminMediaUpload';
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

export default function NewProductPage() {
  const router = useRouter();
  const { language } = useLanguage();
  const isEn = language === 'en';

  const [loading, setLoading] = useState(false);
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

    // Client-side validation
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
      // Normalize gallery data structure for DB: filter empty items and map strings to objects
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
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-zinc-900">
              {isEn ? 'Create New Product' : 'Tạo sản phẩm mới'}
            </h1>
            <p className="mt-1 text-sm text-zinc-500">
              {isEn ? 'Add a new product to the system' : 'Thêm sản phẩm vào hệ thống'}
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
                placeholder="Nike Air Max..."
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
                placeholder="AM-001-BLK"
              />
            </div>

            {/* Mô tả */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-sm font-medium text-zinc-700">
                  {isEn ? 'Description' : 'Mô tả'}
                </label>
                <button
                  type="button"
                  onClick={async () => {
                    if (!formData.name) {
                      alert(
                        isEn
                          ? 'Please enter a product name first before generating description'
                          : 'Vui lòng nhập tên sản phẩm trước khi tạo mô tả AI'
                      );
                      return;
                    }
                    try {
                      const btn = document.getElementById('ai-gen-btn');
                      if (btn) (btn as HTMLButtonElement).disabled = true;
                      const res = await fetch('/api/admin/ai/generate-description', {
                        method: 'POST',
                        body: JSON.stringify({ productName: formData.name }),
                      });
                      const data = await res.json();
                      if (data.success) {
                        setFormData((prev) => ({ ...prev, description: data.data.description }));
                      }
                    } catch (e) {
                      console.error(e);
                    } finally {
                      const btn = document.getElementById('ai-gen-btn');
                      if (btn) (btn as HTMLButtonElement).disabled = false;
                    }
                  }}
                  id="ai-gen-btn"
                  className="text-xs font-bold text-zinc-600 flex items-center gap-1 hover:text-zinc-800 transition-colors"
                >
                  <Sparkles className="w-4 h-4" />
                  {isEn ? 'Write with AI Smart' : 'Viết bằng AI Smart'}
                </button>
              </div>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleChange}
                rows={6}
                className="w-full px-4 py-2 border border-zinc-200 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent"
                placeholder={
                  isEn ? 'Enter detailed product description...' : 'Nhập mô tả chi tiết sản phẩm...'
                }
              />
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
                  placeholder="0.00"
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
                  placeholder="0.00"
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
                disabled={loading}
                className="px-6 py-2 bg-black text-white rounded-lg hover:bg-gray-800 disabled:opacity-50"
              >
                {loading
                  ? isEn
                    ? 'Saving...'
                    : 'Đang lưu...'
                  : isEn
                    ? 'Create Product'
                    : 'Tạo sản phẩm'}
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
