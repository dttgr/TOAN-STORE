'use client';

import { useEffect, useState } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import { formatDate, formatCurrency } from '@/lib/utils/date-utils';
import { HasPermission } from '@/contexts/AdminAuthContext';
import AuditLogModal from '@/components/admin/AuditLogModal';
import { History, Eye, Edit, Trash2, Plus, X } from 'lucide-react';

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
      alert('Vui lòng điền đầy đủ thông tin');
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
        alert(editingId ? 'Cập nhật thành công' : 'Tạo thành công');
        resetForm();
        fetchVouchers();
      } else {
        alert(data.message || 'Lỗi khi lưu');
      }
    } catch (error) {
      console.error('Error saving voucher:', error);
      alert('Lỗi khi lưu');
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

  const handleDelete = async (id: number) => {
    if (!confirm('Bạn có chắc chắn muốn xóa?')) return;

    try {
      const response = await fetch(`/api/admin/vouchers?id=${id}`, {
        method: 'DELETE',
      });

      const data = await response.json();

      if (data.success) {
        alert('Xóa thành công');
        fetchVouchers();
      }
    } catch (error) {
      console.error('Error deleting voucher:', error);
      alert('Lỗi khi xóa');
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
            <h1 className="text-3xl font-bold text-zinc-900">Quản lý Vouchers Cá nhân</h1>
            <p className="mt-1 text-sm text-zinc-500">
              Gán mã ưu đãi cho từng khách hàng cụ thể qua Email
            </p>
          </div>
          <HasPermission do="write:vouchers">
            <button
              onClick={() => setShowForm(true)}
              className="flex items-center gap-2 px-6 py-3 bg-black text-white rounded-xl hover:bg-zinc-800 transition-all font-bold shadow-lg shadow-zinc-200"
            >
              <Plus className="w-5 h-5" />
              Tạo Voucher mới
            </button>
          </HasPermission>
        </div>

        {showForm && (
          <div className="bg-white rounded-lg shadow-sm border p-6">
            <h2 className="text-xl font-helvetica-medium mb-6">
              {editingId ? 'Chỉnh sửa Voucher' : 'Tạo Voucher mới'}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-zinc-700">Mã Voucher *</label>
                  <input
                    type="text"
                    value={formData.code}
                    onChange={(e) =>
                      setFormData({ ...formData, code: e.target.value.toUpperCase() })
                    }
                    className="mt-1 block w-full px-3 py-2 border rounded-md focus:ring-black focus:border-black"
                    placeholder="VD: VIP-USER-2024"
                    disabled={!!editingId}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-zinc-700">Loại giảm giá</label>
                  <select
                    value={formData.discount_type}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        discount_type: e.target.value as 'fixed' | 'percent',
                      })
                    }
                    className="mt-1 block w-full px-3 py-2 border rounded-md focus:ring-black focus:border-black"
                  >
                    <option value="fixed">Cố định (đ)</option>
                    <option value="percent">Phần trăm (%)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-zinc-700">Giá trị giảm *</label>
                  <input
                    type="number"
                    value={formData.value}
                    onChange={(e) =>
                      setFormData({ ...formData, value: parseFloat(e.target.value) || 0 })
                    }
                    className="mt-1 block w-full px-3 py-2 border rounded-md focus:ring-black focus:border-black"
                    placeholder={formData.discount_type === 'percent' ? '10' : '50000'}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-zinc-700">
                    Email Người nhận (Target Email)
                  </label>
                  <input
                    type="email"
                    value={formData.recipient_email}
                    onChange={(e) => setFormData({ ...formData, recipient_email: e.target.value })}
                    className="mt-1 block w-full px-3 py-2 border rounded-md focus:ring-black focus:border-black"
                    placeholder="customer@example.com"
                  />
                  <p className="mt-1 text-xs text-zinc-500">
                    Chỉ người dùng có email này mới thấy và sử dụng được mã.
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-zinc-700">
                    Giá trị đơn hàng tối thiểu
                  </label>
                  <input
                    type="number"
                    value={formData.min_order_value}
                    onChange={(e) =>
                      setFormData({ ...formData, min_order_value: parseFloat(e.target.value) || 0 })
                    }
                    className="mt-1 block w-full px-3 py-2 border rounded-md focus:ring-black focus:border-black"
                    placeholder="0"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-zinc-700">Ngày hết hạn</label>
                  <input
                    type="date"
                    value={formData.valid_until}
                    onChange={(e) => setFormData({ ...formData, valid_until: e.target.value })}
                    className="mt-1 block w-full px-3 py-2 border rounded-md focus:ring-black focus:border-black"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-zinc-700">
                    Hạng thành viên tối thiểu
                  </label>
                  <select
                    value={formData.applicable_tier}
                    onChange={(e) => setFormData({ ...formData, applicable_tier: e.target.value })}
                    className="mt-1 block w-full px-3 py-2 border rounded-md focus:ring-black focus:border-black"
                  >
                    <option value="bronze">Bronze (Tất cả)</option>
                    <option value="silver">Silver trở lên</option>
                    <option value="gold">Gold trở lên</option>
                    <option value="platinum">Platinum</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-zinc-700">Trạng thái</label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                    className="mt-1 block w-full px-3 py-2 border rounded-md focus:ring-black focus:border-black"
                  >
                    <option value="active">Hoạt động</option>
                    <option value="inactive">Vô hiệu</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-zinc-700">
                  Mô tả hiển thị cho khách
                </label>
                <input
                  type="text"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="mt-1 block w-full px-3 py-2 border rounded-md focus:ring-black focus:border-black"
                  placeholder="VD: Quà tặng tri ân khách hàng thân thiết"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-black text-white font-bold rounded-xl hover:bg-zinc-800 transition-all shadow-sm"
                >
                  {editingId ? 'Cập nhật' : 'Tạo Voucher'}
                </button>
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-6 py-2.5 bg-white border border-zinc-200 text-zinc-700 font-bold rounded-xl hover:bg-zinc-50 hover:border-zinc-900 transition-all shadow-2xs"
                >
                  Hủy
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
                    Mã / Mô tả
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-zinc-500 uppercase tracking-wider">
                    Giá trị / ĐK
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-zinc-500 uppercase tracking-wider">
                    Email Người nhận
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-zinc-500 uppercase tracking-wider">
                    Hạn dùng / Hạng
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-zinc-500 uppercase tracking-wider">
                    Trạng thái
                  </th>
                  <th className="px-6 py-4 text-right text-xs font-semibold text-zinc-500 uppercase tracking-wider whitespace-nowrap">
                    Thao tác
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-zinc-100">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-10 text-center text-zinc-500">
                      Đang tải dữ liệu...
                    </td>
                  </tr>
                ) : vouchers.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-10 text-center text-zinc-500">
                      Chưa có voucher nào được tạo.
                    </td>
                  </tr>
                ) : (
                  vouchers.map((voucher) => (
                    <tr key={voucher.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="font-bold text-zinc-900">{voucher.code}</div>
                        <div className="text-xs text-zinc-500 max-w-[200px] truncate">
                          {voucher.description || 'Không có mô tả'}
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
                          <span className="text-xs text-gray-400 italic">Dùng chung (Public)</span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm text-gray-600">
                          {voucher.valid_until ? formatDate(voucher.valid_until) : 'Vĩnh viễn'}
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
                            ? 'Sẵn dùng'
                            : voucher.status === 'redeemed'
                              ? 'Đã dùng'
                              : voucher.status === 'expired'
                                ? 'Hết hạn'
                                : 'Vô hiệu'}
                        </span>
                      </td>
                      <td className="px-6 py-3 text-right">
                        <div className="grid grid-cols-2 gap-1.5 w-fit ml-auto">
                          <button
                            onClick={() => setViewVoucher(voucher)}
                            className="p-2 bg-sky-50 text-sky-600 border border-sky-100 rounded-lg hover:bg-sky-100 hover:text-sky-700 transition-colors"
                            title="Xem chi tiết"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <HasPermission do="view:audit_logs">
                            <button
                              onClick={() => openLogs(voucher.id, voucher.code)}
                              className="p-2 bg-indigo-50 text-indigo-600 border border-indigo-100 rounded-lg hover:bg-indigo-100 hover:text-indigo-700 transition-colors"
                              title="Nhật ký thay đổi"
                            >
                              <History className="w-4 h-4" />
                            </button>
                          </HasPermission>
                          <HasPermission do="write:vouchers">
                            <button
                              onClick={() => handleEdit(voucher)}
                              className="p-2 bg-blue-50 text-blue-600 border border-blue-100 rounded-lg hover:bg-blue-100 hover:text-blue-700 transition-colors"
                              title="Chỉnh sửa"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                          </HasPermission>
                          <HasPermission do="delete:vouchers">
                            <button
                              onClick={() => handleDelete(voucher.id)}
                              className="p-2 bg-red-50 text-red-600 border border-red-100 rounded-lg hover:bg-red-100 hover:text-red-700 transition-colors"
                              title="Xóa"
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
                Trước
              </button>
              <span className="text-sm font-medium text-zinc-700">
                Trang {page} / {totalPages}
              </span>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="px-4 py-2 bg-zinc-50 text-zinc-700 border border-zinc-200 rounded-xl hover:bg-zinc-100 transition-all font-bold disabled:opacity-50 disabled:hover:bg-zinc-50 text-sm"
              >
                Tiếp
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
                <h2 className="text-xl font-bold text-zinc-900">Chi tiết Voucher cá nhân</h2>
                <p className="text-sm text-zinc-500">{viewVoucher.code}</p>
              </div>
              <button
                onClick={() => setViewVoucher(null)}
                className="p-2 text-zinc-400 hover:text-zinc-700 transition-colors"
                title="Đóng"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto">
              <dl className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div>
                  <dt className="text-zinc-500">Mã</dt>
                  <dd className="font-semibold text-zinc-900">{viewVoucher.code}</dd>
                </div>
                <div>
                  <dt className="text-zinc-500">Trạng thái</dt>
                  <dd className="font-semibold text-zinc-900">
                    {viewVoucher.status === 'active'
                      ? 'Sẵn dụng'
                      : viewVoucher.status === 'redeemed'
                        ? 'Đã dùng'
                        : viewVoucher.status === 'expired'
                          ? 'Hết hạn'
                          : 'Vô hiệu'}
                  </dd>
                </div>
                <div>
                  <dt className="text-zinc-500">Giảm giá</dt>
                  <dd className="font-semibold text-zinc-900">
                    {viewVoucher.discount_type === 'percent'
                      ? `${viewVoucher.value}%`
                      : formatCurrency(viewVoucher.value)}
                  </dd>
                </div>
                <div>
                  <dt className="text-zinc-500">Đơn tối thiểu</dt>
                  <dd className="font-semibold text-zinc-900">
                    {formatCurrency(viewVoucher.min_order_value)}
                  </dd>
                </div>
                <div>
                  <dt className="text-zinc-500">Email nhận</dt>
                  <dd className="font-semibold text-zinc-900">
                    {viewVoucher.recipient_email || 'Dùng chung'}
                  </dd>
                </div>
                <div>
                  <dt className="text-zinc-500">Hạng áp dụng</dt>
                  <dd className="font-semibold text-zinc-900">
                    {viewVoucher.applicable_tier || 'bronze'}
                  </dd>
                </div>
                <div>
                  <dt className="text-zinc-500">Bắt đầu</dt>
                  <dd className="font-semibold text-zinc-900">
                    {viewVoucher.valid_from ? formatDate(viewVoucher.valid_from) : 'Ngay lập tức'}
                  </dd>
                </div>
                <div>
                  <dt className="text-zinc-500">Hết hạn</dt>
                  <dd className="font-semibold text-zinc-900">
                    {viewVoucher.valid_until ? formatDate(viewVoucher.valid_until) : 'Vĩnh viễn'}
                  </dd>
                </div>
                <div>
                  <dt className="text-zinc-500">Người đã dùng</dt>
                  <dd className="font-semibold text-zinc-900">
                    {viewVoucher.redeemed_by_user_id || 'Chưa dùng'}
                  </dd>
                </div>
                <div>
                  <dt className="text-zinc-500">Ngày dùng</dt>
                  <dd className="font-semibold text-zinc-900">
                    {viewVoucher.redeemed_at ? formatDate(viewVoucher.redeemed_at) : 'Chưa dùng'}
                  </dd>
                </div>
                <div>
                  <dt className="text-zinc-500">Ngày tạo</dt>
                  <dd className="font-semibold text-zinc-900">
                    {formatDate(viewVoucher.created_at)}
                  </dd>
                </div>
                <div>
                  <dt className="text-zinc-500">Cập nhật lần cuối</dt>
                  <dd className="font-semibold text-zinc-900">
                    {formatDate(viewVoucher.updated_at)}
                  </dd>
                </div>
                <div className="md:col-span-2">
                  <dt className="text-zinc-500">Mô tả</dt>
                  <dd className="font-semibold text-zinc-900">
                    {viewVoucher.description || 'Không có mô tả'}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="p-4 border-t bg-zinc-50 text-right">
              <button
                onClick={() => setViewVoucher(null)}
                className="px-5 py-2 bg-black text-white rounded-lg hover:bg-zinc-800 transition-colors"
              >
                Đóng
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
        title={`Voucher: ${logModal.voucherCode}`}
      />
    </AdminLayout>
  );
}
