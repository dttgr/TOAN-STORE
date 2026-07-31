'use client';

import { useEffect, useState } from 'react';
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

export default function AdminOrdersPage() {
  const { language } = useLanguage();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [statusFilter, setStatusFilter] = useState('all');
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

  useEffect(() => {
    fetchOrders();
  }, [page, statusFilter]); // eslint-disable-line react-hooks/exhaustive-deps

  const fetchOrders = async () => {
    try {
      setRefreshing(true);
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '20',
      });

      if (statusFilter !== 'all') params.append('status', statusFilter);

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
        fetchOrders();
      } else {
        toast.error(
          language === 'en' ? 'Error updating order status' : 'Lỗi khi cập nhật trạng thái'
        );
      }
    } catch (error) {
      console.error('Error updating order:', error);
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
      processing: 'Processing',
      shipped: 'Shipped',
      delivered: 'Delivered',
      cancelled: 'Cancelled',
      pending_payment_confirmation: 'Pending Payment Confirmation',
      payment_received: 'Payment Received',
    };
    const statusMapVi: Record<string, string> = {
      pending: 'Chờ xử lý',
      processing: 'Đang đóng gói',
      shipped: 'Đang giao',
      delivered: 'Đã giao',
      cancelled: 'Đã hủy',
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
          <div className="flex items-center gap-3">
            <button
              onClick={() => (window.location.href = '/api/admin/orders/export')}
              className="flex items-center gap-2 px-5 py-3 bg-white border border-zinc-200 text-zinc-900 rounded-xl hover:bg-zinc-50 transition-all font-bold shadow-sm"
              title={
                language === 'en' ? 'Export orders list to CSV' : 'Xuất danh sách đơn hàng ra CSV'
              }
            >
              <Download className="w-5 h-5" />
              <span>{language === 'en' ? 'Export CSV' : 'Xuất CSV'}</span>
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
                {language === 'en' ? 'Processing' : 'Đóng gói (Processing)'}
              </button>
              <button
                onClick={() => handleBulkAction('status', 'shipped')}
                className="text-sm font-bold hover:text-zinc-400 transition-colors flex items-center gap-2"
              >
                <Truck className="w-4 h-4" />{' '}
                {language === 'en' ? 'Shipped' : 'Giao hàng (Shipped)'}
              </button>
              <button
                onClick={() => handleBulkAction('status', 'delivered')}
                className="text-sm font-bold hover:text-zinc-400 transition-colors flex items-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4" />{' '}
                {language === 'en' ? 'Delivered' : 'Hoàn tất (Delivered)'}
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

        <div className="bg-white rounded-2xl shadow-sm border border-zinc-100 p-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-6">
            <label className="text-sm font-bold text-zinc-700 uppercase tracking-wide">
              {language === 'en' ? 'Filter by Status:' : 'Lọc theo trạng thái:'}
            </label>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="px-6 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-black outline-none transition-all min-w-[250px]"
            >
              <option value="all">{language === 'en' ? 'All Orders' : 'Tất cả đơn hàng'}</option>
              <option value="pending">
                {language === 'en' ? 'Pending' : 'Chờ xử lý (Pending)'}
              </option>
              <option value="processing">
                {language === 'en' ? 'Processing' : 'Đang đóng gói (Processing)'}
              </option>
              <option value="shipped">
                {language === 'en' ? 'Shipped' : 'Đang giao hàng (Shipped)'}
              </option>
              <option value="delivered">
                {language === 'en' ? 'Delivered' : 'Đã giao hàng (Delivered)'}
              </option>
              <option value="cancelled">
                {language === 'en' ? 'Cancelled' : 'Đã hủy (Cancelled)'}
              </option>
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
                        <span
                          className={`inline-flex px-3 py-1 text-[10px] font-bold rounded-lg uppercase tracking-wider border ${getStatusColor(order.status)}`}
                        >
                          {formatStatus(order.status)}
                        </span>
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
                              <a
                                href={`/admin/orders/${order.id}`}
                                className="p-2 bg-sky-50 text-sky-600 border border-sky-100 rounded-lg hover:bg-sky-100 hover:text-sky-700 transition-colors"
                                title={language === 'en' ? 'Details' : 'Chi tiết'}
                              >
                                <Eye className="w-4 h-4" />
                              </a>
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
