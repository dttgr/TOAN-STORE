'use client';

import { useEffect, useState } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import AuditLogModal from '@/components/admin/AuditLogModal';
import {
  Plus,
  Trash2,
  Tag,
  Settings,
  Calendar,
  CheckCircle,
  XCircle,
  Clock,
  Loader2,
  Percent,
  Eye,
  History,
  ToggleLeft,
  ToggleRight,
} from 'lucide-react';
import { toast } from 'react-hot-toast';

interface BulkDiscount {
  id: number;
  name: string;
  discountPercentage: number;
  categoryId: number | null;
  categoryName: string | null;
  startTime: string;
  endTime: string;
  isActive: number;
}

export default function BulkDiscountPage() {
  const [discounts, setDiscounts] = useState<BulkDiscount[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editingDiscount, setEditingDiscount] = useState<BulkDiscount | null>(null);
  const [now, setNow] = useState(new Date());

  // Audit Log State
  const [auditOpen, setAuditOpen] = useState(false);
  const [auditTarget, setAuditTarget] = useState<{ id: number; name: string }>({ id: 0, name: '' });

  // New discount form
  const [formData, setFormData] = useState({
    name: '',
    discountPercentage: 10,
    categoryId: '',
    startTime: '',
    endTime: '',
  });

  useEffect(() => {
    fetchDiscounts();
    fetchCategories();

    const timer = setInterval(() => {
      setNow(new Date());
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  const fetchDiscounts = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/admin/marketing/bulk-discounts');
      const data = await res.json();
      if (data.success) setDiscounts(data.data);
    } catch (error) {
      console.error('Error fetching discounts:', error);
      toast.error('Lỗi khi tải dữ liệu');
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    const res = await fetch('/api/admin/categories');
    const data = await res.json();
    if (data.success) setCategories(data.data);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingDiscount(null);
    setFormData({
      name: '',
      discountPercentage: 10,
      categoryId: '',
      startTime: '',
      endTime: '',
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      const method = editingDiscount ? 'PUT' : 'POST';
      const bodyPayload = editingDiscount ? { id: editingDiscount.id, ...formData } : formData;

      const res = await fetch('/api/admin/marketing/bulk-discounts', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bodyPayload),
      });
      const data = await res.json();
      if (data.success) {
        toast.success(
          editingDiscount ? 'Đã cập nhật chiến dịch thành công' : 'Đã lên lịch chiến dịch mới'
        );
        handleCloseModal();
        fetchDiscounts();
      } else {
        toast.error(data.message || 'Lỗi khi lưu');
      }
    } catch (error) {
      console.error('Error saving discount:', error);
      toast.error('Lỗi khi lưu');
    } finally {
      setSaving(false);
    }
  };

  const isExpired = (endTime: string) => new Date(endTime) < now;
  const isStarted = (startTime: string) => new Date(startTime) <= now;

  const getStatus = (discount: BulkDiscount) => {
    if (discount.isActive === 0)
      return { label: 'Tạm dừng', color: 'bg-rose-50 text-rose-700 border border-rose-100/60' };
    if (isExpired(discount.endTime))
      return { label: 'Đã kết thúc', color: 'bg-zinc-100 text-zinc-600 border border-zinc-200/60' };
    if (!isStarted(discount.startTime))
      return {
        label: 'Chờ bắt đầu',
        color: 'bg-amber-50 text-amber-700 border border-amber-100/60',
      };
    return {
      label: 'Đang chạy',
      color: 'bg-emerald-50 text-emerald-700 border border-emerald-100/60',
    };
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex justify-between items-end">
          <div>
            <h1 className="text-2xl font-bold text-zinc-900 flex items-center gap-2">
              <Percent className="w-6 h-6 text-zinc-600" />
              Chiến dịch Giảm giá (Bulk Discount)
            </h1>
            <p className="text-zinc-500 text-sm mt-1">
              Lên lịch giảm giá hàng loạt cho toàn bộ danh mục sản phẩm
            </p>
          </div>
          <button
            onClick={() => setShowModal(true)}
            className="px-4 py-2 bg-black text-white rounded-lg flex items-center gap-2 text-sm font-bold shadow-sm hover:translate-y-[-1px] transition-all"
          >
            <Plus size={18} /> Lên lịch chiến dịch
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {loading ? (
            <div className="col-span-full py-20 text-center">
              <Loader2 className="w-10 h-10 animate-spin mx-auto text-zinc-500 mb-2" />
              <p className="text-gray-400">Đang đồng bộ chiến dịch...</p>
            </div>
          ) : discounts.length === 0 ? (
            <div className="col-span-full py-20 text-center bg-white rounded-2xl border border-dashed border-zinc-200">
              <Tag className="w-12 h-12 mx-auto text-gray-200 mb-4" />
              <p className="text-zinc-500 font-medium">
                Chưa có chiến dịch giảm giá nào được lên lịch
              </p>
              <button
                onClick={() => setShowModal(true)}
                className="text-zinc-500 text-sm font-bold mt-2 hover:underline"
              >
                Tạo chiến dịch ngay
              </button>
            </div>
          ) : (
            discounts.map((discount) => {
              const status = getStatus(discount);
              return (
                <div
                  key={discount.id}
                  className="bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all overflow-hidden flex flex-col"
                >
                  <div className="p-5 flex-1 space-y-4">
                    <div className="flex justify-between items-start">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${status.color}`}
                      >
                        {status.label}
                      </span>
                      <span className="text-2xl font-black text-zinc-600">
                        -{discount.discountPercentage}%
                      </span>
                    </div>

                    <div>
                      <h3 className="font-bold text-zinc-900 text-lg leading-tight">
                        {discount.name}
                      </h3>
                      <p className="text-xs text-zinc-500 mt-1 flex items-center gap-1 font-medium">
                        <Tag size={12} className="text-gray-400" />
                        Áp dụng:{' '}
                        <span className="text-zinc-600">
                          {discount.categoryName || 'Tất cả sản phẩm'}
                        </span>
                      </p>
                    </div>

                    <div className="pt-2 space-y-2 border-t border-gray-50">
                      <div className="flex items-center gap-2 text-[10px] text-zinc-500">
                        <Calendar size={12} />
                        <span>Từ: {new Date(discount.startTime).toLocaleString('vi-VN')}</span>
                      </div>
                      <div className="flex items-center gap-2 text-[10px] text-zinc-500">
                        <Clock size={12} />
                        <span>Đến: {new Date(discount.endTime).toLocaleString('vi-VN')}</span>
                      </div>
                    </div>
                  </div>
                  <div className="p-4 bg-gray-50 border-t border-gray-100 flex justify-end gap-1">
                    <button
                      onClick={async () => {
                        try {
                          await fetch(`/api/admin/marketing/bulk-discounts`, {
                            method: 'PATCH',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                              id: discount.id,
                              isActive: discount.isActive === 1 ? 0 : 1,
                            }),
                          });
                          fetchDiscounts();
                        } catch (e) {
                          console.error('Error toggling discount:', e);
                          toast.error('Lỗi cập nhật');
                        }
                      }}
                      className={`p-2 border rounded-lg transition-all ${
                        discount.isActive === 1
                          ? 'bg-emerald-50 text-emerald-600 border-emerald-100 hover:bg-emerald-100 hover:text-emerald-700'
                          : 'bg-amber-50 text-amber-600 border-amber-100 hover:bg-amber-100 hover:text-amber-700'
                      }`}
                      title={discount.isActive === 1 ? 'Tạm dừng chiến dịch' : 'Kích hoạt lại'}
                    >
                      {discount.isActive === 1 ? (
                        <ToggleLeft size={18} />
                      ) : (
                        <ToggleRight size={18} />
                      )}
                    </button>
                    <button
                      onClick={() => {
                        setAuditTarget({ id: discount.id, name: discount.name });
                        setAuditOpen(true);
                      }}
                      className="p-2 bg-indigo-50 text-indigo-600 border border-indigo-100 rounded-lg hover:bg-indigo-100 hover:text-indigo-700 transition-all"
                      title="Lịch sử"
                    >
                      <History size={16} />
                    </button>
                    <button
                      onClick={() => {
                        const categoriesText = discount.categoryName || 'Tất cả sản phẩm';
                        const activeText =
                          discount.isActive === 1 ? 'Đang kích hoạt' : 'Đang tạm dừng';
                        toast.success(
                          `Chiến dịch: ${discount.name}\nGiảm: -${discount.discountPercentage}%\nÁp dụng: ${categoriesText}\nTrạng thái: ${activeText}`,
                          { duration: 4000 }
                        );
                      }}
                      className="p-2 bg-sky-50 text-sky-600 border border-sky-100 rounded-lg hover:bg-sky-100 hover:text-sky-700 transition-all"
                      title="Xem chi tiết"
                    >
                      <Eye size={16} />
                    </button>
                    <button
                      onClick={() => {
                        setEditingDiscount(discount);
                        const formatForInput = (dateStr?: string) => {
                          if (!dateStr) return '';
                          const d = new Date(dateStr);
                          return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
                            .toISOString()
                            .slice(0, 16);
                        };
                        setFormData({
                          name: discount.name,
                          discountPercentage: discount.discountPercentage,
                          categoryId: discount.categoryId ? String(discount.categoryId) : '',
                          startTime: formatForInput(discount.startTime),
                          endTime: formatForInput(discount.endTime),
                        });
                        setShowModal(true);
                      }}
                      className="p-2 bg-blue-50 text-blue-600 border border-blue-100 rounded-lg hover:bg-blue-100 hover:text-blue-700 transition-all"
                      title="Cài đặt"
                    >
                      <Settings size={16} />
                    </button>
                    <button
                      onClick={async () => {
                        if (
                          window.confirm(
                            `Bạn có chắc chắn muốn xóa chiến dịch giảm giá "${discount.name}" không?`
                          )
                        ) {
                          try {
                            const res = await fetch(
                              `/api/admin/marketing/bulk-discounts?id=${discount.id}`,
                              {
                                method: 'DELETE',
                              }
                            );
                            const data = await res.json();
                            if (data.success) {
                              toast.success('Đã xóa chiến dịch thành công');
                              fetchDiscounts();
                            } else {
                              toast.error(data.message || 'Lỗi khi xóa');
                            }
                          } catch (e) {
                            console.error('Error deleting discount:', e);
                            toast.error('Lỗi khi kết nối server');
                          }
                        }
                      }}
                      className="p-2 bg-red-50 text-red-600 border border-red-100 rounded-lg hover:bg-red-100 hover:text-red-700 transition-all"
                      title="Xóa"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Modal Creating / Editing */}
      {showModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={handleCloseModal}
          />
          <div className="relative bg-white w-full max-w-lg rounded-2xl shadow-2xl flex flex-col overflow-hidden">
            <div className="p-6 border-b border-gray-50 flex items-center justify-between">
              <h3 className="text-xl font-bold text-zinc-900">
                {editingDiscount ? 'Cập Nhật Chiến Dịch Giảm Giá' : 'Chiến dịch Marketing Mới'}
              </h3>
              <button onClick={handleCloseModal}>
                <XCircle className="text-gray-400 pointer hover:text-gray-600" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-zinc-500 uppercase mb-1">
                  Tên chiến dịch
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="VD: Flash Sale Cuối Tuần"
                  className="w-full px-4 py-2 bg-gray-50 border-none rounded-lg text-sm focus:ring-1 focus:ring-black outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-zinc-500 uppercase mb-1">
                    Mức giảm (%)
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    max="99"
                    value={formData.discountPercentage}
                    onChange={(e) =>
                      setFormData({ ...formData, discountPercentage: parseInt(e.target.value) })
                    }
                    className="w-full px-4 py-2 bg-gray-50 border-none rounded-lg text-sm focus:ring-1 focus:ring-black outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-zinc-500 uppercase mb-1">
                    Danh mục áp dụng
                  </label>
                  <select
                    value={formData.categoryId}
                    onChange={(e) => setFormData({ ...formData, categoryId: e.target.value })}
                    className="w-full px-4 py-2 bg-gray-50 border-none rounded-lg text-sm focus:ring-1 focus:ring-black outline-none"
                  >
                    <option value="">Tất cả danh mục</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-zinc-500 uppercase mb-1">
                    Thời gian bắt đầu
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={formData.startTime}
                    onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                    className="w-full px-4 py-2 bg-gray-50 border-none rounded-lg text-sm focus:ring-1 focus:ring-black outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-zinc-500 uppercase mb-1">
                    Thời gian kết thúc
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={formData.endTime}
                    onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
                    className="w-full px-4 py-2 bg-gray-50 border-none rounded-lg text-sm focus:ring-1 focus:ring-black outline-none"
                  />
                </div>
              </div>
              <div className="pt-4 flex gap-3">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="flex-1 px-4 py-3 border border-gray-100 text-gray-600 rounded-xl text-sm font-bold hover:bg-gray-50"
                >
                  Huỷ bỏ
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 px-4 py-3 bg-black text-white rounded-xl text-sm font-bold shadow-lg shadow-black/10 hover:bg-gray-800 disabled:bg-gray-400 flex items-center justify-center gap-2"
                >
                  {saving ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <CheckCircle className="w-4 h-4" />
                  )}
                  {editingDiscount ? 'Cập nhật chiến dịch' : 'Kích hoạt chiến dịch'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Audit Log Modal */}
      <AuditLogModal
        isOpen={auditOpen}
        onClose={() => setAuditOpen(false)}
        entityType="bulk_discounts"
        entityId={auditTarget.id}
        title={auditTarget.name}
      />
    </AdminLayout>
  );
}
