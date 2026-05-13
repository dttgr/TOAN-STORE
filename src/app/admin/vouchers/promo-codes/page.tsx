'use client';

import { useEffect, useState } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import { formatDateTime, formatDate, formatCurrency } from '@/lib/utils/date-utils';
import { HasPermission } from '@/contexts/AdminAuthContext';
import AuditLogModal from '@/components/admin/AuditLogModal';
import {
  History,
  Eye,
  Edit,
  Trash2,
  ToggleLeft,
  ToggleRight,
  CheckSquare,
  Square,
  X,
  Plus,
  Package,
  Download,
  XCircle,
} from 'lucide-react';
import { toast } from 'react-hot-toast';

interface Coupon {
  id: number;
  code: string;
  description?: string;
  discount_type: string;
  discount_value: number;
  min_order_amount?: number;
  max_discount_amount?: number;
  starts_at?: string;
  ends_at?: string;
  usage_limit?: number;
  usage_limit_per_user?: number;
  times_used?: number;
  applicable_tier: string;
  is_active: number;
  created_at: string;
}

export default function AdminCouponsPage() {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState<Coupon | null>(null);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [error, setError] = useState('');
  const [formData, setFormData] = useState({
    code: '',
    description: '',
    discount_type: 'percent',
    discount_value: '',
    min_order_amount: '',
    max_discount_amount: '',
    usage_limit: '',
    usage_limit_per_user: '',
    starts_at: '',
    ends_at: '',
    applicable_tier: 'bronze',
  });

  // Audit Log State
  const [logModal, setLogModal] = useState<{
    isOpen: boolean;
    couponId: number | null;
    couponCode: string;
  }>({
    isOpen: false,
    couponId: null,
    couponCode: '',
  });

  const openLogs = (id: number, code: string) => {
    setLogModal({ isOpen: true, couponId: id, couponCode: code });
  };

  useEffect(() => {
    fetchCoupons();
  }, []);

  const fetchCoupons = async () => {
    try {
      const response = await fetch('/api/admin/promo-codes');
      const data = await response.json();

      if (data.success) {
        setCoupons(data.data?.coupons || []);
      }
    } catch (error) {
      console.error('Error fetching coupons:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    try {
      const payload = {
        code: formData.code.toUpperCase(),
        description: formData.description,
        discount_type: formData.discount_type,
        discount_value: parseFloat(formData.discount_value),
        min_order_amount: formData.min_order_amount ? parseFloat(formData.min_order_amount) : null,
        max_discount_amount: formData.max_discount_amount
          ? parseFloat(formData.max_discount_amount)
          : null,
        usage_limit: formData.usage_limit ? parseInt(formData.usage_limit) : null,
        usage_limit_per_user: formData.usage_limit_per_user
          ? parseInt(formData.usage_limit_per_user)
          : null,
        starts_at: formData.starts_at || null,
        ends_at: formData.ends_at || null,
        applicable_tier: formData.applicable_tier,
      };

      const url = editingCoupon
        ? `/api/admin/promo-codes/${editingCoupon.id}`
        : '/api/admin/promo-codes';
      const method = editingCoupon ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (response.ok) {
        toast.success(editingCoupon ? 'Đã cập nhật coupon!' : 'Đã tạo coupon mới!');
        fetchCoupons();
        resetForm();
      } else {
        toast.error(data.message || 'Lỗi khi lưu coupon');
      }
    } catch (error) {
      console.error('Error saving coupon:', error);
      toast.error('Lỗi server');
    }
  };

  const deleteCoupon = async (couponId: number) => {
    if (!confirm('Bạn có chắc chắn muốn xóa coupon này?')) return;

    try {
      const response = await fetch(`/api/admin/promo-codes/${couponId}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        toast.success('Đã xóa coupon!');
        fetchCoupons();
      }
    } catch (error) {
      console.error('Error deleting coupon:', error);
    }
  };

  const handleDuplicate = async (coupon: Coupon) => {
    try {
      const response = await fetch('/api/admin/promo-codes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...coupon,
          code: `${coupon.code}_COPY_${Date.now().toString().slice(-4)}`,
        }),
      });
      if (response.ok) {
        toast.success('Đã nhân bản coupon');
        fetchCoupons();
      }
    } catch (error) {
      toast.error('Lỗi khi nhân bản');
    }
  };

  const handleBulkAction = async (action: 'delete' | 'extend', value?: any) => {
    if (action === 'delete' && !confirm(`Bạn có chắc muốn xóa ${selectedIds.length} coupon?`))
      return;

    try {
      const response = await fetch('/api/admin/promo-codes/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: selectedIds, action, value }),
      });
      if (response.ok) {
        toast.success('Thực hiện thành công');
        setSelectedIds([]);
        fetchCoupons();
      }
    } catch (error) {
      toast.error('Lỗi khi thực hiện hành động hàng loạt');
    }
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === coupons.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(coupons.map((c) => c.id));
    }
  };

  const toggleSelect = (id: number) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter((i) => i !== id));
    } else {
      setSelectedIds([...selectedIds, id]);
    }
  };

  const editCoupon = (coupon: Coupon) => {
    setEditingCoupon(coupon);

    // Helper to format date for datetime-local input (YYYY-MM-DDThh:mm)
    const formatForInput = (dateStr?: string) => {
      if (!dateStr) return '';
      const d = new Date(dateStr);
      // Adjust to local time string
      return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    };

    setFormData({
      code: coupon.code,
      description: coupon.description || '',
      discount_type: coupon.discount_type,
      discount_value: coupon.discount_value.toString(),
      min_order_amount: (coupon.min_order_amount || '').toString(),
      max_discount_amount: (coupon.max_discount_amount || '').toString(),
      usage_limit: (coupon.usage_limit || '').toString(),
      usage_limit_per_user: (coupon.usage_limit_per_user || '').toString(),
      starts_at: formatForInput(coupon.starts_at),
      ends_at: formatForInput(coupon.ends_at),
      applicable_tier: coupon.applicable_tier || 'bronze',
    });
    setShowForm(true);
  };

  const resetForm = () => {
    setShowForm(false);
    setEditingCoupon(null);
    setError('');
    setFormData({
      code: '',
      description: '',
      discount_type: 'percent',
      discount_value: '',
      min_order_amount: '',
      max_discount_amount: '',
      usage_limit: '',
      usage_limit_per_user: '',
      starts_at: '',
      ends_at: '',
      applicable_tier: 'bronze',
    });
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-zinc-900">Quản lý Coupons</h1>
            <p className="mt-1 text-sm text-zinc-500">Quản lý mã giảm giá</p>
          </div>
          <HasPermission do="write:vouchers">
            <div className="flex items-center gap-2">
              <input
                type="file"
                id="import-csv"
                className="hidden"
                accept=".csv, .xlsx, .xls"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const formData = new FormData();
                  formData.append('file', file);

                  const toastId = toast.loading('Đang nhập dữ liệu...');
                  try {
                    const res = await fetch('/api/admin/promo-codes/import', {
                      method: 'POST',
                      body: formData,
                    });
                    const data = await res.json();
                    if (res.ok && data.success) {
                      toast.success(data.message || 'Nhập mã giảm giá thành công', { id: toastId });
                      fetchCoupons();
                    } else {
                      toast.error(data.error || 'Lỗi nhập dữ liệu', { id: toastId });
                    }
                  } catch (err) {
                    toast.error('Lỗi hệ thống', { id: toastId });
                  } finally {
                    e.target.value = ''; // Reset
                  }
                }}
              />
              <button
                onClick={() => document.getElementById('import-csv')?.click()}
                className="px-4 py-2 bg-zinc-100 text-zinc-600 rounded-xl font-bold border border-indigo-100 hover:bg-indigo-100 transition-colors flex items-center gap-2"
              >
                <Package className="w-4 h-4" /> Import Excel/CSV
              </button>
              <button
                onClick={() => {
                  window.location.href = '/api/admin/promo-codes/export';
                }}
                className="px-4 py-2 bg-zinc-900 text-white rounded-xl font-bold hover:bg-zinc-800 transition-colors flex items-center gap-2 shadow-sm mr-2"
              >
                <Download className="w-4 h-4" /> Export CSV
              </button>
              <button
                onClick={() => setShowForm(!showForm)}
                className="flex items-center gap-2 px-6 py-2 bg-black text-white rounded-xl hover:bg-zinc-800 transition-all font-bold shadow-lg shadow-zinc-200"
              >
                {showForm ? <XCircle className="w-5 h-5" /> : <Plus className="w-5 h-5" />}
                {showForm ? 'Hủy bỏ' : 'Tạo Coupon mới'}
              </button>
            </div>
          </HasPermission>
        </div>

        {/* Bulk Action Bar */}
        {selectedIds.length > 0 && (
          <div className="sticky top-4 z-40 bg-zinc-900 text-white p-4 rounded-2xl shadow-2xl flex items-center justify-between animate-in fade-in slide-in-from-top-4 duration-300">
            <div className="flex items-center gap-4">
              <span className="bg-zinc-800 px-3 py-1 rounded-lg text-sm font-bold text-indigo-400">
                {selectedIds.length} coupon đã chọn
              </span>
              <div className="h-4 w-px bg-zinc-700" />
              <button
                onClick={() => handleBulkAction('extend', 7)}
                className="text-sm font-bold hover:text-indigo-400 transition-colors flex items-center gap-2"
              >
                Gia hạn 7 ngày
              </button>
              <button
                onClick={() => handleBulkAction('delete')}
                className="text-sm font-bold text-red-400 hover:text-red-300 transition-colors flex items-center gap-2"
              >
                <Trash2 className="w-4 h-4" /> Xóa tất cả
              </button>
            </div>
            <button
              onClick={() => setSelectedIds([])}
              className="text-zinc-400 hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        )}

        {/* Coupon Form */}
        {showForm && (
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-semibold mb-4">
              {editingCoupon ? 'Chỉnh sửa Coupon' : 'Tạo Coupon Mới'}
            </h2>
            <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-zinc-700 mb-2">Mã Coupon *</label>
                <input
                  type="text"
                  name="code"
                  required
                  value={formData.code}
                  onChange={handleChange}
                  placeholder="VD: SUMMER50"
                  className="w-full px-4 py-2 border border-zinc-200 rounded-md focus:ring-2 focus:ring-black focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-zinc-700 mb-2">
                  Loại giảm giá *
                </label>
                <select
                  name="discount_type"
                  value={formData.discount_type}
                  onChange={handleChange}
                  className="w-full px-4 py-2 border border-zinc-200 rounded-md focus:ring-2 focus:ring-black focus:border-transparent"
                >
                  <option value="percent">Phần trăm (%)</option>
                  <option value="fixed">Số tiền cố định</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-zinc-700 mb-2">
                  Giá trị giảm *
                </label>
                <input
                  type="number"
                  name="discount_value"
                  required
                  step="0.01"
                  value={formData.discount_value}
                  onChange={handleChange}
                  placeholder="VD: 50"
                  className="w-full px-4 py-2 border border-zinc-200 rounded-md focus:ring-2 focus:ring-black focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-zinc-700 mb-2">Mô tả</label>
                <input
                  type="text"
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  placeholder="Mô tả coupon"
                  className="w-full px-4 py-2 border border-zinc-200 rounded-md focus:ring-2 focus:ring-black focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-zinc-700 mb-2">
                  Số tiền đơn hàng tối thiểu
                </label>
                <input
                  type="number"
                  name="min_order_amount"
                  step="1000"
                  value={formData.min_order_amount}
                  onChange={handleChange}
                  placeholder="VD: 500000"
                  className="w-full px-4 py-2 border border-zinc-200 rounded-md focus:ring-2 focus:ring-black focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-zinc-700 mb-2">
                  Giảm giá tối đa
                </label>
                <input
                  type="number"
                  name="max_discount_amount"
                  step="1000"
                  value={formData.max_discount_amount}
                  onChange={handleChange}
                  placeholder="VD: 100000"
                  className="w-full px-4 py-2 border border-zinc-200 rounded-md focus:ring-2 focus:ring-black focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-zinc-700 mb-2">
                  Tổng số lần sử dụng
                </label>
                <input
                  type="number"
                  name="usage_limit"
                  value={formData.usage_limit}
                  onChange={handleChange}
                  placeholder="Để trống = không giới hạn"
                  className="w-full px-4 py-2 border border-zinc-200 rounded-md focus:ring-2 focus:ring-black focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-zinc-700 mb-2">
                  Số lần dùng/người
                </label>
                <input
                  type="number"
                  name="usage_limit_per_user"
                  value={formData.usage_limit_per_user}
                  onChange={handleChange}
                  placeholder="Để trống = không giới hạn"
                  className="w-full px-4 py-2 border border-zinc-200 rounded-md focus:ring-2 focus:ring-black focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-zinc-700 mb-2">Ngày bắt đầu</label>
                <input
                  type="datetime-local"
                  name="starts_at"
                  value={formData.starts_at}
                  onChange={handleChange}
                  className="w-full px-4 py-2 border border-zinc-200 rounded-md focus:ring-2 focus:ring-black focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-zinc-700 mb-2">
                  Ngày kết thúc
                </label>
                <input
                  type="datetime-local"
                  name="ends_at"
                  value={formData.ends_at}
                  onChange={handleChange}
                  className="w-full px-4 py-2 border border-zinc-200 rounded-md focus:ring-2 focus:ring-black focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-zinc-700 mb-2">
                  Hạng thành viên áp dụng
                </label>
                <select
                  name="applicable_tier"
                  value={formData.applicable_tier}
                  onChange={handleChange}
                  className="w-full px-4 py-2 border border-zinc-200 rounded-md focus:ring-2 focus:ring-black focus:border-transparent"
                >
                  <option value="bronze">Bronze (Tất cả)</option>
                  <option value="silver">Silver trở lên</option>
                  <option value="gold">Gold trở lên</option>
                  <option value="platinum">Platinum</option>
                </select>
              </div>

              <div className="md:col-span-2">
                <button
                  type="submit"
                  className="px-6 py-2 bg-black text-white rounded-md hover:bg-gray-800 transition-colors mr-2"
                >
                  {editingCoupon ? 'Cập nhật Coupon' : 'Tạo Coupon'}
                </button>
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-6 py-2 border border-zinc-200 rounded-md hover:bg-gray-50"
                >
                  Hủy
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Coupons Table */}
        <div className="bg-white rounded-3xl shadow-sm border border-zinc-100 overflow-hidden">
          {loading ? (
            <div className="flex items-center justify-center h-64">
              <div className="text-center">
                <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
                <p className="mt-2 text-gray-600">Đang tải...</p>
              </div>
            </div>
          ) : coupons.length === 0 ? (
            <div className="flex items-center justify-center h-64">
              <p className="text-gray-600">Chưa có coupon nào</p>
            </div>
          ) : (
            <table className="min-w-full divide-y divide-zinc-100">
              <thead className="bg-zinc-50/50">
                <tr>
                  <th className="w-12 px-6 py-4">
                    <button
                      onClick={toggleSelectAll}
                      className="text-zinc-400 hover:text-zinc-900 transition-colors"
                    >
                      {selectedIds.length === coupons.length && coupons.length > 0 ? (
                        <CheckSquare className="w-5 h-5 text-zinc-600" />
                      ) : (
                        <Square className="w-5 h-5" />
                      )}
                    </button>
                  </th>
                  <th className="px-6 py-4 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                    Mã
                  </th>
                  <th className="px-6 py-4 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                    Giảm giá
                  </th>
                  <th className="px-6 py-4 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                    Điều kiện
                  </th>
                  <th className="px-6 py-4 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                    Thời gian
                  </th>
                  <th className="px-6 py-4 text-right text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                    Hành động
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-zinc-100">
                {coupons.map((coupon) => (
                  <tr key={coupon.id} className="hover:bg-zinc-50/50 transition-colors">
                    <td className="px-6 py-4 w-12">
                      <button
                        onClick={() => toggleSelect(coupon.id)}
                        className="text-zinc-300 hover:text-zinc-900 transition-colors"
                      >
                        {selectedIds.includes(coupon.id) ? (
                          <CheckSquare className="w-5 h-5 text-zinc-600" />
                        ) : (
                          <Square className="w-5 h-5" />
                        )}
                      </button>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-zinc-900">{coupon.code}</div>
                      {coupon.description && (
                        <div className="text-xs text-zinc-500">{coupon.description}</div>
                      )}
                      <div className="mt-1">
                        <span
                          className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded ${
                            coupon.applicable_tier === 'platinum'
                              ? 'bg-purple-100 text-purple-700'
                              : coupon.applicable_tier === 'gold'
                                ? 'bg-yellow-100 text-yellow-700'
                                : coupon.applicable_tier === 'silver'
                                  ? 'bg-blue-100 text-blue-700'
                                  : 'bg-gray-100 text-zinc-700'
                          }`}
                        >
                          {coupon.applicable_tier || 'bronze'}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-zinc-900">
                        {coupon.discount_type === 'percent'
                          ? `${coupon.discount_value}%`
                          : formatCurrency(coupon.discount_value)}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-zinc-900">
                      {coupon.min_order_amount && (
                        <div>Tối thiểu: {formatCurrency(coupon.min_order_amount)}</div>
                      )}
                      {coupon.max_discount_amount && (
                        <div>Tối đa: {formatCurrency(coupon.max_discount_amount)}</div>
                      )}
                      {coupon.usage_limit && (
                        <div>
                          Đã dùng: {coupon.times_used || 0}/{coupon.usage_limit}
                          <span className="ml-2 text-xs">
                            (Còn {Math.max(0, coupon.usage_limit - (coupon.times_used || 0))})
                          </span>
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4 text-sm text-zinc-900">
                      {coupon.starts_at && <div>{formatDate(coupon.starts_at)}</div>}
                      {coupon.ends_at && <div>→ {formatDate(coupon.ends_at)}</div>}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-2">
                      <div className="flex flex-col items-end gap-2">
                        {/* Row 1: Status, Log, Add */}
                        <div className="flex items-center justify-end gap-2">
                          <HasPermission do="write:vouchers">
                            <button
                              onClick={async () => {
                                try {
                                  await fetch('/api/admin/vouchers', {
                                    method: 'PUT',
                                    headers: { 'Content-Type': 'application/json' },
                                    body: JSON.stringify({
                                      id: coupon.id,
                                      is_active: coupon.is_active === 1 ? 0 : 1,
                                    }),
                                  });
                                  fetchCoupons();
                                } catch (e) {
                                  toast.error('Lỗi cập nhật');
                                }
                              }}
                              className={`p-2 border rounded-lg transition-colors ${
                                coupon.is_active === 1
                                  ? 'bg-amber-50 text-amber-600 border-amber-100 hover:bg-amber-100'
                                  : 'bg-emerald-50 text-emerald-600 border-emerald-100 hover:bg-emerald-100'
                              }`}
                              title={coupon.is_active === 1 ? 'Hide' : 'Show'}
                            >
                              {coupon.is_active === 1 ? (
                                <ToggleLeft className="w-4 h-4" />
                              ) : (
                                <ToggleRight className="w-4 h-4" />
                              )}
                            </button>
                          </HasPermission>

                          <HasPermission do="view:audit_logs">
                            <button
                              onClick={() => openLogs(coupon.id, coupon.code)}
                              className="p-2 bg-zinc-50 text-zinc-500 border border-zinc-100 rounded-lg hover:bg-zinc-200 transition-colors"
                              title="Nhật ký thay đổi"
                            >
                              <History className="w-4 h-4" />
                            </button>
                          </HasPermission>

                          <button
                            onClick={() => {
                              resetForm();
                              setShowForm(true);
                            }}
                            className="p-2 bg-zinc-50 text-zinc-500 border border-zinc-100 rounded-lg hover:bg-zinc-200 transition-colors"
                            title="Thêm mới"
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                        </div>

                        {/* Row 2: View, Edit, Delete */}
                        <div className="flex items-center justify-end gap-2">
                          <button
                            className="p-2 bg-zinc-50 text-zinc-500 border border-zinc-100 rounded-lg hover:bg-zinc-200 transition-colors"
                            title="Xem chi tiết"
                          >
                            <Eye className="w-4 h-4" />
                          </button>

                          <HasPermission do="write:vouchers">
                            <button
                              onClick={() => editCoupon(coupon)}
                              className="p-2 bg-zinc-900 text-white border border-black rounded-lg hover:bg-zinc-800 transition-colors"
                              title="Chỉnh sửa"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                          </HasPermission>

                          <HasPermission do="delete:vouchers">
                            <button
                              onClick={() => deleteCoupon(coupon.id)}
                              className="p-2 bg-red-50 text-red-500 border border-red-100 rounded-lg hover:bg-red-100 transition-colors"
                              title="Xóa"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </HasPermission>
                        </div>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <AuditLogModal
        isOpen={logModal.isOpen}
        onClose={() => setLogModal({ ...logModal, isOpen: false })}
        entityType="vouchers"
        entityId={logModal.couponId || ''}
        title={`Coupon: ${logModal.couponCode}`}
      />
    </AdminLayout>
  );
}
