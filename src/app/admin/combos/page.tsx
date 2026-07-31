'use client';

import React, { useEffect, useState, useCallback } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import { useLanguage } from '@/contexts/LanguageContext';
import { HasPermission } from '@/contexts/AdminAuthContext';
import { formatDateTime, formatCurrency } from '@/lib/utils/date-utils';
import TableSkeleton from '@/components/admin/TableSkeleton';
import toast from 'react-hot-toast';
import {
  PackagePlus,
  Pencil,
  Trash2,
  Plus,
  X,
  Search,
  ChevronDown,
  ToggleLeft,
  ToggleRight,
  Tag,
  Layers,
  Percent,
  DollarSign,
  Hash,
  RefreshCw,
  Loader2,
} from 'lucide-react';

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

type DiscountType = 'fixed_price' | 'percentage' | 'fixed_discount';

interface ComboItem {
  id?: number;
  productId: number;
  productName?: string;
  isRequired: boolean;
  specialPrice?: number;
  quantity: number;
}

interface Combo {
  id: number;
  name: string;
  nameEn?: string;
  description?: string;
  discountType: DiscountType;
  discountValue: string;
  isActive: number;
  startDate?: string;
  endDate?: string;
  createdAt: string;
  itemCount: number;
}

// ─────────────────────────────────────────────────────────────────────────────
// Discount type config
// ─────────────────────────────────────────────────────────────────────────────

const DISCOUNT_CONFIG: Record<
  DiscountType,
  { label: string; labelEn: string; icon: React.ElementType; color: string }
