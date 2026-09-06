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
  RefreshCw,
  Sparkles,
  Copy,
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useLanguage } from '@/contexts/LanguageContext';
import AlertModal from '@/components/ui/AlertModal';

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
  const { t: globalT } = useLanguage();
  const t = globalT.admin.promoCodes;

  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState<Coupon | null>(null);
  const [viewCoupon, setViewCoupon] = useState<Coupon | null>(null);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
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
    setLoading(true);
    setRefreshing(true);
    try {
      const response = await fetch(`/api/admin/promo-codes?t=${Date.now()}`, {
        cache: 'no-store',
      });
      const data = await response.json();

      if (data.success) {
        setCoupons(data.data?.coupons || []);
      }
    } catch (error) {
      console.error('Error fetching coupons:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const generateRandomCode = () => {
    const prefixes = ['NIKE', 'SALE', 'VIP', 'STORE', 'TOAN'];
    const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
    const randomStr = Math.random().toString(36).substring(2, 7).toUpperCase();
    const newCode = `${prefix}-${randomStr}`;
    setFormData((prev) => ({ ...prev, code: newCode }));
    toast.success(`Đã tạo mã ngẫu nhiên: ${newCode}`);
  };

  const copyToClipboard = (code: string) => {
    navigator.clipboard.writeText(code);
    toast.success(`Đã sao chép mã ${code} vào bộ nhớ tạm!`);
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
        toast.success(editingCoupon ? t.toastUpdateSuccess : t.toastSaveSuccess);
        fetchCoupons();
        resetForm();
      } else {
        toast.error(data.message || t.toastSaveFail);
      }
    } catch (error) {
      console.error('Error saving coupon:', error);
      toast.error(t.toastSysFail);
    }
  };

  const [confirmModalState, setConfirmModalState] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {},
  });

  const deleteCoupon = (couponId: number) => {
    setConfirmModalState({
      isOpen: true,
      title: 'Xóa mã giảm giá',
      message: t.toastDeleteConfirm,
      onConfirm: async () => {
        try {
          const response = await fetch(`/api/admin/promo-codes/${couponId}`, {
            method: 'DELETE',
          });

          if (response.ok) {
            toast.success(t.toastDeleteSuccess);
            fetchCoupons();
          }
        } catch (error) {
          console.error('Error deleting coupon:', error);
          toast.error(t.toastDeleteFail);
        }
      },
    });
  };

  const handleBulkAction = async (action: 'delete' | 'extend', value?: any) => {
    if (action === 'delete') {
      setConfirmModalState({
        isOpen: true,
        title: 'Xóa hàng loạt mã giảm giá',
        message: t.toastBulkConfirm.replace('{count}', String(selectedIds.length)),
        onConfirm: async () => {
          try {
            const response = await fetch('/api/admin/promo-codes/bulk', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ ids: selectedIds, action, value }),
            });
            if (response.ok) {
              toast.success(t.toastBulkSuccess);
              setSelectedIds([]);
              fetchCoupons();
            }
          } catch (error) {
            console.error('Error bulk action:', error);
            toast.error(t.toastBulkFail);
          }
        },
      });
      return;
    }

    try {
      const response = await fetch('/api/admin/promo-codes/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: selectedIds, action, value }),
      });
      if (response.ok) {
        toast.success(t.toastBulkSuccess);
        setSelectedIds([]);
        fetchCoupons();
      }
    } catch (error) {
      console.error('Error bulk action:', error);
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

  const formatDiscount = (coupon: Coupon) =>
    coupon.discount_type === 'percent'
      ? `${coupon.discount_value}%`
      : formatCurrency(coupon.discount_value);

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-zinc-900">{t.title}</h1>
            <p className="mt-1 text-sm text-zinc-500">{t.subtitle}</p>
          </div>
          <HasPermission do="write:vouchers">
            <div className="flex items-center gap-2">
              <button
                onClick={fetchCoupons}
                disabled={refreshing}
                className="px-4 py-2 bg-white text-zinc-700 border border-zinc-200 rounded-xl hover:bg-zinc-50 transition-all font-semibold text-sm flex items-center gap-2 shadow-sm disabled:opacity-50"
                title="Làm mới dữ liệu"
              >
                <RefreshCw
                  className={`w-4 h-4 text-zinc-500 ${refreshing ? 'animate-spin' : ''}`}
                />
                Làm mới
              </button>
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

                  const toastId = toast.loading(t.toastImporting);
                  try {
                    const res = await fetch('/api/admin/promo-codes/import', {
                      method: 'POST',
                      body: formData,
                    });
                    const data = await res.json();
                    if (res.ok && data.success) {
                      toast.success(data.message || t.toastImportSuccess, { id: toastId });
                      fetchCoupons();
                    } else {
                      toast.error(data.error || t.toastImportFail, { id: toastId });
                    }
                  } catch (err) {
                    toast.error(t.toastSysFail, { id: toastId });
                  } finally {
                    e.target.value = ''; // Reset
                  }
                }}
              />
              <button
                onClick={() => document.getElementById('import-csv')?.click()}
                className="px-4 py-2 bg-zinc-100 text-zinc-600 rounded-xl font-bold border border-zinc-100 hover:bg-zinc-100 transition-colors flex items-center gap-2"
              >
                <Package className="w-4 h-4" /> {t.btnImport}
              </button>
              <button
                onClick={() => {
                  window.location.href = '/api/admin/promo-codes/export';
                }}
                className="px-4 py-2 bg-zinc-900 text-white rounded-xl font-bold hover:bg-zinc-800 transition-colors flex items-center gap-2 shadow-sm mr-2"
              >
                <Download className="w-4 h-4" /> {t.btnExport}
              </button>
              <button
                onClick={() => setShowForm(!showForm)}
                className="flex items-center gap-2 px-6 py-2 bg-black text-white rounded-xl hover:bg-zinc-800 transition-all font-bold shadow-lg shadow-zinc-200"
              >
                {showForm ? <XCircle className="w-5 h-5" /> : <Plus className="w-5 h-5" />}
                {showForm ? t.btnCancel : t.btnAddNew}
              </button>
            </div>
          </HasPermission>
        </div>

        {/* Bulk Action Bar */}
        {selectedIds.length > 0 && (
          <div className="sticky top-4 z-40 bg-zinc-900 text-white p-4 rounded-2xl shadow-2xl flex items-center justify-between animate-in fade-in slide-in-from-top-4 duration-300">
            <div className="flex items-center gap-4">
              <span className="bg-zinc-800 px-3 py-1 rounded-lg text-sm font-bold text-zinc-400">
                {t.bulkSelected.replace('{count}', String(selectedIds.length))}
              </span>
              <div className="h-4 w-px bg-zinc-700" />
              <button
                onClick={() => handleBulkAction('extend', 7)}
                className="text-sm font-bold hover:text-zinc-400 transition-colors flex items-center gap-2"
              >
                {t.bulkExtend}
              </button>
              <button
                onClick={() => handleBulkAction('delete')}
                className="text-sm font-bold text-zinc-400 hover:text-zinc-300 transition-colors flex items-center gap-2"
              >
                <Trash2 className="w-4 h-4" /> {t.bulkDelete}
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
              {editingCoupon ? t.modalEditTitle : t.modalAddTitle}
            </h2>
            <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-sm font-medium text-zinc-700">{t.labelCode}</label>
                  <button
                    type="button"
                    onClick={generateRandomCode}
                    className="text-xs font-bold text-indigo-600 hover:text-indigo-800 transition-colors flex items-center gap-1.5 bg-indigo-50 hover:bg-indigo-100 px-2.5 py-1 rounded-md border border-indigo-100"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                    Tạo mã ngẫu nhiên
                  </button>
                </div>
                <input
                  type="text"
                  name="code"
                  required
                  value={formData.code}
                  onChange={handleChange}
                  placeholder={t.placeholderCode}
                  className="w-full px-4 py-2 border border-zinc-200 rounded-md focus:ring-2 focus:ring-black focus:border-transparent uppercase font-mono tracking-wider font-bold"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-zinc-700 mb-2">
                  {t.labelType}
                </label>
                <select
                  name="discount_type"
                  value={formData.discount_type}
                  onChange={handleChange}
                  className="w-full px-4 py-2 border border-zinc-200 rounded-md focus:ring-2 focus:ring-black focus:border-transparent"
                >
                  <option value="percent">{t.typePercent}</option>
                  <option value="fixed">{t.typeFixed}</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-zinc-700 mb-2">
                  {t.labelValue}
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
                <label className="block text-sm font-medium text-zinc-700 mb-2">
                  {t.labelDesc}
                </label>
                <input
                  type="text"
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  placeholder={t.placeholderDesc}
                  className="w-full px-4 py-2 border border-zinc-200 rounded-md focus:ring-2 focus:ring-black focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-zinc-700 mb-2">
                  {t.labelMinOrder}
                </label>
                <input
                  type="number"
                  name="min_order_amount"
                  step="1000"
                  value={formData.min_order_amount}
                  onChange={handleChange}
                  placeholder={t.placeholderMinOrder}
                  className="w-full px-4 py-2 border border-zinc-200 rounded-md focus:ring-2 focus:ring-black focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-zinc-700 mb-2">
                  {t.labelMaxDiscount}
                </label>
                <input
                  type="number"
                  name="max_discount_amount"
                  step="1000"
                  value={formData.max_discount_amount}
                  onChange={handleChange}
                  placeholder={t.placeholderMaxDiscount}
                  className="w-full px-4 py-2 border border-zinc-200 rounded-md focus:ring-2 focus:ring-black focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-zinc-700 mb-2">
                  {t.labelUsageLimit}
                </label>
                <input
                  type="number"
                  name="usage_limit"
                  value={formData.usage_limit}
                  onChange={handleChange}
                  placeholder={t.placeholderNoLimit}
                  className="w-full px-4 py-2 border border-zinc-200 rounded-md focus:ring-2 focus:ring-black focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-zinc-700 mb-2">
                  {t.labelUserLimit}
                </label>
                <input
                  type="number"
                  name="usage_limit_per_user"
                  value={formData.usage_limit_per_user}
                  onChange={handleChange}
                  placeholder={t.placeholderNoLimit}
                  className="w-full px-4 py-2 border border-zinc-200 rounded-md focus:ring-2 focus:ring-black focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-zinc-700 mb-2">
                  {t.labelStartsAt}
                </label>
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
                  {t.labelEndsAt}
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
                  {t.labelTier}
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
                  {editingCoupon ? t.btnUpdate : t.btnCreate}
                </button>
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-6 py-2 border border-zinc-200 rounded-md hover:bg-gray-50"
                >
                  {t.btnCancelForm}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Coupons Table */}
        <div className="bg-white rounded-3xl shadow-sm border border-zinc-100 overflow-x-auto">
          {loading ? (
            <div className="flex items-center justify-center h-64">
              <div className="text-center">
                <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
                <p className="mt-2 text-gray-600">{t.loading}</p>
              </div>
            </div>
          ) : coupons.length === 0 ? (
            <div className="flex items-center justify-center h-64">
              <p className="text-gray-600">{t.noData}</p>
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
                    {t.colCode}
                  </th>
                  <th className="px-6 py-4 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                    {t.colDiscount}
                  </th>
                  <th className="px-6 py-4 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                    {t.colCondition}
                  </th>
                  <th className="px-6 py-4 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                    {t.colTime}
                  </th>
                  <th className="px-6 py-4 text-right text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                    {t.colActions}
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
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold font-mono text-zinc-900 bg-zinc-100 px-2 py-0.5 rounded border border-zinc-200 tracking-wide">
                          {coupon.code}
                        </span>
                        <button
                          type="button"
                          onClick={() => copyToClipboard(coupon.code)}
                          className="text-xs text-zinc-500 hover:text-zinc-800 transition-colors p-1 hover:bg-zinc-100 rounded border border-transparent hover:border-zinc-200"
                          title="Sao chép mã"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      {coupon.description && (
                        <div className="text-xs text-zinc-500 mt-1">{coupon.description}</div>
                      )}
                      <div className="mt-1">
                        <span
                          className={`px-2.5 py-0.5 text-[9px] font-bold uppercase rounded-md border ${
                            coupon.applicable_tier === 'platinum'
                              ? 'bg-indigo-50 text-indigo-700 border-indigo-100/50'
                              : coupon.applicable_tier === 'gold'
                                ? 'bg-amber-50 text-amber-700 border-amber-100/50'
                                : coupon.applicable_tier === 'silver'
                                  ? 'bg-slate-50 text-slate-700 border-slate-200/50'
                                  : 'bg-orange-50 text-orange-700 border-orange-100/50'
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
                        <div>
                          {t.condMin.replace('{amount}', formatCurrency(coupon.min_order_amount))}
                        </div>
                      )}
                      {coupon.max_discount_amount && (
                        <div>
                          {t.condMax.replace(
                            '{amount}',
                            formatCurrency(coupon.max_discount_amount)
                          )}
                        </div>
                      )}
                      {coupon.usage_limit && (
                        <div>
                          {t.condUsage
                            .replace('{used}', String(coupon.times_used || 0))
                            .replace('{limit}', String(coupon.usage_limit))
                            .replace(
                              '{remaining}',
                              String(Math.max(0, coupon.usage_limit - (coupon.times_used || 0)))
                            )}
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
                                  const response = await fetch(
                                    `/api/admin/promo-codes/${coupon.id}`,
                                    {
                                      method: 'PUT',
                                      headers: { 'Content-Type': 'application/json' },
                                      body: JSON.stringify({
                                        is_active: coupon.is_active === 1 ? 0 : 1,
                                      }),
                                    }
                                  );

                                  if (!response.ok) {
                                    const data = await response.json().catch(() => null);
                                    toast.error(data?.message || t.toastStatusUpdateFail);
                                    return;
                                  }

                                  toast.success(
                                    coupon.is_active === 1 ? t.toastStatusOff : t.toastStatusOn
                                  );
                                  fetchCoupons();
                                } catch (e) {
                                  toast.error(t.toastStatusUpdateFail);
                                }
                              }}
                              className={`p-2 border rounded-lg transition-colors ${
                                coupon.is_active === 1
                                  ? 'bg-emerald-50 text-emerald-600 border-emerald-100 hover:bg-emerald-100 hover:text-emerald-700'
                                  : 'bg-amber-50 text-amber-600 border-amber-100 hover:bg-amber-100 hover:text-amber-700'
                              }`}
                              title={
                                coupon.is_active === 1
                                  ? t.tooltipToggleActive
                                  : t.tooltipToggleInactive
                              }
                            >
                              {coupon.is_active === 1 ? (
                                <ToggleRight className="w-4 h-4" />
                              ) : (
                                <ToggleLeft className="w-4 h-4" />
                              )}
                            </button>
                          </HasPermission>

                          <HasPermission do="view:audit_logs">
                            <button
                              onClick={() => openLogs(coupon.id, coupon.code)}
                              className="p-2 bg-indigo-50 text-indigo-600 border border-indigo-100 rounded-lg hover:bg-indigo-100 hover:text-indigo-700 transition-colors"
                              title={t.tooltipHistory}
                            >
                              <History className="w-4 h-4" />
                            </button>
                          </HasPermission>

                          <button
                            onClick={() => {
                              resetForm();
                              setShowForm(true);
                            }}
                            className="p-2 bg-emerald-50 text-emerald-600 border border-emerald-100 rounded-lg hover:bg-emerald-100 hover:text-emerald-700 transition-colors"
                            title={t.tooltipAddNew}
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                        </div>

                        {/* Row 2: View, Edit, Delete */}
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => setViewCoupon(coupon)}
                            className="p-2 bg-sky-50 text-sky-600 border border-sky-100 rounded-lg hover:bg-sky-100 hover:text-sky-700 transition-colors"
                            title={t.tooltipDetails}
                          >
                            <Eye className="w-4 h-4" />
                          </button>

                          <HasPermission do="write:vouchers">
                            <button
                              onClick={() => editCoupon(coupon)}
                              className="p-2 bg-blue-50 text-blue-600 border border-blue-100 rounded-lg hover:bg-blue-100 hover:text-blue-700 transition-colors"
                              title={t.tooltipEdit}
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                          </HasPermission>

                          <HasPermission do="delete:vouchers">
                            <button
                              onClick={() => deleteCoupon(coupon.id)}
                              className="p-2 bg-red-50 text-red-600 border border-red-100 rounded-lg hover:bg-red-100 hover:text-red-700 transition-colors"
                              title={t.tooltipDelete}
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

      {viewCoupon && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-3xl bg-white rounded-xl shadow-2xl max-h-[90vh] overflow-hidden flex flex-col">
            <div className="p-6 border-b flex items-center justify-between bg-zinc-50">
              <div>
                <h2 className="text-xl font-bold text-zinc-900">{t.modalDetailTitle}</h2>
                <p className="text-sm text-zinc-500">{viewCoupon.code}</p>
              </div>
              <button
                onClick={() => setViewCoupon(null)}
                className="p-2 text-zinc-400 hover:text-zinc-700 transition-colors"
                title={t.btnClose}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto">
              <dl className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div>
                  <dt className="text-zinc-500">{t.detailLabelCode}</dt>
                  <dd className="font-semibold text-zinc-900">{viewCoupon.code}</dd>
                </div>
                <div>
                  <dt className="text-zinc-500">{t.detailLabelStatus}</dt>
                  <dd className="font-semibold text-zinc-900">
                    {viewCoupon.is_active === 1 ? t.detailStatusOn : t.detailStatusOff}
                  </dd>
                </div>
                <div>
                  <dt className="text-zinc-500">{t.detailLabelDiscount}</dt>
                  <dd className="font-semibold text-zinc-900">{formatDiscount(viewCoupon)}</dd>
                </div>
                <div>
                  <dt className="text-zinc-500">{t.detailLabelTier}</dt>
                  <dd className="font-semibold text-zinc-900">
                    {viewCoupon.applicable_tier || 'bronze'}
                  </dd>
                </div>
                <div>
                  <dt className="text-zinc-500">{t.detailLabelMinOrder}</dt>
                  <dd className="font-semibold text-zinc-900">
                    {viewCoupon.min_order_amount
                      ? formatCurrency(viewCoupon.min_order_amount)
                      : t.condUnlimited}
                  </dd>
                </div>
                <div>
                  <dt className="text-zinc-500">{t.detailLabelMaxDiscount}</dt>
                  <dd className="font-semibold text-zinc-900">
                    {viewCoupon.max_discount_amount
                      ? formatCurrency(viewCoupon.max_discount_amount)
                      : t.condUnlimited}
                  </dd>
                </div>
                <div>
                  <dt className="text-zinc-500">{t.detailLabelUsage}</dt>
                  <dd className="font-semibold text-zinc-900">
                    {viewCoupon.times_used || 0}
                    {viewCoupon.usage_limit ? ` / ${viewCoupon.usage_limit}` : ''}
                  </dd>
                </div>
                <div>
                  <dt className="text-zinc-500">{t.detailLabelUserLimit}</dt>
                  <dd className="font-semibold text-zinc-900">
                    {viewCoupon.usage_limit_per_user || t.condUnlimited}
                  </dd>
                </div>
                <div>
                  <dt className="text-zinc-500">{t.detailLabelStarts}</dt>
                  <dd className="font-semibold text-zinc-900">
                    {viewCoupon.starts_at
                      ? formatDateTime(viewCoupon.starts_at)
                      : t.startsImmediate}
                  </dd>
                </div>
                <div>
                  <dt className="text-zinc-500">{t.detailLabelEnds}</dt>
                  <dd className="font-semibold text-zinc-900">
                    {viewCoupon.ends_at ? formatDateTime(viewCoupon.ends_at) : t.condUnlimited}
                  </dd>
                </div>
                <div>
                  <dt className="text-zinc-500">{t.detailLabelCreated}</dt>
                  <dd className="font-semibold text-zinc-900">
                    {formatDateTime(viewCoupon.created_at)}
                  </dd>
                </div>
                <div className="md:col-span-2">
                  <dt className="text-zinc-500">{t.detailLabelDesc}</dt>
                  <dd className="font-semibold text-zinc-900">{viewCoupon.description || '-'}</dd>
                </div>
              </dl>
            </div>

            <div className="p-4 border-t bg-zinc-50 text-right">
              <button
                onClick={() => setViewCoupon(null)}
                className="px-5 py-2 bg-black text-white rounded-lg hover:bg-zinc-800 transition-colors"
              >
                {t.btnClose}
              </button>
            </div>
          </div>
        </div>
      )}

      <AuditLogModal
        isOpen={logModal.isOpen}
        onClose={() => setLogModal({ ...logModal, isOpen: false })}
        entityType="coupons"
        entityId={logModal.couponId || ''}
        title={`Coupon: ${logModal.couponCode}`}
      />

      <AlertModal
        isOpen={confirmModalState.isOpen}
        onClose={() => setConfirmModalState((prev) => ({ ...prev, isOpen: false }))}
        title={confirmModalState.title}
        message={confirmModalState.message}
        confirmText="Xác nhận"
        cancelText="Hủy bỏ"
        onConfirm={confirmModalState.onConfirm}
        type="error"
      />
    </AdminLayout>
  );
}
