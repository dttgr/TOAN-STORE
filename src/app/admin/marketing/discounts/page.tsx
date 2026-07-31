'use client';

import { useEffect, useState, useMemo } from 'react';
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
  Search,
  AlertTriangle,
  PlayCircle,
  PauseCircle,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useLanguage } from '@/contexts/LanguageContext';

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
  const { language } = useLanguage();
  const isEn = language === 'en';

  const [discounts, setDiscounts] = useState<BulkDiscount[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editingDiscount, setEditingDiscount] = useState<BulkDiscount | null>(null);
  const [now, setNow] = useState(new Date());

  // Filter & Search states
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'scheduled' | 'paused_ended'>(
    'all'
  );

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
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const fetchDiscounts = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/admin/marketing/bulk-discounts');
      const data = await res.json();
      if (data.success) setDiscounts(data.data || []);
    } catch (error) {
      console.error('Error fetching discounts:', error);
      toast.error(isEn ? 'Error loading data' : 'Lỗi khi tải dữ liệu');
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const res = await fetch('/api/admin/categories');
      const data = await res.json();
      if (data.success) setCategories(data.data || []);
    } catch (e) {
      console.error(e);
    }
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
          editingDiscount
            ? isEn
              ? 'Campaign updated successfully'
              : 'Đã cập nhật chiến dịch thành công'
            : isEn
              ? 'New campaign scheduled successfully'
              : 'Đã lên lịch chiến dịch mới'
        );
        handleCloseModal();
        fetchDiscounts();
      } else {
        toast.error(data.message || (isEn ? 'Failed to save' : 'Lỗi khi lưu'));
      }
    } catch (error) {
      console.error('Error saving discount:', error);
      toast.error(isEn ? 'Error saving campaign' : 'Lỗi khi lưu chiến dịch');
    } finally {
      setSaving(false);
    }
  };

  const isExpired = (endTime: string) => new Date(endTime) < now;
  const isStarted = (startTime: string) => new Date(startTime) <= now;

  const getStatus = (discount: BulkDiscount) => {
    if (discount.isActive === 0)
      return {
        key: 'paused',
        label: isEn ? 'Paused' : 'Tạm dừng',
        color: 'bg-rose-50 text-rose-700 border border-rose-100/60',
      };
    if (isExpired(discount.endTime))
      return {
        key: 'ended',
        label: isEn ? 'Ended' : 'Đã kết thúc',
        color: 'bg-zinc-100 text-zinc-600 border border-zinc-200/60',
      };
    if (!isStarted(discount.startTime))
      return {
        key: 'scheduled',
        label: isEn ? 'Scheduled' : 'Chờ bắt đầu',
        color: 'bg-amber-50 text-amber-700 border border-amber-100/60',
      };
    return {
      key: 'active',
      label: isEn ? 'Active' : 'Đang chạy',
      color: 'bg-emerald-50 text-emerald-700 border border-emerald-100/60',
    };
  };

  // KPI Calculations
  const stats = useMemo(() => {
    let activeCount = 0;
    let scheduledCount = 0;
    let pausedEndedCount = 0;

    discounts.forEach((d) => {
      const st = getStatus(d);
      if (st.key === 'active') activeCount++;
      else if (st.key === 'scheduled') scheduledCount++;
      else pausedEndedCount++;
    });

    return {
      total: discounts.length,
      active: activeCount,
      scheduled: scheduledCount,
      pausedEnded: pausedEndedCount,
    };
  }, [discounts, now]);

  // Filtered Discounts
  const filteredDiscounts = useMemo(() => {
    return discounts.filter((d) => {
      const matchesSearch =
        d.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (d.categoryName && d.categoryName.toLowerCase().includes(searchQuery.toLowerCase()));

      const st = getStatus(d);
      let matchesStatus = true;
      if (statusFilter === 'active') matchesStatus = st.key === 'active';
      else if (statusFilter === 'scheduled') matchesStatus = st.key === 'scheduled';
      else if (statusFilter === 'paused_ended')
        matchesStatus = st.key === 'paused' || st.key === 'ended';

      return matchesSearch && matchesStatus;
    });
  }, [discounts, searchQuery, statusFilter, now]);

  // Format remaining time for active campaign
  const formatRemainingTime = (endTimeStr: string) => {
    const diff = new Date(endTimeStr).getTime() - now.getTime();
    if (diff <= 0) return isEn ? 'Ended' : 'Đã kết thúc';
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((diff % (1000 * 60)) / 1000);
    return `${hours}h ${minutes}m ${seconds}s`;
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold text-zinc-900 flex items-center gap-2">
              <Percent className="w-6 h-6 text-zinc-600" />
              {isEn ? 'Bulk Discount Campaigns' : 'Chiến dịch Giảm giá (Bulk Discount)'}
            </h1>
            <p className="text-zinc-500 text-sm mt-1">
              {isEn
                ? 'Schedule and manage bulk discounts for product categories'
                : 'Lên lịch và quản lý giảm giá hàng loạt cho toàn bộ danh mục sản phẩm'}
            </p>
          </div>
          <button
            onClick={() => setShowModal(true)}
            className="px-4 py-2.5 bg-black text-white rounded-xl flex items-center gap-2 text-sm font-bold shadow-sm hover:bg-zinc-800 transition-all"
          >
            <Plus size={18} /> {isEn ? 'Schedule Campaign' : 'Lên lịch chiến dịch'}
          </button>
        </div>

        {/* KPI Stats Header */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-2xl border border-zinc-100 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">
                {isEn ? 'Total' : 'Tổng số'}
              </p>
              <p className="text-2xl font-bold text-zinc-900 mt-1">{stats.total}</p>
            </div>
            <div className="p-3 bg-zinc-50 text-zinc-600 rounded-xl">
              <Tag size={20} />
            </div>
          </div>
          <div className="bg-white p-5 rounded-2xl border border-zinc-100 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-emerald-600 uppercase tracking-wider">
                {isEn ? 'Active' : 'Đang chạy'}
              </p>
              <p className="text-2xl font-bold text-emerald-600 mt-1">{stats.active}</p>
            </div>
            <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
              <PlayCircle size={20} />
            </div>
          </div>
          <div className="bg-white p-5 rounded-2xl border border-zinc-100 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-amber-600 uppercase tracking-wider">
                {isEn ? 'Scheduled' : 'Chờ chạy'}
              </p>
              <p className="text-2xl font-bold text-amber-600 mt-1">{stats.scheduled}</p>
            </div>
            <div className="p-3 bg-amber-50 text-amber-600 rounded-xl">
              <Clock size={20} />
            </div>
          </div>
          <div className="bg-white p-5 rounded-2xl border border-zinc-100 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">
                {isEn ? 'Paused / Ended' : 'Tạm dừng / Kết thúc'}
              </p>
              <p className="text-2xl font-bold text-zinc-600 mt-1">{stats.pausedEnded}</p>
            </div>
            <div className="p-3 bg-zinc-100 text-zinc-500 rounded-xl">
              <PauseCircle size={20} />
            </div>
          </div>
        </div>

        {/* Filter & Search Bar */}
        <div className="bg-white p-4 rounded-2xl border border-zinc-100 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                isEn ? 'Search campaign or category...' : 'Tìm theo tên hoặc danh mục...'
              }
              className="w-full pl-9 pr-4 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-xs outline-none focus:border-black transition-colors"
            />
          </div>

          <div className="flex items-center gap-1 bg-zinc-100 p-1 rounded-xl w-full sm:w-auto text-xs font-bold">
            <button
              onClick={() => setStatusFilter('all')}
              className={`flex-1 sm:flex-none px-3 py-1.5 rounded-lg transition-all ${
                statusFilter === 'all'
                  ? 'bg-white text-black shadow-sm'
                  : 'text-zinc-500 hover:text-black'
              }`}
            >
              {isEn ? 'All' : 'Tất cả'} ({discounts.length})
            </button>
            <button
              onClick={() => setStatusFilter('active')}
              className={`flex-1 sm:flex-none px-3 py-1.5 rounded-lg transition-all ${
                statusFilter === 'active'
                  ? 'bg-white text-emerald-700 shadow-sm'
                  : 'text-zinc-500 hover:text-emerald-700'
              }`}
            >
              {isEn ? 'Active' : 'Đang chạy'} ({stats.active})
            </button>
            <button
              onClick={() => setStatusFilter('scheduled')}
              className={`flex-1 sm:flex-none px-3 py-1.5 rounded-lg transition-all ${
                statusFilter === 'scheduled'
                  ? 'bg-white text-amber-700 shadow-sm'
                  : 'text-zinc-500 hover:text-amber-700'
              }`}
            >
              {isEn ? 'Scheduled' : 'Chờ chạy'} ({stats.scheduled})
            </button>
            <button
              onClick={() => setStatusFilter('paused_ended')}
              className={`flex-1 sm:flex-none px-3 py-1.5 rounded-lg transition-all ${
                statusFilter === 'paused_ended'
                  ? 'bg-white text-zinc-800 shadow-sm'
                  : 'text-zinc-500 hover:text-zinc-800'
              }`}
            >
              {isEn ? 'Paused/Ended' : 'Khác'} ({stats.pausedEnded})
            </button>
          </div>
        </div>

        {/* Campaign Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {loading ? (
            <div className="col-span-full py-20 text-center">
              <Loader2 className="w-10 h-10 animate-spin mx-auto text-zinc-500 mb-2" />
              <p className="text-gray-400">
                {isEn ? 'Syncing campaigns...' : 'Đang đồng bộ chiến dịch...'}
              </p>
            </div>
          ) : filteredDiscounts.length === 0 ? (
            <div className="col-span-full py-20 text-center bg-white rounded-2xl border border-dashed border-zinc-200">
              <Tag className="w-12 h-12 mx-auto text-gray-200 mb-4" />
              <p className="text-zinc-500 font-medium">
                {isEn
                  ? 'No bulk discount campaigns found'
                  : 'Chưa tìm thấy chiến dịch giảm giá phù hợp'}
              </p>
              <button
                onClick={() => setShowModal(true)}
                className="text-zinc-500 text-sm font-bold mt-2 hover:underline"
              >
                {isEn ? 'Create campaign now' : 'Tạo chiến dịch ngay'}
              </button>
            </div>
          ) : (
            filteredDiscounts.map((discount) => {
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
                        {isEn ? 'Applies to:' : 'Áp dụng:'}{' '}
                        <span className="text-zinc-600 font-bold">
                          {discount.categoryName || (isEn ? 'All Products' : 'Tất cả sản phẩm')}
                        </span>
                      </p>
                    </div>

                    {status.key === 'active' && (
                      <div className="px-3 py-2 bg-emerald-50/70 border border-emerald-100 rounded-xl flex items-center justify-between text-xs text-emerald-800 font-semibold">
                        <span className="flex items-center gap-1 text-[11px]">
                          <Sparkles className="w-3.5 h-3.5 text-emerald-600 animate-spin" />
                          {isEn ? 'Time Left:' : 'Còn lại:'}
                        </span>
                        <span className="font-mono font-bold text-emerald-900">
                          {formatRemainingTime(discount.endTime)}
                        </span>
                      </div>
                    )}

                    <div className="pt-2 space-y-2 border-t border-gray-50">
                      <div className="flex items-center gap-2 text-[10px] text-zinc-500">
                        <Calendar size={12} />
                        <span>
                          {isEn ? 'From:' : 'Từ:'}{' '}
                          {new Date(discount.startTime).toLocaleString(isEn ? 'en-US' : 'vi-VN')}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-[10px] text-zinc-500">
                        <Clock size={12} />
                        <span>
                          {isEn ? 'To:' : 'Đến:'}{' '}
                          {new Date(discount.endTime).toLocaleString(isEn ? 'en-US' : 'vi-VN')}
                        </span>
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
                          toast.success(isEn ? 'Updated status' : 'Đã cập nhật trạng thái');
                          fetchDiscounts();
                        } catch (e) {
                          console.error('Error toggling discount:', e);
                          toast.error(isEn ? 'Update failed' : 'Lỗi cập nhật');
                        }
                      }}
                      className={`p-2 border rounded-lg transition-all ${
                        discount.isActive === 1
                          ? 'bg-emerald-50 text-emerald-600 border-emerald-100 hover:bg-emerald-100 hover:text-emerald-700'
                          : 'bg-amber-50 text-amber-600 border-amber-100 hover:bg-amber-100 hover:text-amber-700'
                      }`}
                      title={
                        discount.isActive === 1
                          ? isEn
                            ? 'Pause Campaign'
                            : 'Tạm dừng chiến dịch'
                          : isEn
                            ? 'Activate Campaign'
                            : 'Kích hoạt lại'
                      }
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
                      title={isEn ? 'Logs' : 'Lịch sử'}
                    >
                      <History size={16} />
                    </button>
                    <button
                      onClick={() => {
                        const categoriesText =
                          discount.categoryName || (isEn ? 'All Products' : 'Tất cả sản phẩm');
                        const activeText =
                          discount.isActive === 1
                            ? isEn
                              ? 'Active'
                              : 'Đang kích hoạt'
                            : isEn
                              ? 'Paused'
                              : 'Đang tạm dừng';
                        toast.success(
                          `${isEn ? 'Campaign:' : 'Chiến dịch:'} ${discount.name}\n${isEn ? 'Discount:' : 'Giảm:'} -${discount.discountPercentage}%\n${isEn ? 'Applies:' : 'Áp dụng:'} ${categoriesText}\n${isEn ? 'Status:' : 'Trạng thái:'} ${activeText}`,
                          { duration: 4000 }
                        );
                      }}
                      className="p-2 bg-sky-50 text-sky-600 border border-sky-100 rounded-lg hover:bg-sky-100 hover:text-sky-700 transition-all"
                      title={isEn ? 'View Details' : 'Xem chi tiết'}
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
                      title={isEn ? 'Edit' : 'Cài đặt'}
                    >
                      <Settings size={16} />
                    </button>
                    <button
                      onClick={async () => {
                        if (
                          window.confirm(
                            isEn
                              ? `Are you sure you want to delete campaign "${discount.name}"?`
                              : `Bạn có chắc chắn muốn xóa chiến dịch giảm giá "${discount.name}" không?`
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
                              toast.success(
                                isEn ? 'Campaign deleted' : 'Đã xóa chiến dịch thành công'
                              );
                              fetchDiscounts();
                            } else {
                              toast.error(data.message || (isEn ? 'Delete failed' : 'Lỗi khi xóa'));
                            }
                          } catch (e) {
                            console.error('Error deleting discount:', e);
                            toast.error(isEn ? 'Connection error' : 'Lỗi khi kết nối server');
                          }
                        }
                      }}
                      className="p-2 bg-red-50 text-red-600 border border-red-100 rounded-lg hover:bg-red-100 hover:text-red-700 transition-all"
                      title={isEn ? 'Delete' : 'Xóa'}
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
                {editingDiscount
                  ? isEn
                    ? 'Update Bulk Discount Campaign'
                    : 'Cập Nhật Chiến Dịch Giảm Giá'
                  : isEn
                    ? 'New Marketing Campaign'
                    : 'Chiến dịch Marketing Mới'}
              </h3>
              <button onClick={handleCloseModal}>
                <XCircle className="text-gray-400 pointer hover:text-gray-600" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-zinc-500 uppercase mb-1">
                  {isEn ? 'Campaign Name' : 'Tên chiến dịch'}
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder={isEn ? 'e.g. Weekend Super Sale' : 'VD: Flash Sale Cuối Tuần'}
                  className="w-full px-4 py-2 bg-gray-50 border-none rounded-lg text-sm focus:ring-1 focus:ring-black outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-zinc-500 uppercase mb-1">
                    {isEn ? 'Discount (% )' : 'Mức giảm (%)'}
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
                    {isEn ? 'Category' : 'Danh mục áp dụng'}
                  </label>
                  <select
                    value={formData.categoryId}
                    onChange={(e) => setFormData({ ...formData, categoryId: e.target.value })}
                    className="w-full px-4 py-2 bg-gray-50 border-none rounded-lg text-sm focus:ring-1 focus:ring-black outline-none"
                  >
                    <option value="">{isEn ? 'All Categories' : 'Tất cả danh mục'}</option>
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
                    {isEn ? 'Start Time' : 'Thời gian bắt đầu'}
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
                    {isEn ? 'End Time' : 'Thời gian kết thúc'}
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
                  {isEn ? 'Cancel' : 'Huỷ bỏ'}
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
                  {editingDiscount
                    ? isEn
                      ? 'Update Campaign'
                      : 'Cập nhật chiến dịch'
                    : isEn
                      ? 'Activate Campaign'
                      : 'Kích hoạt chiến dịch'}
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