> = {
  fixed_price: {
    label: 'Giá combo cố định',
    labelEn: 'Fixed Bundle Price',
    icon: DollarSign,
    color: 'bg-violet-50 text-violet-700 border-violet-200',
  },
  percentage: {
    label: 'Giảm theo %',
    labelEn: 'Percentage Discount',
    icon: Percent,
    color: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  fixed_discount: {
    label: 'Giảm số tiền',
    labelEn: 'Fixed Discount',
    icon: Tag,
    color: 'bg-blue-50 text-blue-700 border-blue-200',
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// Combo Form Modal
// ─────────────────────────────────────────────────────────────────────────────

const emptyForm = {
  name: '',
  nameEn: '',
  description: '',
  descriptionEn: '',
  discountType: 'fixed_discount' as DiscountType,
  discountValue: '',
  isActive: true,
  startDate: '',
  endDate: '',
  items: [] as ComboItem[],
};

function ComboFormModal({
  isEn,
  initial,
  onClose,
  onSaved,
}: {
  isEn: boolean;
  initial?: Combo | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState<typeof emptyForm>(() => {
    if (initial) {
      return {
        name: initial.name,
        nameEn: initial.nameEn || '',
        description: initial.description || '',
        descriptionEn: '',
        discountType: initial.discountType,
        discountValue: initial.discountValue,
        isActive: initial.isActive === 1,
        startDate: initial.startDate ? new Date(initial.startDate).toISOString().slice(0, 16) : '',
        endDate: initial.endDate ? new Date(initial.endDate).toISOString().slice(0, 16) : '',
        items: [],
      };
    }
    return { ...emptyForm };
  });
  const [saving, setSaving] = useState(false);

  // Load existing items when editing
  useEffect(() => {
    if (initial) {
      fetch(`/api/admin/combos/${initial.id}`)
        .then((res) => res.json())
        .then((data) => {
          if (data.success && data.data?.items) {
            setForm((f) => ({ ...f, items: data.data.items }));
          }
        });
    }
  }, [initial]);

  // Product Autocomplete / Search
  const [productQuery, setProductQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [searching, setSearching] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<any | null>(null);

  const [newItem, setNewItem] = useState({
    productId: '',
    quantity: '1',
    isRequired: true,
    specialPrice: '',
  });

  useEffect(() => {
    if (!productQuery.trim()) {
      setSearchResults([]);
      return;
    }
    const delay = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(
          `/api/admin/products?limit=10&search=${encodeURIComponent(productQuery)}`
        );
        const data = await res.json();
        if (data.success) {
          if (Array.isArray(data.data)) {
            setSearchResults(data.data);
          } else if (data.data?.products) {
            setSearchResults(data.data.products);
          }
        }
      } catch {
        setSearchResults([]);
      } finally {
        setSearching(false);
      }
    }, 300);
    return () => clearTimeout(delay);
  }, [productQuery]);

  const addItem = () => {
    if (!newItem.productId) {
      toast.error(isEn ? 'Please select a product first' : 'Vui lòng chọn sản phẩm trước');
      return;
    }
    setForm((f) => ({
      ...f,
      items: [
        ...f.items,
        {
          productId: Number(newItem.productId),
          productName: selectedProduct?.name || `ID: ${newItem.productId}`,
          quantity: Number(newItem.quantity) || 1,
          isRequired: newItem.isRequired,
          specialPrice: newItem.specialPrice ? Number(newItem.specialPrice) : undefined,
        },
      ],
    }));
    setNewItem({ productId: '', quantity: '1', isRequired: true, specialPrice: '' });
    setSelectedProduct(null);
    setProductQuery('');
  };

  const removeItem = (i: number) => {
    setForm((f) => ({ ...f, items: f.items.filter((_, idx) => idx !== i) }));
  };

  const handleSubmit = async () => {
    if (!form.name || !form.discountValue) {
      toast.error(
        isEn ? 'Name and discount value are required' : 'Tên và giá trị giảm là bắt buộc'
      );
      return;
    }
    setSaving(true);
    try {
      const url = initial ? `/api/admin/combos/${initial.id}` : '/api/admin/combos';
      const method = initial ? 'PATCH' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          discountValue: Number(form.discountValue),
          isActive: form.isActive ? 1 : 0,
          startDate: form.startDate || null,
          endDate: form.endDate || null,
        }),
      });
      if (!res.ok) throw new Error();
      toast.success(
        initial
          ? isEn
            ? 'Combo updated'
            : 'Đã cập nhật combo'
          : isEn
            ? 'Combo created'
            : 'Đã tạo combo'
      );
      onSaved();
      onClose();
    } catch {
      toast.error(isEn ? 'Save failed' : 'Lỗi lưu combo');
    } finally {
      setSaving(false);
    }
  };

  const cfg = DISCOUNT_CONFIG[form.discountType];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b border-zinc-100">
          <div className="flex items-center gap-2">
            <PackagePlus className="w-5 h-5 text-zinc-600" />
            <h2 className="text-lg font-bold text-zinc-900">
              {initial
                ? isEn
                  ? 'Edit Combo'
                  : 'Sửa Combo'
                : isEn
                  ? 'New Combo / Bundle'
                  : 'Tạo Combo / Gói sản phẩm'}
            </h2>
          </div>
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-zinc-100 transition-colors">
            <X className="w-5 h-5 text-zinc-500" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Name */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-600 mb-1.5">
                {isEn ? 'Combo Name (VI)' : 'Tên Combo (VI)'} *
              </label>
              <input
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                className="w-full border border-zinc-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
                placeholder="Ví dụ: Combo Giày + Tất Nike"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-600 mb-1.5">
                {isEn ? 'Combo Name (EN)' : 'Tên Combo (EN)'}
              </label>
              <input
                value={form.nameEn}
                onChange={(e) => setForm((f) => ({ ...f, nameEn: e.target.value }))}
                className="w-full border border-zinc-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
                placeholder="e.g. Shoe + Socks Bundle"
              />
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-semibold text-zinc-600 mb-1.5">
              {isEn ? 'Description' : 'Mô tả'}
            </label>
            <textarea
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              rows={2}
              className="w-full border border-zinc-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900 resize-none"
            />
          </div>

          {/* Discount type & value */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-600 mb-1.5">
                {isEn ? 'Discount Type' : 'Kiểu giảm giá'} *
              </label>
              <div className="relative">
                <select
                  value={form.discountType}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, discountType: e.target.value as DiscountType }))
                  }
                  className="w-full appearance-none border border-zinc-200 rounded-xl px-3 py-2.5 pr-8 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
                >
                  {Object.entries(DISCOUNT_CONFIG).map(([k, v]) => (
                    <option key={k} value={k}>
                      {isEn ? v.labelEn : v.label}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-4 h-4 text-zinc-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-600 mb-1.5">
                {isEn
                  ? form.discountType === 'percentage'
                    ? 'Discount %'
                    : 'Discount Value (₫)'
                  : form.discountType === 'percentage'
                    ? 'Phần trăm giảm'
                    : 'Số tiền giảm / Giá combo (₫)'}{' '}
                *
              </label>
              <input
                type="number"
                value={form.discountValue}
                onChange={(e) => setForm((f) => ({ ...f, discountValue: e.target.value }))}
                className="w-full border border-zinc-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
                placeholder={form.discountType === 'percentage' ? '10' : '150000'}
              />
            </div>
          </div>

          {/* Dates */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-600 mb-1.5">
                {isEn ? 'Start Date' : 'Ngày bắt đầu'}
              </label>
              <input
                type="datetime-local"
                value={form.startDate}
                onChange={(e) => setForm((f) => ({ ...f, startDate: e.target.value }))}
                className="w-full border border-zinc-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-600 mb-1.5">
                {isEn ? 'End Date' : 'Ngày kết thúc'}
              </label>
              <input
                type="datetime-local"
                value={form.endDate}
                onChange={(e) => setForm((f) => ({ ...f, endDate: e.target.value }))}
                className="w-full border border-zinc-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
              />
            </div>
          </div>

          {/* Active toggle */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => setForm((f) => ({ ...f, isActive: !f.isActive }))}
              className="flex-shrink-0"
            >
              {form.isActive ? (
                <ToggleRight className="w-8 h-8 text-emerald-600" />
              ) : (
                <ToggleLeft className="w-8 h-8 text-zinc-400" />
              )}
            </button>
            <span className="text-sm font-medium text-zinc-700">
              {isEn ? 'Active' : 'Đang hoạt động'}
            </span>
          </div>

          {/* Products in combo */}
          <div>
            <h3 className="text-sm font-bold text-zinc-800 mb-3">
              {isEn ? 'Products in Combo' : 'Sản phẩm trong combo'}
            </h3>
            {form.items.length > 0 && (
              <div className="space-y-2 mb-3">
                {form.items.map((item, i) => (
                  <div
                    key={i}
                    className="flex items-center gap-3 bg-zinc-50 rounded-xl px-3 py-2.5"
                  >
                    <Hash className="w-4 h-4 text-zinc-400 flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-zinc-800 truncate">
                        {item.productName || `Product ID: ${item.productId}`}
                      </p>
                      <p className="text-xs text-zinc-500 mt-0.5">
                        {isEn ? 'ID' : 'ID sản phẩm'}: {item.productId} • x{item.quantity}
                        {item.specialPrice ? ` • ${formatCurrency(item.specialPrice)}` : ''}
                        {item.isRequired ? '' : ` • ${isEn ? 'Optional' : 'Tùy chọn'}`}
                      </p>
                    </div>
                    <button
                      onClick={() => removeItem(i)}
                      className="p-1 rounded-lg hover:bg-zinc-200 transition-colors"
                    >
                      <X className="w-3.5 h-3.5 text-zinc-500" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Add product section (Autocomplete & inputs) */}
            <div className="space-y-3 bg-zinc-50 border border-zinc-200 rounded-2xl p-4 mb-3 relative">
              {/* Product search box */}
              <div className="relative">
                <label className="block text-xs font-semibold text-zinc-600 mb-1">
                  {isEn ? 'Search Product' : 'Tìm sản phẩm'}
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={productQuery}
                    onChange={(e) => {
                      setProductQuery(e.target.value);
                      setShowResults(true);
                    }}
                    onFocus={() => setShowResults(true)}
                    placeholder={isEn ? 'Type name or SKU...' : 'Nhập tên hoặc mã SKU...'}
                    className="w-full border border-zinc-200 rounded-xl pl-9 pr-8 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900 bg-white"
                  />
                  <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  {searching && (
                    <Loader2 className="w-4 h-4 text-zinc-500 animate-spin absolute right-3 top-1/2 -translate-y-1/2" />
                  )}
                </div>

                {/* Autocomplete Results Dropdown */}
                {showResults && searchResults.length > 0 && (
                  <div className="absolute left-0 right-0 z-50 mt-1 max-h-48 overflow-y-auto bg-white border border-zinc-200 rounded-xl shadow-xl divide-y divide-zinc-100">
                    {searchResults.map((product) => (
                      <button
                        key={product.id}
                        type="button"
                        onClick={() => {
                          setSelectedProduct(product);
                          setNewItem((n) => ({ ...n, productId: String(product.id) }));
                          setProductQuery(product.name);
                          setShowResults(false);
                        }}
                        className="w-full text-left px-4 py-2.5 text-xs hover:bg-zinc-50 transition-colors flex justify-between items-center"
                      >
                        <span className="font-semibold text-zinc-800 truncate pr-2">
                          {product.name}
                        </span>
                        <span className="text-[10px] text-zinc-500 font-mono flex-shrink-0">
                          SKU: {product.sku}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Selected product status indicator */}
              {selectedProduct && (
                <div className="flex items-center justify-between bg-emerald-50 text-emerald-800 border border-emerald-100 rounded-xl px-3 py-2 text-xs">
                  <div className="truncate">
                    <span className="font-bold">{isEn ? 'Selected' : 'Đã chọn'}:</span>{' '}
                    {selectedProduct.name} (ID: {selectedProduct.id})
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedProduct(null);
                      setNewItem((n) => ({ ...n, productId: '' }));
                      setProductQuery('');
                    }}
                    className="p-1 hover:bg-emerald-100 rounded-lg"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {/* Special price & Qty inputs */}
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[10px] font-semibold text-zinc-500 mb-1">
                    {isEn ? 'Quantity' : 'Số lượng'}
                  </label>
                  <input
                    type="number"
                    value={newItem.quantity}
                    onChange={(e) => setNewItem((n) => ({ ...n, quantity: e.target.value }))}
                    placeholder="1"
                    className="w-full border border-zinc-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-zinc-500 mb-1">
                    {isEn ? 'Special Price (₫)' : 'Giá riêng (₫)'}
                  </label>
                  <input
                    type="number"
                    value={newItem.specialPrice}
                    onChange={(e) => setNewItem((n) => ({ ...n, specialPrice: e.target.value }))}
                    placeholder={isEn ? 'Optional' : 'Tùy chọn'}
                    className="w-full border border-zinc-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900 bg-white"
                  />
                </div>
                <div className="flex items-end">
                  <button
                    type="button"
                    onClick={addItem}
                    className="w-full py-2 bg-zinc-900 text-white text-sm font-semibold rounded-xl hover:bg-zinc-700 transition-colors flex items-center justify-center gap-1"
                  >
                    <Plus className="w-4 h-4" />
                    {isEn ? 'Add' : 'Thêm'}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Submit */}
          <div className="flex gap-3 pt-2 border-t border-zinc-100">
            <button
              onClick={onClose}
              className="flex-1 py-2.5 border border-zinc-200 text-zinc-700 text-sm font-semibold rounded-xl hover:bg-zinc-50 transition-colors"
            >
              {isEn ? 'Cancel' : 'Hủy'}
            </button>
            <button
              onClick={handleSubmit}
              disabled={saving}
              className="flex-1 py-2.5 bg-zinc-900 text-white text-sm font-semibold rounded-xl hover:bg-zinc-700 transition-colors disabled:opacity-60"
            >
              {saving ? (isEn ? 'Saving...' : 'Đang lưu...') : isEn ? 'Save Combo' : 'Lưu Combo'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Main Page
// ─────────────────────────────────────────────────────────────────────────────

export default function AdminCombosPage() {
  const { language } = useLanguage();
  const isEn = language === 'en';

  const [combos, setCombos] = useState<Combo[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [showForm, setShowForm] = useState(false);
  const [editingCombo, setEditingCombo] = useState<Combo | null>(null);

  const fetchCombos = useCallback(async () => {
    try {
      setLoading(true);
      setRefreshing(true);
      const params = new URLSearchParams({ page: String(page), limit: '20' });
      if (search) params.set('search', search);
      if (activeFilter !== '') params.set('is_active', activeFilter);

      const res = await fetch(`/api/admin/combos?${params}`, { cache: 'no-store' });
      const data = await res.json();
      setCombos(data.data?.combos || []);
      setTotal(data.pagination?.total || 0);
      setTotalPages(data.pagination?.totalPages || 1);
    } catch {
      toast.error(isEn ? 'Failed to load combos' : 'Lỗi tải danh sách combo');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [page, search, activeFilter, isEn]);

  useEffect(() => {
    fetchCombos();
  }, [fetchCombos]);

  const handleDelete = async (id: number, name: string) => {
    if (!confirm(isEn ? `Delete combo "${name}"?` : `Xóa combo "${name}"?`)) return;
    try {
      await fetch(`/api/admin/combos/${id}`, { method: 'DELETE' });
      toast.success(isEn ? 'Deleted' : 'Đã xóa');
      fetchCombos();
    } catch {
      toast.error(isEn ? 'Delete failed' : 'Lỗi xóa combo');
    }
  };

  const handleToggleActive = async (combo: Combo) => {
    try {
      await fetch(`/api/admin/combos/${combo.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: combo.isActive === 1 ? 0 : 1 }),
      });
      toast.success(isEn ? 'Updated' : 'Đã cập nhật');
      fetchCombos();
    } catch {
      toast.error(isEn ? 'Failed' : 'Lỗi');
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-black text-zinc-900">
              {isEn ? 'Combos & Bundles' : 'Quản Lý Combo & Gói Sản Phẩm'}
            </h1>
            <p className="text-sm text-zinc-500 mt-0.5">
              {isEn
                ? 'Create product bundles and cross-sell offers to boost average order value'
                : 'Tạo gói sản phẩm và ưu đãi mua kèm để tăng giá trị đơn hàng trung bình'}
            </p>
          </div>
          <HasPermission do="write:combos">
            <button
              onClick={() => {
                setEditingCombo(null);
                setShowForm(true);
              }}
              className="flex items-center gap-2 px-4 py-2.5 bg-zinc-900 text-white text-sm font-semibold rounded-xl hover:bg-zinc-700 transition-colors"
            >
              <Plus className="w-4 h-4" />
              {isEn ? 'New Combo' : 'Tạo Combo'}
            </button>
          </HasPermission>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4">
          {[
            {
              label: isEn ? 'Total Combos' : 'Tổng combo',
              value: total,
              icon: Layers,
              color: 'bg-zinc-50 border-zinc-200',
              iconColor: 'text-zinc-600',
            },
            {
              label: isEn ? 'Active' : 'Đang hoạt động',
              value: combos.filter((c) => c.isActive === 1).length,
              icon: ToggleRight,
              color: 'bg-emerald-50 border-emerald-200',
              iconColor: 'text-emerald-600',
            },
            {
              label: isEn ? 'Inactive' : 'Tạm dừng',
              value: combos.filter((c) => c.isActive !== 1).length,
              icon: ToggleLeft,
              color: 'bg-zinc-50 border-zinc-200',
              iconColor: 'text-zinc-400',
            },
          ].map((s) => {
            const Icon = s.icon;
            return (
              <div
                key={s.label}
                className={`${s.color} border rounded-2xl p-4 flex items-center gap-3`}
              >
                <div className="p-2.5 bg-white rounded-xl shadow-sm">
                  <Icon className={`w-5 h-5 ${s.iconColor}`} />
                </div>
                <div>
                  <p className="text-xs text-zinc-500">{s.label}</p>
                  <p className="text-2xl font-black text-zinc-900">{s.value}</p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Filters */}
        <div className="bg-white rounded-2xl border border-zinc-200 p-4">
          <div className="flex flex-wrap gap-3">
            <div className="flex items-center gap-2 flex-1 min-w-[200px] bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-2">
              <Search className="w-4 h-4 text-zinc-400 flex-shrink-0" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder={isEn ? 'Search combos...' : 'Tìm kiếm combo...'}
                className="bg-transparent text-sm flex-1 outline-none"
              />
            </div>
            <div className="relative">
              <select
                value={activeFilter}
                onChange={(e) => {
                  setActiveFilter(e.target.value);
                  setPage(1);
                }}
                className="appearance-none bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2 pr-8 text-sm font-medium text-zinc-700 focus:outline-none focus:ring-2 focus:ring-zinc-900"
              >
                <option value="">{isEn ? 'All Statuses' : 'Tất cả'}</option>
                <option value="1">{isEn ? 'Active Only' : 'Đang hoạt động'}</option>
                <option value="0">{isEn ? 'Inactive Only' : 'Tạm dừng'}</option>
              </select>
              <ChevronDown className="w-4 h-4 text-zinc-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
            <button
              onClick={() => {
                setSearch('');
                setActiveFilter('');
                setPage(1);
              }}
              className="flex items-center gap-1.5 px-3 py-2 text-sm text-zinc-500 hover:text-zinc-700 border border-zinc-200 rounded-xl bg-zinc-50 hover:bg-zinc-100 transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              {isEn ? 'Reset' : 'Đặt lại'}
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="bg-white rounded-2xl border border-zinc-200 overflow-hidden">
          {loading ? (
            <TableSkeleton rows={6} columns={6} />
          ) : combos.length === 0 ? (
            <div className="text-center py-16">
              <PackagePlus className="w-12 h-12 text-zinc-200 mx-auto mb-4" />
              <p className="text-zinc-500 font-medium">
                {isEn ? 'No combos yet' : 'Chưa có combo nào'}
              </p>
              <p className="text-zinc-400 text-sm mt-1">
                {isEn
                  ? 'Create your first product bundle above.'
                  : 'Tạo gói sản phẩm đầu tiên của bạn.'}
              </p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-zinc-100 bg-zinc-50">
                      {[
                        isEn ? 'Combo Name' : 'Tên Combo',
                        isEn ? 'Discount Type' : 'Kiểu giảm',
                        isEn ? 'Value' : 'Giá trị',
                        isEn ? 'Products' : 'Sản phẩm',
                        isEn ? 'Status' : 'Trạng thái',
                        isEn ? 'Created' : 'Ngày tạo',
                        isEn ? 'Actions' : 'Thao tác',
                      ].map((h) => (
                        <th
                          key={h}
                          className="text-left text-xs font-bold text-zinc-500 uppercase tracking-wide px-4 py-3"
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-50">
                    {combos.map((combo) => {
                      const cfg = DISCOUNT_CONFIG[combo.discountType];
                      const Icon = cfg.icon;
                      return (
                        <tr key={combo.id} className="hover:bg-zinc-50/60 transition-colors">
                          <td className="px-4 py-3">
                            <p className="font-semibold text-zinc-900">{combo.name}</p>
                            {combo.nameEn && (
                              <p className="text-xs text-zinc-400 mt-0.5">{combo.nameEn}</p>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border ${cfg.color}`}
                            >
                              <Icon className="w-3 h-3" />
                              {isEn ? cfg.labelEn : cfg.label}
                            </span>
                          </td>
                          <td className="px-4 py-3 font-semibold text-zinc-800">
                            {combo.discountType === 'percentage'
                              ? `${combo.discountValue}%`
                              : formatCurrency(Number(combo.discountValue))}
                          </td>
                          <td className="px-4 py-3">
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-zinc-100 text-zinc-600 rounded-lg text-xs font-semibold">
                              <Layers className="w-3 h-3" />
                              {combo.itemCount} {isEn ? 'products' : 'sản phẩm'}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <button onClick={() => handleToggleActive(combo)}>
                              {combo.isActive === 1 ? (
                                <span className="flex items-center gap-1.5 px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-lg text-xs font-semibold">
                                  <ToggleRight className="w-3 h-3" />
                                  {isEn ? 'Active' : 'Hoạt động'}
                                </span>
                              ) : (
                                <span className="flex items-center gap-1.5 px-2.5 py-1 bg-zinc-100 text-zinc-500 border border-zinc-200 rounded-lg text-xs font-semibold">
                                  <ToggleLeft className="w-3 h-3" />
                                  {isEn ? 'Inactive' : 'Tạm dừng'}
                                </span>
                              )}
                            </button>
                          </td>
                          <td className="px-4 py-3 text-xs text-zinc-500">
                            {formatDateTime(combo.createdAt)}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-1.5">
                              <HasPermission do="write:combos">
                                <button
                                  onClick={() => {
                                    setEditingCombo(combo);
                                    setShowForm(true);
                                  }}
                                  className="p-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-600 border border-blue-200 transition-colors"
                                  title={isEn ? 'Edit' : 'Sửa'}
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => handleDelete(combo.id, combo.name)}
                                  className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 transition-colors"
                                  title={isEn ? 'Delete' : 'Xóa'}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </HasPermission>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              {totalPages > 1 && (
                <div className="flex items-center justify-between px-4 py-3 border-t border-zinc-100">
                  <p className="text-sm text-zinc-500">
                    {isEn ? `${combos.length} of ${total}` : `${combos.length} / ${total}`}
                  </p>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setPage(Math.max(1, page - 1))}
                      disabled={page === 1}
                      className="px-3 py-1.5 text-sm font-medium bg-zinc-100 rounded-lg disabled:opacity-40 hover:bg-zinc-200 transition-colors"
                    >
                      {isEn ? 'Prev' : 'Trước'}
                    </button>
                    <span className="px-3 py-1.5 text-sm">
                      {page} / {totalPages}
                    </span>
                    <button
                      onClick={() => setPage(Math.min(totalPages, page + 1))}
                      disabled={page === totalPages}
                      className="px-3 py-1.5 text-sm font-medium bg-zinc-100 rounded-lg disabled:opacity-40 hover:bg-zinc-200 transition-colors"
                    >
                      {isEn ? 'Next' : 'Tiếp'}
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {showForm && (
        <ComboFormModal
          isEn={isEn}
          initial={editingCombo}
          onClose={() => setShowForm(false)}
          onSaved={fetchCombos}
        />
      )}
    </AdminLayout>
  );
}
