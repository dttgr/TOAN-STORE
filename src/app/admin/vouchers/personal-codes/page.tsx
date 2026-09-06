'use client';

import { useEffect, useState } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import { formatDate, formatCurrency } from '@/lib/utils/date-utils';
import { HasPermission } from '@/contexts/AdminAuthContext';
import AuditLogModal from '@/components/admin/AuditLogModal';
import { History, Eye, Edit, Trash2, Plus, X } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { toast } from 'react-hot-toast';
import AlertModal from '@/components/ui/AlertModal';

interface Voucher {
  id: number;
  code: string;
  value: number;
  discount_type: 'fixed' | 'percent';
  description: string | null;
  recipient_user_id: number | null;
  recipient_email: string | null;
  redeemed_by_user_id: number | null;
  min_order_value: number;
  applicable_tier: string | null;
  status: 'active' | 'inactive' | 'redeemed' | 'expired';
  valid_from: string | null;
  valid_until: string | null;
  redeemed_at: string | null;
  created_at: string;
  updated_at: string;
}

export default function AdminVouchersPage() {
  const { t: globalT } = useLanguage();
  const t = globalT.admin.personalCodes;

  const [vouchers, setVouchers] = useState<Voucher[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [viewVoucher, setViewVoucher] = useState<Voucher | null>(null);
  const [logModal, setLogModal] = useState<{
    isOpen: boolean;
    voucherId: number | null;
    voucherCode: string;
  }>({
    isOpen: false,
    voucherId: null,
    voucherCode: '',
  });
  const [formData, setFormData] = useState({
    code: '',
    value: 0,
    discount_type: 'fixed' as 'fixed' | 'percent',
    description: '',
    recipient_email: '',
    min_order_value: 0,
    valid_until: '',
    applicable_tier: 'bronze',
    status: 'active' as 'active' | 'inactive' | 'redeemed' | 'expired',
  });

  useEffect(() => {
    fetchVouchers();
  }, [page]);

  const openLogs = (id: number, code: string) => {
    setLogModal({ isOpen: true, voucherId: id, voucherCode: code });
  };

  const fetchVouchers = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/admin/vouchers?page=${page}&limit=20`);
      const data = await response.json();

      if (data.success) {
        setVouchers(data.data);
        setTotalPages(data.pagination?.totalPages || 1);
      }
    } catch (error) {
      console.error('Error fetching vouchers:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.code.trim() || !formData.value) {
      toast.error(t.alertRequired);
      return;
    }

    try {
      const method = editingId ? 'PUT' : 'POST';
      const response = await fetch('/api/admin/vouchers', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          value: parseFloat(formData.value.toString()),
          min_order_value: parseFloat(formData.min_order_value.toString()) || 0,
          recipient_email: formData.recipient_email || null,
          valid_until: formData.valid_until || null,
          ...(editingId && { id: editingId }),
        }),
      });

      const data = await response.json();

      if (data.success) {
        toast.success(editingId ? t.alertUpdateSuccess : t.alertCreateSuccess);
        resetForm();
        fetchVouchers();
      } else {
        toast.error(data.message || t.alertSaveFail);
      }
    } catch (error) {
      console.error('Error saving voucher:', error);
      toast.error(t.alertSaveFail);
    }
  };

  const handleEdit = (voucher: Voucher) => {
    setFormData({
      code: voucher.code,
      value: voucher.value,
      discount_type: voucher.discount_type || 'fixed',
      description: voucher.description || '',
      recipient_email: voucher.recipient_email || '',
      min_order_value: voucher.min_order_value || 0,
      valid_until: voucher.valid_until ? voucher.valid_until.split('T')[0] : '',
      applicable_tier: voucher.applicable_tier || 'bronze',
      status: voucher.status,
    });
    setEditingId(voucher.id);
    setShowForm(true);
  };

  const [deleteId, setDeleteId] = useState<number | null>(null);

  const handleDelete = (id: number) => {
    setDeleteId(id);
  };

  const confirmDelete = async () => {
    if (!deleteId) return;

    try {
      const response = await fetch(`/api/admin/vouchers?id=${deleteId}`, {
        method: 'DELETE',
      });

      const data = await response.json();

      if (data.success) {
        toast.success(t.alertDeleteSuccess);
        fetchVouchers();
      }
    } catch (error) {
      console.error('Error deleting voucher:', error);
      toast.error(t.alertDeleteFail);
    } finally {
      setDeleteId(null);
    }
  };

  const resetForm = () => {
    setFormData({
      code: '',
      value: 0,
      discount_type: 'fixed',
      description: '',
      recipient_email: '',
      min_order_value: 0,
      valid_until: '',
      applicable_tier: 'bronze',
      status: 'active',
    });
    setEditingId(null);
    setShowForm(false);
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-zinc-900">{t.title}</h1>
            <p className="mt-1 text-sm text-zinc-500">{t.subtitle}</p>
          </div>
          <HasPermission do="write:vouchers">
            <button
              onClick={() => setShowForm(true)}
              className="flex items-center gap-2 px-6 py-3 bg-black text-white rounded-xl hover:bg-zinc-800 transition-all font-bold shadow-lg shadow-zinc-200"
            >
              <Plus className="w-5 h-5" />
              {t.btnAddNew}
            </button>
          </HasPermission>
        </div>

        {showForm && (
          <div className="bg-white rounded-3xl p-6 md:p-8 border border-zinc-100 shadow-sm animate-in fade-in slide-in-from-top-4 duration-300">
            <div className="flex items-center justify-between mb-6 pb-4 border-b border-zinc-100">
              <h2 className="text-xl font-black uppercase tracking-tight text-zinc-900">
                {editingId ? t.formTitleEdit : t.formTitleCreate}
              </h2>
              <button
                type="button"
                onClick={resetForm}
                className="p-2 rounded-full hover:bg-zinc-100 text-zinc-400 hover:text-zinc-700 transition-colors"
              >
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <div>
                  <label className="block text-xs font-black uppercase tracking-wider text-zinc-700 mb-1.5">
                    {t.labelCode}
                  </label>
                  <input
                    type="text"
                    value={formData.code}
                    onChange={(e) =>
                      setFormData({ ...formData, code: e.target.value.toUpperCase() })
                    }
                    className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:bg-white focus:border-zinc-900 font-mono text-sm font-bold tracking-widest text-zinc-900 transition-all shadow-2xs outline-none disabled:opacity-60"
                    placeholder={t.placeholderCode}
                    disabled={!!editingId}
                  />
                </div>

                <div>
                  <label className="block text-xs font-black uppercase tracking-wider text-zinc-700 mb-1.5">
                    {t.labelType}
                  </label>
                  <select
                    value={formData.discount_type}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        discount_type: e.target.value as 'fixed' | 'percent',
                      })
                    }
                    className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:bg-white focus:border-zinc-900 font-medium text-sm text-zinc-900 transition-all shadow-2xs outline-none"
                  >
                    <option value="fixed">{t.typeFixed}</option>
                    <option value="percent">{t.typePercent}</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-black uppercase tracking-wider text-zinc-700 mb-1.5">
                    {t.labelValue}
                  </label>
                  <input
                    type="number"
                    value={formData.value}
                    onChange={(e) =>
                      setFormData({ ...formData, value: parseFloat(e.target.value) || 0 })
                    }
                    className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:bg-white focus:border-zinc-900 font-bold text-sm text-zinc-900 transition-all shadow-2xs outline-none"
                    placeholder={
                      formData.discount_type === 'percent'
                        ? t.placeholderValuePercent
                        : t.placeholderValueFixed
                    }
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-black uppercase tracking-wider text-zinc-700 mb-1.5">
                    {t.labelRecipientEmail}
                  </label>
                  <input
                    type="email"
                    value={formData.recipient_email}
                    onChange={(e) => setFormData({ ...formData, recipient_email: e.target.value })}
                    className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:bg-white focus:border-zinc-900 font-medium text-sm text-zinc-900 transition-all shadow-2xs outline-none"
                    placeholder={t.placeholderEmail}
                  />
                  <p className="mt-1.5 text-[11px] text-zinc-500 font-medium">{t.hintEmail}</p>
                </div>

                <div>
                  <label className="block text-xs font-black uppercase tracking-wider text-zinc-700 mb-1.5">
                    {t.labelMinOrder}
                  </label>
                  <input
                    type="number"
                    value={formData.min_order_value}
                    onChange={(e) =>
                      setFormData({ ...formData, min_order_value: parseFloat(e.target.value) || 0 })
                    }
                    className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:bg-white focus:border-zinc-900 font-medium text-sm text-zinc-900 transition-all shadow-2xs outline-none"
                    placeholder="0"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <div>
                  <label className="block text-xs font-black uppercase tracking-wider text-zinc-700 mb-1.5">
                    {t.labelExpiry}
                  </label>
                  <input
                    type="date"
                    value={formData.valid_until}
                    onChange={(e) => setFormData({ ...formData, valid_until: e.target.value })}
                    className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:bg-white focus:border-zinc-900 font-medium text-sm text-zinc-900 transition-all shadow-2xs outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-black uppercase tracking-wider text-zinc-700 mb-1.5">
                    {t.labelTier}
                  </label>
                  <select
                    value={formData.applicable_tier}
                    onChange={(e) => setFormData({ ...formData, applicable_tier: e.target.value })}
                    className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:bg-white focus:border-zinc-900 font-medium text-sm text-zinc-900 transition-all shadow-2xs outline-none"
                  >
                    <option value="bronze">{t.tierBronze}</option>
                    <option value="silver">{t.tierSilver}</option>
                    <option value="gold">{t.tierGold}</option>
                    <option value="platinum">{t.tierPlatinum}</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-black uppercase tracking-wider text-zinc-700 mb-1.5">
                    {t.labelStatus}
                  </label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                    className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:bg-white focus:border-zinc-900 font-medium text-sm text-zinc-900 transition-all shadow-2xs outline-none"
                  >
                    <option value="active">{t.statusActive}</option>
                    <option value="inactive">{t.statusInactive}</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-black uppercase tracking-wider text-zinc-700 mb-1.5">
                  {t.labelDesc}
                </label>
                <input
                  type="text"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:bg-white focus:border-zinc-900 font-medium text-sm text-zinc-900 transition-all shadow-2xs outline-none"
                  placeholder={t.placeholderDesc}
                />
              </div>

              <div className="flex items-center gap-3 pt-4 border-t border-zinc-100">
                <button
                  type="submit"
                  className="px-6 py-3 bg-zinc-900 hover:bg-black text-white font-black uppercase text-xs tracking-wider rounded-xl transition-all shadow-md active:scale-95"
                >
                  {editingId ? t.btnUpdate : t.btnCreate}
                </button>
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-6 py-3 bg-white border border-zinc-200 text-zinc-700 font-black uppercase text-xs tracking-wider rounded-xl hover:bg-zinc-50 hover:border-zinc-900 transition-all shadow-2xs active:scale-95"
                >
                  {t.btnCancel}
                </button>
              </div>
            </form>
          </div>
        )}

        <div className="bg-white rounded-lg shadow-sm border overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-zinc-100">
              <thead className="bg-zinc-50/50">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-zinc-500 uppercase tracking-wider">
                    {t.colCodeDesc}
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-zinc-500 uppercase tracking-wider">
                    {t.colValueCond}
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-zinc-500 uppercase tracking-wider">
                    {t.colEmail}
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-zinc-500 uppercase tracking-wider">
                    {t.colExpiry}
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-zinc-500 uppercase tracking-wider">
                    {t.colStatus}
                  </th>
                  <th className="px-6 py-4 text-right text-xs font-semibold text-zinc-500 uppercase tracking-wider whitespace-nowrap">
                    {t.colActions}
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-zinc-100">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-10 text-center text-zinc-500">
                      {t.loading}
                    </td>
                  </tr>
                ) : vouchers.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-10 text-center text-zinc-500">
                      {t.noData}
                    </td>
                  </tr>
                ) : (
                  vouchers.map((voucher) => (
                    <tr key={voucher.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="font-bold text-zinc-900">{voucher.code}</div>
                        <div className="text-xs text-zinc-500 max-w-[200px] truncate">
                          {voucher.description || t.noDesc}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="font-semibold text-zinc-600">
                          {voucher.discount_type === 'percent'
                            ? `${voucher.value}%`
                            : formatCurrency(voucher.value)}
                        </div>
                        <div className="text-xs text-zinc-500">
                          Min: {formatCurrency(voucher.min_order_value)}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        {voucher.recipient_email ? (
                          <div className="text-sm font-medium text-zinc-900 border-b border-gray-100 pb-0.5 inline-block">
                            {voucher.recipient_email}
                          </div>
                        ) : (
                          <span className="text-xs text-gray-400 italic">{t.publicVoucher}</span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm text-gray-600">
                          {voucher.valid_until ? formatDate(voucher.valid_until) : t.forever}
                        </div>
                        <div className="mt-1">
                          <span
                            className={`px-2.5 py-0.5 text-[9px] font-bold uppercase rounded-md border ${
                              voucher.applicable_tier === 'platinum'
                                ? 'bg-indigo-50 text-indigo-700 border-indigo-100/50'
                                : voucher.applicable_tier === 'gold'
                                  ? 'bg-amber-50 text-amber-700 border-amber-100/50'
                                  : voucher.applicable_tier === 'silver'
                                    ? 'bg-slate-50 text-slate-700 border-slate-200/50'
                                    : 'bg-orange-50 text-orange-700 border-orange-100/50'
                            }`}
                          >
                            {voucher.applicable_tier || 'bronze'}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                            voucher.status === 'active'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-100'
                              : voucher.status === 'redeemed'
                                ? 'bg-sky-50 text-sky-700 border-sky-100'
                                : voucher.status === 'expired'
                                  ? 'bg-zinc-100 text-zinc-500 border-zinc-200'
                                  : 'bg-rose-50 text-rose-700 border-rose-100'
                          }`}
                        >
                          {voucher.status === 'active'
                            ? t.statusBadgeActive
                            : voucher.status === 'redeemed'
                              ? t.statusBadgeRedeemed
                              : voucher.status === 'expired'
                                ? t.statusBadgeExpired
                                : t.statusBadgeInactive}
                        </span>
                      </td>
                      <td className="px-6 py-3 text-right">
                        <div className="grid grid-cols-2 gap-1.5 w-fit ml-auto">
                          <button
                            onClick={() => setViewVoucher(voucher)}
                            className="p-2 bg-sky-50 text-sky-600 border border-sky-100 rounded-lg hover:bg-sky-100 hover:text-sky-700 transition-colors"
                            title={t.tooltipView}
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <HasPermission do="view:audit_logs">
                            <button
                              onClick={() => openLogs(voucher.id, voucher.code)}
                              className="p-2 bg-indigo-50 text-indigo-600 border border-indigo-100 rounded-lg hover:bg-indigo-100 hover:text-indigo-700 transition-colors"
                              title={t.tooltipHistory}
                            >
                              <History className="w-4 h-4" />
                            </button>
                          </HasPermission>
                          <HasPermission do="write:vouchers">
                            <button
                              onClick={() => handleEdit(voucher)}
                              className="p-2 bg-blue-50 text-blue-600 border border-blue-100 rounded-lg hover:bg-blue-100 hover:text-blue-700 transition-colors"
                              title={t.tooltipEdit}
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                          </HasPermission>
                          <HasPermission do="delete:vouchers">
                            <button
                              onClick={() => handleDelete(voucher.id)}
                              className="p-2 bg-red-50 text-red-600 border border-red-100 rounded-lg hover:bg-red-100 hover:text-red-700 transition-colors"
                              title={t.tooltipDelete}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </HasPermission>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="px-6 py-4 bg-gray-50 border-t flex items-center justify-between">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="px-4 py-2 bg-zinc-50 text-zinc-700 border border-zinc-200 rounded-xl hover:bg-zinc-100 transition-all font-bold disabled:opacity-50 disabled:hover:bg-zinc-50 text-sm"
              >
                {t.btnPrev}
              </button>
              <span className="text-sm font-medium text-zinc-700">
                {t.pageOf.replace('{page}', String(page)).replace('{total}', String(totalPages))}
              </span>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="px-4 py-2 bg-zinc-50 text-zinc-700 border border-zinc-200 rounded-xl hover:bg-zinc-100 transition-all font-bold disabled:opacity-50 disabled:hover:bg-zinc-50 text-sm"
              >
                {t.btnNext}
              </button>
            </div>
          )}
        </div>
      </div>

      {viewVoucher && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-3xl bg-white rounded-xl shadow-2xl max-h-[90vh] overflow-hidden flex flex-col">
            <div className="p-6 border-b flex items-center justify-between bg-zinc-50">
              <div>
                <h2 className="text-xl font-bold text-zinc-900">{t.modalTitle}</h2>
                <p className="text-sm text-zinc-500">{viewVoucher.code}</p>
              </div>
              <button
                onClick={() => setViewVoucher(null)}
                className="p-2 text-zinc-400 hover:text-zinc-700 transition-colors"
                title={t.btnClose}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto">
              <dl className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div>
                  <dt className="text-zinc-500">{t.detailCode}</dt>
                  <dd className="font-semibold text-zinc-900">{viewVoucher.code}</dd>
                </div>
                <div>
                  <dt className="text-zinc-500">{t.detailStatus}</dt>
                  <dd className="font-semibold text-zinc-900">
                    {viewVoucher.status === 'active'
                      ? t.detailStatusActive
                      : viewVoucher.status === 'redeemed'
                        ? t.detailStatusRedeemed
                        : viewVoucher.status === 'expired'
                          ? t.detailStatusExpired
                          : t.detailStatusInactive}
                  </dd>
                </div>
                <div>
                  <dt className="text-zinc-500">{t.detailDiscount}</dt>
                  <dd className="font-semibold text-zinc-900">
                    {viewVoucher.discount_type === 'percent'
                      ? `${viewVoucher.value}%`
                      : formatCurrency(viewVoucher.value)}
                  </dd>
                </div>
                <div>
                  <dt className="text-zinc-500">{t.detailMinOrder}</dt>
                  <dd className="font-semibold text-zinc-900">
                    {formatCurrency(viewVoucher.min_order_value)}
                  </dd>
                </div>
                <div>
                  <dt className="text-zinc-500">{t.detailEmail}</dt>
                  <dd className="font-semibold text-zinc-900">
                    {viewVoucher.recipient_email || t.detailEmailPublic}
                  </dd>
                </div>
                <div>
                  <dt className="text-zinc-500">{t.detailTier}</dt>
                  <dd className="font-semibold text-zinc-900">
                    {viewVoucher.applicable_tier || 'bronze'}
                  </dd>
                </div>
                <div>
                  <dt className="text-zinc-500">{t.detailFrom}</dt>
                  <dd className="font-semibold text-zinc-900">
                    {viewVoucher.valid_from ? formatDate(viewVoucher.valid_from) : t.detailFromNow}
                  </dd>
                </div>
                <div>
                  <dt className="text-zinc-500">{t.detailUntil}</dt>
                  <dd className="font-semibold text-zinc-900">
                    {viewVoucher.valid_until
                      ? formatDate(viewVoucher.valid_until)
                      : t.detailUntilForever}
                  </dd>
                </div>
                <div>
                  <dt className="text-zinc-500">{t.detailRedeemedBy}</dt>
                  <dd className="font-semibold text-zinc-900">
                    {viewVoucher.redeemed_by_user_id || t.detailRedeemedByNone}
                  </dd>
                </div>
                <div>
                  <dt className="text-zinc-500">{t.detailRedeemedAt}</dt>
                  <dd className="font-semibold text-zinc-900">
                    {viewVoucher.redeemed_at
                      ? formatDate(viewVoucher.redeemed_at)
                      : t.detailRedeemedAtNone}
                  </dd>
                </div>
                <div>
                  <dt className="text-zinc-500">{t.detailCreated}</dt>
                  <dd className="font-semibold text-zinc-900">
                    {formatDate(viewVoucher.created_at)}
                  </dd>
                </div>
                <div>
                  <dt className="text-zinc-500">{t.detailUpdated}</dt>
                  <dd className="font-semibold text-zinc-900">
                    {formatDate(viewVoucher.updated_at)}
                  </dd>
                </div>
                <div className="md:col-span-2">
                  <dt className="text-zinc-500">{t.detailDesc}</dt>
                  <dd className="font-semibold text-zinc-900">
                    {viewVoucher.description || t.detailNoDesc}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="p-4 border-t bg-zinc-50 text-right">
              <button
                onClick={() => setViewVoucher(null)}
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
        entityType="vouchers"
        entityId={logModal.voucherId || ''}
        title={t.logModalTitle.replace('{code}', logModal.voucherCode)}
      />

      <AlertModal
        isOpen={deleteId !== null}
        onClose={() => setDeleteId(null)}
        title="Xác nhận xóa Voucher"
        message={t.alertDeleteConfirm}
        confirmText="Xác nhận xóa"
        cancelText="Hủy bỏ"
        onConfirm={confirmDelete}
        type="error"
      />
    </AdminLayout>
  );
}
