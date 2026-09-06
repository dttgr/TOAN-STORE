'use client';

import { useEffect, useState, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import AdminLayout from '@/components/admin/AdminLayout';
import { useLanguage } from '@/contexts/LanguageContext';
import { formatDateTime, formatCurrency } from '@/lib/utils/date-utils';
import { HasPermission } from '@/contexts/AdminAuthContext';
import AuditLogModal from '@/components/admin/AuditLogModal';
import TableSkeleton from '@/components/admin/TableSkeleton';
import {
  History,
  Eye,
  Download,
  CheckSquare,
  Square,
  X,
  Truck,
  CheckCircle2,
  Printer,
  XCircle,
  RefreshCw,
  Search,
} from 'lucide-react';
import { toast } from 'react-hot-toast';

interface Order {
  id: number;
  order_number: string;
  userId: number;
  customer_name: string;
  customer_email: string;
  total: string | number;
  status: string;
  placed_at: string;
}

function AdminOrdersContent() {
  const { language } = useLanguage();
  const searchParams = useSearchParams();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState(searchParams?.get('search') || '');
  const [debouncedSearch, setDebouncedSearch] = useState(search);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  // Audit Log State
  const [logModal, setLogModal] = useState<{
    isOpen: boolean;
    orderId: number | null;
    orderNumber: string;
  }>({
    isOpen: false,
    orderId: null,
    orderNumber: '',
  });

  const openLogs = (id: number, orderNumber: string) => {
    setLogModal({ isOpen: true, orderId: id, orderNumber: orderNumber });
  };

  // Debounce search input to prevent firing queries on every keystroke
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    fetchOrders();
  }, [page, statusFilter, debouncedSearch]); // eslint-disable-line react-hooks/exhaustive-deps

  const fetchOrders = async () => {
    try {
      setRefreshing(true);
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '20',
      });

      if (statusFilter !== 'all') params.append('status', statusFilter);
      if (debouncedSearch.trim()) params.append('search', debouncedSearch.trim());

      const response = await fetch(`/api/admin/orders?${params}`, { cache: 'no-store' });
      const data = await response.json();

      if (data.success) {
        setOrders(data.data);
        setTotalPages(data.pagination.totalPages);
        setTotal(data.pagination.total);
      }
    } catch (error) {
      console.error('Error fetching orders:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const updateOrderStatus = async (orderId: number, newStatus: string) => {
    const previousOrders = orders;
    // 1. Optimistic Update: Cập nhật ngay lập tức trên UI (0ms)
    setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status: newStatus } : o)));

    try {
      const response = await fetch(`/api/admin/orders/${orderId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });

      if (response.ok) {
        toast.success(
          language === 'en'
            ? 'Order status updated successfully!'
            : 'Cập nhật trạng thái đơn hàng thành công!'
        );
      } else {
        // Rollback nếu có lỗi từ server
        setOrders(previousOrders);
        toast.error(
          language === 'en' ? 'Error updating order status' : 'Lỗi khi cập nhật trạng thái'
        );
      }
    } catch (error) {
      // Rollback nếu mất kết nối
      setOrders(previousOrders);
      console.error('Error updating order:', error);
      toast.error(
        language === 'en' ? 'Error updating order status' : 'Lỗi khi cập nhật trạng thái'
      );
    }
  };

  const handleBulkAction = async (action: 'status', value?: any) => {
    try {
      const response = await fetch('/api/admin/orders/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: selectedIds, action, value }),
      });
      if (response.ok) {
        toast.success(
          language === 'en' ? 'Bulk action completed successfully!' : 'Cập nhật thành công'
        );
        setSelectedIds([]);
        fetchOrders();
      }
    } catch (error) {
      toast.error(
        language === 'en' ? 'Error performing bulk action' : 'Lỗi khi cập nhật hàng loạt'
      );
    }
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === orders.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(orders.map((o) => o.id));
    }
  };

  const toggleSelect = (id: number) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter((i) => i !== id));
    } else {
      setSelectedIds([...selectedIds, id]);
    }
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      pending: 'bg-amber-50 text-amber-700 border-amber-100',
      processing: 'bg-sky-50 text-sky-700 border-sky-100',
      shipped: 'bg-sky-50 text-sky-700 border-sky-100',
      delivered: 'bg-emerald-50 text-emerald-700 border-emerald-100',
      cancelled: 'bg-rose-50 text-rose-700 border-rose-100',
      pending_payment_confirmation: 'bg-amber-50 text-amber-700 border-amber-100',
      payment_received: 'bg-emerald-50 text-emerald-700 border-emerald-100',
    };
    return colors[status] || 'bg-zinc-100 text-zinc-600 border-zinc-200';
  };

  const formatStatus = (status: string) => {
    const statusMapEn: Record<string, string> = {
      pending: 'Pending',
      confirmed: 'Confirmed',
      processing: 'Processing',
      shipped: 'Shipped',
      delivered: 'Delivered',
      cancelled: 'Cancelled',
      refunded: 'Refunded',
      pending_payment_confirmation: 'Pending Payment Confirmation',
      payment_received: 'Payment Received',
    };
    const statusMapVi: Record<string, string> = {
      pending: 'Chờ xử lý',
      confirmed: 'Đã xác nhận',
      processing: 'Đang đóng gói',
      shipped: 'Đang giao hàng',
      delivered: 'Đã giao thành công',
      cancelled: 'Đã hủy',
      refunded: 'Đã hoàn tiền',
      pending_payment_confirmation: 'Chờ xác nhận thanh toán',
      payment_received: 'Đã nhận thanh toán',
    };
    return language === 'en' ? statusMapEn[status] || status : statusMapVi[status] || status;
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-black text-zinc-900 tracking-tight">
              {language === 'en' ? 'Orders' : 'Đơn hàng'}
            </h1>
            <p className="mt-1 text-sm font-medium text-zinc-500">
              {language === 'en' ? 'Manage customer orders' : 'Quản lý đơn hàng khách hàng'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={async () => {
                if (orders.length === 0) {
                  toast.error('Không có dữ liệu đơn hàng');
                  return;
                }
                try {
                  const res = await fetch('/api/admin/export', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ type: 'orders' }),
                  });
                  const data = await res.json();
                  if (res.ok && data.success) {
                    toast.success(
                      '🔄 Đang xử lý xuất file ngầm... Bạn sẽ nhận thông báo & email khi hoàn tất!',
                      { duration: 5000 }
                    );
                  } else {
                    toast.error(data.message || 'Không thể khởi tạo tác vụ xuất file');
                  }
                } catch {
                  toast.error('Lỗi kết nối khi tạo tác vụ xuất file');
                }
              }}
              className="flex items-center gap-2 px-4 py-2 bg-white border border-zinc-200 hover:bg-zinc-50 text-zinc-700 font-bold rounded-xl text-sm shadow-xs transition-all"
            >
              <Download size={16} />
              <span>{language === 'en' ? 'Export CSV (Background)' : 'Xuất Excel / CSV'}</span>
            </button>
            <button
              onClick={fetchOrders}
              disabled={refreshing}
              className="p-2 bg-white border border-zinc-200 rounded-xl text-zinc-600 hover:text-zinc-900 shadow-xs"
              title="Làm mới"
            >
              <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} />
            </button>
          </div>
        </div>

        {/* Bulk Action Bar */}
        {selectedIds.length > 0 && (
          <div className="sticky top-4 z-40 bg-zinc-900 text-white p-4 rounded-2xl shadow-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 animate-in fade-in slide-in-from-top-4 duration-300">
            <div className="flex flex-wrap items-center gap-4">
              <span className="bg-zinc-800 px-3 py-1 rounded-lg text-sm font-bold text-zinc-400">
                {language === 'en'
                  ? `${selectedIds.length} orders selected`
                  : `${selectedIds.length} đơn hàng đã chọn`}
              </span>
              <div className="h-4 w-px bg-zinc-700 hidden sm:block" />
              <button
                onClick={() => handleBulkAction('status', 'processing')}
                className="text-sm font-bold hover:text-zinc-400 transition-colors flex items-center gap-2"
              >
                {language === 'en' ? 'Processing' : 'Đóng gói'}
              </button>
              <button
                onClick={() => handleBulkAction('status', 'shipped')}
                className="text-sm font-bold hover:text-zinc-400 transition-colors flex items-center gap-2"
              >
                <Truck className="w-4 h-4" /> {language === 'en' ? 'Shipped' : 'Giao hàng'}
              </button>
              <button
                onClick={() => handleBulkAction('status', 'delivered')}
                className="text-sm font-bold hover:text-zinc-400 transition-colors flex items-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4" /> {language === 'en' ? 'Delivered' : 'Hoàn tất'}
              </button>
            </div>
            <button
              onClick={() => setSelectedIds([])}
              className="text-zinc-400 hover:text-white transition-colors self-end sm:self-auto"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        )}

        <div className="bg-white rounded-2xl shadow-sm border border-zinc-100 p-6 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
          <div className="flex-1 max-w-md relative">
            <input
              type="text"
              placeholder={
                language === 'en'
                  ? 'Search by order #, customer, email...'
                  : 'Tìm theo mã đơn, tên khách, email...'
              }
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="w-full pl-10 pr-10 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-black outline-none text-sm transition-all text-zinc-900"
            />
            <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            {search && (
              <button
                onClick={() => {
                  setSearch('');
                  setPage(1);
                }}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600"
                title="Xóa tìm kiếm"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
            <label className="text-sm font-bold text-zinc-700 uppercase tracking-wide whitespace-nowrap">
              {language === 'en' ? 'Filter by Status:' : 'Lọc theo trạng thái:'}
            </label>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-black outline-none transition-all min-w-[200px] text-sm"
            >
              <option value="all">{language === 'en' ? 'All Orders' : 'Tất cả đơn hàng'}</option>
              <option value="pending">{language === 'en' ? 'Pending' : 'Chờ xử lý'}</option>
              <option value="processing">
                {language === 'en' ? 'Processing' : 'Đang đóng gói'}
              </option>
              <option value="shipped">{language === 'en' ? 'Shipped' : 'Đang giao hàng'}</option>
              <option value="delivered">{language === 'en' ? 'Delivered' : 'Đã giao hàng'}</option>
              <option value="cancelled">{language === 'en' ? 'Cancelled' : 'Đã hủy'}</option>
              <option value="pending_payment_confirmation">
                {language === 'en' ? 'Pending Payment Confirmation' : 'Chờ xác nhận thanh toán'}
              </option>
              <option value="payment_received">
                {language === 'en' ? 'Payment Received' : 'Đã nhận thanh toán'}
              </option>
            </select>
          </div>
        </div>

        {/* Orders Table */}
        <div className="bg-white rounded-3xl shadow-sm border border-zinc-100 overflow-x-auto">
          {loading ? (
            <TableSkeleton columns={6} rows={5} />
          ) : (
            <>
              <table className="min-w-full divide-y divide-zinc-100">
                <thead className="bg-zinc-50/50">
                  <tr>
                    <th className="w-12 px-6 py-4">
                      <button
                        onClick={toggleSelectAll}
                        className="text-zinc-400 hover:text-zinc-900 transition-colors"
                      >
                        {selectedIds.length === orders.length && orders.length > 0 ? (
                          <CheckSquare className="w-5 h-5 text-zinc-600" />
                        ) : (
                          <Square className="w-5 h-5" />
                        )}
                      </button>
                    </th>
                    <th className="px-6 py-4 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                      {language === 'en' ? 'Order ID' : 'Mã đơn'}
                    </th>
                    <th className="px-6 py-4 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                      {language === 'en' ? 'Customer' : 'Khách hàng'}
                    </th>
                    <th className="px-6 py-4 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                      {language === 'en' ? 'Total' : 'Tổng tiền'}
                    </th>
                    <th className="px-6 py-4 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                      {language === 'en' ? 'Status' : 'Trạng thái'}
                    </th>
                    <th className="px-6 py-4 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                      {language === 'en' ? 'Date Placed' : 'Ngày đặt'}
                    </th>
                    <th className="px-6 py-4 text-right text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                      {language === 'en' ? 'Actions' : 'Hành động'}
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-zinc-100">
                  {orders.map((order) => (
                    <tr key={order.id} className="hover:bg-zinc-50/50 transition-colors">
                      <td className="px-6 py-4 w-12">
                        <button
                          onClick={() => toggleSelect(order.id)}
                          className="text-zinc-300 hover:text-zinc-900 transition-colors"
                        >
                          {selectedIds.includes(order.id) ? (
                            <CheckSquare className="w-5 h-5 text-zinc-600" />
                          ) : (
                            <Square className="w-5 h-5" />
                          )}
                        </button>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-zinc-900">
                          #{order.order_number}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm font-bold text-zinc-900">{order.customer_name}</div>
                        <div className="text-sm text-zinc-500 font-medium">
                          {order.customer_email}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-black text-zinc-900 tracking-tight">
                          {formatCurrency(Number(order.total))}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {['cancelled', 'refunded'].includes(order.status) ? (
                          <span
                            className={`inline-flex px-3 py-1 text-[10px] font-bold rounded-lg uppercase tracking-wider border ${getStatusColor(order.status)}`}
                          >
                            {formatStatus(order.status)}
                          </span>
                        ) : (
                          <div className="space-y-2 min-w-[280px]">
                            {/* Visual Timeline Stepper Matching User UI OrderTimeline Style */}
                            <div className="relative flex items-center justify-between px-1">
                              {/* Background Connecting Line */}
                              <div className="absolute left-2 right-2 top-1/2 -translate-y-1/2 h-0.5 bg-zinc-200 -z-0" />
                              {/* Progress Active Line */}
                              <div
                                className="absolute left-2 top-1/2 -translate-y-1/2 h-0.5 bg-zinc-900 transition-all duration-500 -z-0"
                                style={{
                                  width: ['delivered', 'completed'].includes(order.status)
                                    ? 'calc(100% - 16px)'
                                    : order.status === 'shipped'
                                      ? '66%'
                                      : order.status === 'processing'
                                        ? '33%'
                                        : '0%',
                                }}
                              />

                              {/* Step 1: Placed / Pending */}
                              <div className="relative z-10 flex flex-col items-center">
                                <div className="w-5 h-5 rounded-full bg-zinc-900 text-white flex items-center justify-center text-[10px] font-bold ring-2 ring-white">
                                  ✓
                                </div>
                                <span className="text-[10px] font-bold text-zinc-900 mt-1">
                                  Chờ XL
                                </span>
                              </div>

                              {/* Step 2: Confirmed / Processing */}
                              <div className="relative z-10 flex flex-col items-center">
                                <div
                                  className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ring-2 ring-white transition-colors ${
                                    ['processing', 'shipped', 'delivered', 'completed'].includes(
                                      order.status
                                    )
                                      ? 'bg-zinc-900 text-white'
                                      : 'bg-zinc-100 text-zinc-400 border border-zinc-300'
                                  }`}
                                >
                                  {['processing', 'shipped', 'delivered', 'completed'].includes(
                                    order.status
                                  )
                                    ? '✓'
                                    : '2'}
                                </div>
                                <span
                                  className={`text-[10px] font-bold mt-1 ${
                                    ['processing', 'shipped', 'delivered', 'completed'].includes(
                                      order.status
                                    )
                                      ? 'text-zinc-900'
                                      : 'text-zinc-400'
                                  }`}
                                >
                                  Đóng gói
                                </span>
                              </div>

                              {/* Step 3: Shipped */}
                              <div className="relative z-10 flex flex-col items-center">
                                <div
                                  className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ring-2 ring-white transition-colors ${
                                    ['shipped', 'delivered', 'completed'].includes(order.status)
                                      ? 'bg-zinc-900 text-white'
                                      : 'bg-zinc-100 text-zinc-400 border border-zinc-300'
                                  }`}
                                >
                                  {['shipped', 'delivered', 'completed'].includes(order.status)
                                    ? '✓'
                                    : '3'}
                                </div>
                                <span
                                  className={`text-[10px] font-bold mt-1 ${
                                    ['shipped', 'delivered', 'completed'].includes(order.status)
                                      ? 'text-zinc-900'
                                      : 'text-zinc-400'
                                  }`}
                                >
                                  Đang giao
                                </span>
                              </div>

                              {/* Step 4: Delivered / Completed */}
                              <div className="relative z-10 flex flex-col items-center">
                                <div
                                  className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ring-2 ring-white transition-colors ${
                                    ['delivered', 'completed'].includes(order.status)
                                      ? 'bg-emerald-600 text-white'
                                      : 'bg-zinc-100 text-zinc-400 border border-zinc-300'
                                  }`}
                                >
                                  {['delivered', 'completed'].includes(order.status) ? '✓' : '4'}
                                </div>
                                <span
                                  className={`text-[10px] font-bold mt-1 ${
                                    ['delivered', 'completed'].includes(order.status)
                                      ? 'text-emerald-600'
                                      : 'text-zinc-400'
                                  }`}
                                >
                                  Hoàn tất
                                </span>
                              </div>
                            </div>
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-zinc-900">
                          {formatDateTime(order.placed_at)}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right">
                        <div className="flex flex-col items-end gap-2">
                          {/* Row 1: History, Print, Cancel */}
                          <div className="flex items-center justify-end gap-2">
                            <HasPermission do="view:audit_logs">
                              <button
                                onClick={() => openLogs(order.id, order.order_number)}
                                className="p-2 bg-indigo-50 text-indigo-600 border border-indigo-100 rounded-lg hover:bg-indigo-100 hover:text-indigo-700 transition-colors"
                                title={language === 'en' ? 'History' : 'Lịch sử'}
                                type="button"
                              >
                                <History className="w-4 h-4" />
                              </button>
                            </HasPermission>

                            <button
                              onClick={() =>
                                window.open(`/admin/orders/${order.id}/print`, '_blank')
                              }
                              className="p-2 bg-purple-50 text-purple-600 border border-purple-100 rounded-lg hover:bg-purple-100 hover:text-purple-700 transition-colors"
                              title={language === 'en' ? 'Print Order' : 'In đơn hàng'}
                              type="button"
                            >
                              <Printer className="w-4 h-4" />
                            </button>

                            {order.status !== 'cancelled' && order.status !== 'delivered' && (
                              <HasPermission do="write:orders">
                                <button
                                  onClick={() => updateOrderStatus(order.id, 'cancelled')}
                                  className="p-2 bg-red-50 text-red-600 border border-red-100 rounded-lg hover:bg-red-100 hover:text-red-700 transition-colors"
                                  title={language === 'en' ? 'Cancel Order' : 'Hủy đơn'}
                                  type="button"
                                >
                                  <XCircle className="w-4 h-4" />
                                </button>
                              </HasPermission>
                            )}
                          </div>

                          {/* Row 2: View, Status Select */}
                          <div className="flex items-center justify-end gap-2">
                            <HasPermission do="view:orders">
                              <Link
                                href={`/admin/orders/${order.id}`}
                                className="p-2 bg-sky-50 text-sky-600 border border-sky-100 rounded-lg hover:bg-sky-100 hover:text-sky-700 transition-colors"
                                title={language === 'en' ? 'Details' : 'Chi tiết'}
                              >
                                <Eye className="w-4 h-4" />
                              </Link>
                            </HasPermission>
                            <HasPermission do="write:orders">
                              <div className="relative group/actions inline-block text-left">
                                <select
                                  value={order.status}
                                  onChange={(e) => updateOrderStatus(order.id, e.target.value)}
                                  className="appearance-none bg-zinc-50 border border-zinc-200 text-zinc-900 text-[10px] font-bold rounded-lg px-8 py-2 focus:ring-2 focus:ring-black outline-none transition-all cursor-pointer hover:bg-zinc-100 uppercase tracking-wider"
                                >
                                  <option value="pending">
                                    {language === 'en' ? 'Pending' : 'Chờ xử lý'}
                                  </option>
                                  <option value="pending_payment_confirmation">
                                    {language === 'en' ? 'Confirm Payment' : 'Xác nhận tiền'}
                                  </option>
                                  <option value="payment_received">
                                    {language === 'en' ? 'Payment Received' : 'Đã nhận tiền'}
                                  </option>
                                  <option value="processing">
                                    {language === 'en' ? 'Processing' : 'Đang đóng gói'}
                                  </option>
                                  <option value="shipped">
                                    {language === 'en' ? 'Shipped' : 'Đang giao hàng'}
                                  </option>
                                  <option value="delivered">
                                    {language === 'en' ? 'Delivered' : 'Hoàn tất'}
                                  </option>
                                  <option value="cancelled">
                                    {language === 'en' ? 'Cancelled' : 'Đã hủy'}
                                  </option>
                                </select>
                                <div className="absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none text-zinc-400 group-hover/actions:text-zinc-900 transition-colors">
                                  <History className="w-3.5 h-3.5" />
                                </div>
                              </div>
                            </HasPermission>
                          </div>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="px-6 py-4 bg-zinc-50/50 border-t border-zinc-100 flex items-center justify-between">
                  <button
                    onClick={() => setPage(page - 1)}
                    disabled={page === 1}
                    className="px-5 py-2.5 bg-zinc-50 text-zinc-700 border border-zinc-200 rounded-xl hover:bg-zinc-100 transition-all font-bold disabled:opacity-50 disabled:hover:bg-zinc-50 text-sm"
                  >
                    {language === 'en' ? 'Previous' : 'Trước'}
                  </button>
                  <span className="text-sm font-bold text-zinc-500 tracking-widest uppercase">
                    {language === 'en'
                      ? `Page ${page} of ${totalPages}`
                      : `Trang ${page} / ${totalPages}`}
                  </span>
                  <button
                    onClick={() => setPage(page + 1)}
                    disabled={page === totalPages}
                    className="px-5 py-2.5 bg-zinc-50 text-zinc-700 border border-zinc-200 rounded-xl hover:bg-zinc-100 transition-all font-bold disabled:opacity-50 disabled:hover:bg-zinc-50 text-sm"
                  >
                    {language === 'en' ? 'Next' : 'Tiếp'}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
        <AuditLogModal
          isOpen={logModal.isOpen}
          onClose={() => setLogModal({ ...logModal, isOpen: false })}
          entityType="orders"
          entityId={logModal.orderId || ''}
          title={
            language === 'en'
              ? `Order #${logModal.orderNumber}`
              : `Đơn hàng #${logModal.orderNumber}`
          }
        />
      </div>
    </AdminLayout>
  );
}

export default function AdminOrdersPage() {
  return (
    <Suspense
      fallback={
        <AdminLayout>
          <div className="p-8">
            <TableSkeleton columns={6} rows={8} />
          </div>
        </AdminLayout>
      }
    >
      <AdminOrdersContent />
    </Suspense>
  );
}
