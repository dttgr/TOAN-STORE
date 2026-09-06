'use client';

import { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import AdminLayout from '@/components/admin/AdminLayout';
import { formatDateTime } from '@/lib/utils/date-utils';
import {
  Plus,
  Edit,
  Trash2,
  Eye,
  Clock,
  CheckCircle,
  XCircle,
  History,
  ToggleLeft,
  ToggleRight,
  Zap,
  Search,
  RefreshCw,
  Sparkles,
  CheckSquare,
  Square,
  X,
  PlayCircle,
  PauseCircle,
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import { HasPermission } from '@/contexts/AdminAuthContext';
import AuditLogModal from '@/components/admin/AuditLogModal';
import TableSkeleton from '@/components/admin/TableSkeleton';
import { useLanguage } from '@/contexts/LanguageContext';

interface FlashSale {
  id: number;
  name: string;
  description: string;
  start_time: string;
  end_time: string;
  is_active: number;
  created_at: string;
}

export default function FlashSalesAdminPage() {
  const { language } = useLanguage();
  const isEn = language === 'en';

  const [flashSales, setFlashSales] = useState<FlashSale[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [now, setNow] = useState(new Date());

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<
    'all' | 'ongoing' | 'upcoming' | 'ended_disabled'
  >('all');

  // Audit Log State
  const [logModal, setLogModal] = useState<{
    isOpen: boolean;
    saleId: number | null;
    saleName: string;
  }>({
    isOpen: false,
    saleId: null,
    saleName: '',
  });

  const openLogs = (id: number, name: string) => {
    setLogModal({ isOpen: true, saleId: id, saleName: name });
  };

  useEffect(() => {
    fetchFlashSales();

    const timer = setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const fetchFlashSales = async () => {
    setLoading(true);
    setRefreshing(true);
    try {
      const response = await fetch(`/api/admin/flash-sales?t=${Date.now()}`, {
        cache: 'no-store',
      });
      const result = await response.json();
      if (result.success) {
        setFlashSales(result.data || []);
      }
    } catch (error) {
      console.error('Error fetching flash sales:', error);
      toast.error(isEn ? 'Error loading Flash Sales' : 'Lỗi khi tải Flash Sales');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const deleteFlashSale = async (id: number) => {
    if (
      !confirm(
        isEn
          ? 'Are you sure you want to delete this Flash Sale?'
          : 'Bạn có chắc chắn muốn xóa đợt Flash Sale này không?'
      )
    )
      return;

    try {
      const response = await fetch(`/api/admin/flash-sales/${id}`, {
        method: 'DELETE',
      });
      if (response.ok) {
        toast.success(isEn ? 'Flash Sale deleted!' : 'Đã xóa Flash Sale!');
        setFlashSales(flashSales.filter((fs) => fs.id !== id));
      } else {
        toast.error(isEn ? 'Error deleting' : 'Lỗi khi xóa');
      }
    } catch (error) {
      console.error('Error deleting flash sale:', error);
    }
  };

  const toggleStatus = async (id: number, currentStatus: number) => {
    try {
      const response = await fetch(`/api/admin/flash-sales/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: currentStatus === 1 ? 0 : 1 }),
      });
      if (response.ok) {
        toast.success(isEn ? 'Status updated!' : 'Đã cập nhật trạng thái!');
        fetchFlashSales();
      }
    } catch (error) {
      console.error('Error toggling status:', error);
    }
  };

  const handleBulkAction = async (action: 'delete' | 'status', value?: any) => {
    if (
      action === 'delete' &&
      !confirm(
        isEn
          ? `Delete ${selectedIds.length} campaigns?`
          : `Bạn có chắc muốn xóa ${selectedIds.length} chương trình?`
      )
    )
      return;

    try {
      const response = await fetch('/api/admin/flash-sales/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: selectedIds, action, value }),
      });
      if (response.ok) {
        toast.success(isEn ? 'Action completed' : 'Thực hiện thành công');
        setSelectedIds([]);
        fetchFlashSales();
      }
    } catch (error) {
      console.error('Error in bulk action:', error);
      toast.error(isEn ? 'Error performing bulk action' : 'Lỗi khi thực hiện hành động hàng loạt');
    }
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === filteredSales.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredSales.map((fs) => fs.id));
    }
  };

  const toggleSelect = (id: number) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter((i) => i !== id));
    } else {
      setSelectedIds([...selectedIds, id]);
    }
  };

  const getStatus = (fs: FlashSale) => {
    const start = new Date(fs.start_time);
    const end = new Date(fs.end_time);

    if (fs.is_active === 0)
      return {
        key: 'disabled',
        label: isEn ? 'Disabled' : 'Vô hiệu hóa',
        color: 'bg-rose-50 text-rose-700 border-rose-100/60',
        icon: <XCircle className="w-4 h-4" />,
      };
    if (now < start)
      return {
        key: 'upcoming',
        label: isEn ? 'Upcoming' : 'Sắp diễn ra',
        color: 'bg-amber-50 text-amber-700 border-amber-100/60',
        icon: <Clock className="w-4 h-4" />,
      };
    if (now > end)
      return {
        key: 'ended',
        label: isEn ? 'Ended' : 'Đã kết thúc',
        color: 'bg-zinc-100 text-zinc-600 border-zinc-200/60',
        icon: <CheckCircle className="w-4 h-4" />,
      };
    return {
      key: 'ongoing',
      label: isEn ? 'Ongoing' : 'Đang diễn ra',
      color: 'bg-emerald-50 text-emerald-700 border-emerald-100/60',
      icon: <Zap className="w-4 h-4 fill-emerald-500 text-emerald-600 animate-pulse" />,
    };
  };

  // KPI Calculations
  const stats = useMemo(() => {
    let ongoingCount = 0;
    let upcomingCount = 0;
    let endedDisabledCount = 0;

    flashSales.forEach((fs) => {
      const st = getStatus(fs);
      if (st.key === 'ongoing') ongoingCount++;
      else if (st.key === 'upcoming') upcomingCount++;
      else endedDisabledCount++;
    });

    return {
      total: flashSales.length,
      ongoing: ongoingCount,
      upcoming: upcomingCount,
      endedDisabled: endedDisabledCount,
    };
  }, [flashSales, now]);

  // Filtered List
  const filteredSales = useMemo(() => {
    return flashSales.filter((fs) => {
      const matchesSearch =
        fs.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (fs.description && fs.description.toLowerCase().includes(searchQuery.toLowerCase()));

      const st = getStatus(fs);
      let matchesStatus = true;
      if (statusFilter === 'ongoing') matchesStatus = st.key === 'ongoing';
      else if (statusFilter === 'upcoming') matchesStatus = st.key === 'upcoming';
      else if (statusFilter === 'ended_disabled')
        matchesStatus = st.key === 'ended' || st.key === 'disabled';

      return matchesSearch && matchesStatus;
    });
  }, [flashSales, searchQuery, statusFilter, now]);

  // Countdown formatter
  const formatCountdown = (endTimeStr: string) => {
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
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Zap className="w-6 h-6 text-amber-500 fill-amber-500 animate-pulse" />
              {isEn ? 'Flash Sales Management' : 'Quản lý Flash Sales'}
            </h1>
            <p className="text-zinc-500 text-sm mt-1">
              {isEn
                ? 'Create and manage flash sale discount events with limited time deals'
                : 'Tạo và quản lý các chương trình giảm giá chớp nhoáng theo khung giờ'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={fetchFlashSales}
              disabled={refreshing}
              className="px-4 py-2.5 bg-white text-zinc-700 border border-zinc-200 rounded-xl hover:bg-zinc-50 transition-all font-semibold text-sm flex items-center gap-2 shadow-sm disabled:opacity-50"
              title={isEn ? 'Refresh Live Data' : 'Làm mới dữ liệu'}
            >
              <RefreshCw className={`w-4 h-4 text-zinc-500 ${refreshing ? 'animate-spin' : ''}`} />
              {isEn ? 'Refresh' : 'Làm mới'}
            </button>

            <HasPermission do="write:flash_sales">
              <Link
                href="/admin/flash-sales/new"
                className="flex items-center gap-2 px-5 py-2.5 bg-black text-white rounded-xl hover:bg-zinc-800 transition-all font-bold text-sm shadow-md"
              >
                <Plus className="w-5 h-5" />
                {isEn ? 'Create Flash Sale' : 'Tạo mới Flash Sale'}
              </Link>
            </HasPermission>
          </div>
        </div>

        {/* KPI Stats Header */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-2xl border border-zinc-100 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">
                {isEn ? 'Total Events' : 'Tổng đợt Sale'}
              </p>
              <p className="text-2xl font-bold text-zinc-900 mt-1">{stats.total}</p>
            </div>
            <div className="p-3 bg-zinc-50 text-zinc-600 rounded-xl">
              <Zap size={20} />
            </div>
          </div>
          <div className="bg-white p-5 rounded-2xl border border-zinc-100 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-emerald-600 uppercase tracking-wider">
                {isEn ? 'Ongoing' : 'Đang diễn ra'}
              </p>
              <p className="text-2xl font-bold text-emerald-600 mt-1">{stats.ongoing}</p>
            </div>
            <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
              <PlayCircle size={20} />
            </div>
          </div>
          <div className="bg-white p-5 rounded-2xl border border-zinc-100 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-amber-600 uppercase tracking-wider">
                {isEn ? 'Upcoming' : 'Sắp diễn ra'}
              </p>
              <p className="text-2xl font-bold text-amber-600 mt-1">{stats.upcoming}</p>
            </div>
            <div className="p-3 bg-amber-50 text-amber-600 rounded-xl">
              <Clock size={20} />
            </div>
          </div>
          <div className="bg-white p-5 rounded-2xl border border-zinc-100 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">
                {isEn ? 'Ended / Disabled' : 'Kết thúc / Tắt'}
              </p>
              <p className="text-2xl font-bold text-zinc-600 mt-1">{stats.endedDisabled}</p>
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
              placeholder={isEn ? 'Search event name...' : 'Tìm tên chương trình...'}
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
              {isEn ? 'All' : 'Tất cả'} ({flashSales.length})
            </button>
            <button
              onClick={() => setStatusFilter('ongoing')}
              className={`flex-1 sm:flex-none px-3 py-1.5 rounded-lg transition-all ${
                statusFilter === 'ongoing'
                  ? 'bg-white text-emerald-700 shadow-sm'
                  : 'text-zinc-500 hover:text-emerald-700'
              }`}
            >
              {isEn ? 'Ongoing' : 'Đang diễn ra'} ({stats.ongoing})
            </button>
            <button
              onClick={() => setStatusFilter('upcoming')}
              className={`flex-1 sm:flex-none px-3 py-1.5 rounded-lg transition-all ${
                statusFilter === 'upcoming'
                  ? 'bg-white text-amber-700 shadow-sm'
                  : 'text-zinc-500 hover:text-amber-700'
              }`}
            >
              {isEn ? 'Upcoming' : 'Sắp tới'} ({stats.upcoming})
            </button>
            <button
              onClick={() => setStatusFilter('ended_disabled')}
              className={`flex-1 sm:flex-none px-3 py-1.5 rounded-lg transition-all ${
                statusFilter === 'ended_disabled'
                  ? 'bg-white text-zinc-800 shadow-sm'
                  : 'text-zinc-500 hover:text-zinc-800'
              }`}
            >
              {isEn ? 'Ended/Disabled' : 'Khác'} ({stats.endedDisabled})
            </button>
          </div>
        </div>

        {/* Bulk Action Bar */}
        {selectedIds.length > 0 && (
          <div className="sticky top-4 z-40 bg-zinc-900 text-white p-4 rounded-2xl shadow-2xl flex items-center justify-between animate-in fade-in slide-in-from-top-4 duration-300">
            <div className="flex items-center gap-4">
              <span className="bg-zinc-800 px-3 py-1 rounded-lg text-sm font-bold text-zinc-400">
                {selectedIds.length} {isEn ? 'selected' : 'chương trình đã chọn'}
              </span>
              <div className="h-4 w-px bg-zinc-700" />
              <button
                onClick={() => handleBulkAction('status', true)}
                className="text-sm font-bold hover:text-zinc-400 transition-colors flex items-center gap-2"
              >
                {isEn ? 'Activate' : 'Kích hoạt'}
              </button>
              <button
                onClick={() => handleBulkAction('status', false)}
                className="text-sm font-bold hover:text-zinc-400 transition-colors flex items-center gap-2"
              >
                {isEn ? 'Pause' : 'Tạm dừng'}
              </button>
              <button
                onClick={() => handleBulkAction('delete')}
                className="text-sm font-bold text-red-400 hover:text-red-300 transition-colors flex items-center gap-2"
              >
                <Trash2 className="w-4 h-4" /> {isEn ? 'Delete all' : 'Xóa tất cả'}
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

        <div className="bg-white rounded-3xl shadow-sm border border-zinc-100 overflow-x-auto">
          {loading ? (
            <TableSkeleton columns={5} rows={5} />
          ) : (
            <table className="min-w-full divide-y divide-zinc-100">
              <thead className="bg-zinc-50/50">
                <tr>
                  <th className="w-12 px-6 py-4">
                    <button
                      onClick={toggleSelectAll}
                      className="text-zinc-400 hover:text-zinc-900 transition-colors"
                    >
                      {selectedIds.length === filteredSales.length && filteredSales.length > 0 ? (
                        <CheckSquare className="w-5 h-5 text-zinc-600" />
                      ) : (
                        <Square className="w-5 h-5" />
                      )}
                    </button>
                  </th>
                  <th className="px-6 py-4 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                    {isEn ? 'Event Name' : 'Tên chương trình'}
                  </th>
                  <th className="px-6 py-4 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                    {isEn ? 'Schedule & Timer' : 'Thời gian & Đếm ngược'}
                  </th>
                  <th className="px-6 py-4 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                    {isEn ? 'Status' : 'Trạng thái'}
                  </th>
                  <th className="px-6 py-4 text-right text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                    {isEn ? 'Actions' : 'Hành động'}
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-zinc-100">
                {filteredSales.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-8 text-center text-zinc-400 italic">
                      {isEn ? 'No Flash Sales found' : 'Chưa tìm thấy đợt Flash Sale nào'}
                    </td>
                  </tr>
                ) : (
                  filteredSales.map((fs) => {
                    const status = getStatus(fs);
                    return (
                      <tr
                        key={fs.id}
                        className="hover:bg-zinc-50/50 transition-colors border-b last:border-0 border-zinc-100"
                      >
                        <td className="px-6 py-4 w-12">
                          <button
                            onClick={() => toggleSelect(fs.id)}
                            className="text-zinc-300 hover:text-zinc-900 transition-colors"
                          >
                            {selectedIds.includes(fs.id) ? (
                              <CheckSquare className="w-5 h-5 text-zinc-600" />
                            ) : (
                              <Square className="w-5 h-5" />
                            )}
                          </button>
                        </td>
                        <td className="px-6 py-4">
                          <div className="font-bold text-zinc-900 text-base">{fs.name}</div>
                          <div className="text-xs text-zinc-500 truncate max-w-xs mt-0.5">
                            {fs.description || (isEn ? 'No description' : 'Không có mô tả')}
                          </div>
                        </td>
                        <td className="px-6 py-4 text-xs text-zinc-600">
                          <div className="font-medium">
                            <span className="text-zinc-400 font-semibold">
                              {isEn ? 'Start:' : 'Bắt đầu:'}
                            </span>{' '}
                            {formatDateTime(fs.start_time)}
                          </div>
                          <div className="font-medium mt-0.5">
                            <span className="text-zinc-400 font-semibold">
                              {isEn ? 'End:' : 'Kết thúc:'}
                            </span>{' '}
                            {formatDateTime(fs.end_time)}
                          </div>

                          {status.key === 'ongoing' && (
                            <div className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-800 font-mono font-bold text-xs">
                              <Sparkles className="w-3.5 h-3.5 text-emerald-600 animate-spin" />
                              <span>{formatCountdown(fs.end_time)}</span>
                            </div>
                          )}
                        </td>
                        <td className="px-6 py-4">
                          <span
                            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${status.color}`}
                          >
                            {status.icon}
                            {status.label}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex flex-col items-end gap-1.5">
                            {/* Row 1: Status Toggle, Audit Log, View on Web */}
                            <div className="flex items-center justify-end gap-1.5">
                              <HasPermission do="write:flash_sales">
                                <button
                                  onClick={() => toggleStatus(fs.id, fs.is_active)}
                                  className={`p-2 border rounded-xl transition-all shadow-xs ${
                                    fs.is_active === 1
                                      ? 'bg-emerald-50 text-emerald-600 border-emerald-100 hover:bg-emerald-100 hover:text-emerald-700'
                                      : 'bg-amber-50 text-amber-600 border-amber-100 hover:bg-amber-100 hover:text-amber-700'
                                  }`}
                                  title={
                                    fs.is_active === 1
                                      ? isEn
                                        ? 'Disable'
                                        : 'Vô hiệu hóa'
                                      : isEn
                                        ? 'Enable'
                                        : 'Kích hoạt'
                                  }
                                >
                                  {fs.is_active === 1 ? (
                                    <ToggleRight className="w-4 h-4" />
                                  ) : (
                                    <ToggleLeft className="w-4 h-4" />
                                  )}
                                </button>
                              </HasPermission>

                              <HasPermission do="view:audit_logs">
                                <button
                                  onClick={() => openLogs(fs.id, fs.name)}
                                  className="p-2 bg-indigo-50 text-indigo-600 border border-indigo-100 rounded-xl hover:bg-indigo-100 hover:text-indigo-700 transition-all shadow-xs"
                                  title={isEn ? 'Audit Logs' : 'Xem nhật ký'}
                                >
                                  <History className="w-4 h-4" />
                                </button>
                              </HasPermission>

                              <Link
                                href={`/flash-sales`}
                                target="_blank"
                                className="p-2 bg-sky-50 text-sky-600 border border-sky-100 rounded-xl hover:bg-sky-100 hover:text-sky-700 transition-all shadow-xs"
                                title={isEn ? 'View on Web' : 'Xem trên website'}
                              >
                                <Eye className="w-4 h-4" />
                              </Link>
                            </div>

                            {/* Row 2: Edit, Delete */}
                            <div className="flex items-center justify-end gap-1.5">
                              <HasPermission do="write:flash_sales">
                                <Link
                                  href={`/admin/flash-sales/${fs.id}`}
                                  className="p-2 bg-blue-50 text-blue-600 border border-blue-100 rounded-xl hover:bg-blue-100 hover:text-blue-700 transition-all shadow-xs"
                                  title={isEn ? 'Edit' : 'Chỉnh sửa'}
                                >
                                  <Edit className="w-4 h-4" />
                                </Link>
                              </HasPermission>

                              <HasPermission do="delete:flash_sales">
                                <button
                                  onClick={() => deleteFlashSale(fs.id)}
                                  className="p-2 bg-red-50 text-red-600 border border-red-100 rounded-xl hover:bg-red-100 hover:text-red-700 transition-all shadow-xs"
                                  title={isEn ? 'Delete' : 'Xóa'}
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </HasPermission>
                            </div>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <AuditLogModal
        isOpen={logModal.isOpen}
        onClose={() => setLogModal({ ...logModal, isOpen: false })}
        entityType="flash_sales"
        entityId={logModal.saleId || ''}
        title={`Flash Sale: ${logModal.saleName}`}
      />
    </AdminLayout>
  );
}
