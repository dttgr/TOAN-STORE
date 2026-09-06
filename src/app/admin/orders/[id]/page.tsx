'use client';

import { useEffect, useState, use } from 'react';
import Link from 'next/link';
import AdminLayout from '@/components/admin/AdminLayout';
import { formatDateTime, formatCurrency } from '@/lib/utils/date-utils';
import { toast } from 'react-hot-toast';
import {
  Printer,
  CheckCircle2,
  XCircle,
  Truck,
  Package,
  Check,
  Clock,
  ChevronLeft,
  Mail,
  Phone,
  MapPin,
  FileText,
  CreditCard,
  History,
  ExternalLink,
  Sparkles,
  Loader2,
} from 'lucide-react';
import AuditLogModal from '@/components/admin/AuditLogModal';
import PrintableInvoice, { InvoiceData } from '@/components/orders/PrintableInvoice';
import { OrderTimeline } from '@/components/orders/OrderTimeline';

interface OrderItem {
  id: number;
  product_id: number;
  product_name: string;
  sku: string;
  size: string;
  color?: string;
  quantity: number;
  unit_price: number;
  total_price: number;
}

interface ShipmentItem {
  id: number;
  shipment_id: number;
  order_item_id: number;
  quantity: number;
  product_name: string;
  sku: string;
}

interface Shipment {
  id: number;
  tracking_code: string;
  carrier: string;
  status: string;
  created_at: string;
  shipped_at: string | null;
  items: ShipmentItem[];
}

interface OrderDetail {
  id: number;
  order_number: string;
  status: string;
  total: string | number;
  subtotal: string | number;
  shipping_fee: string | number;
  discount: string | number;
  tax: string | number;
  voucher_discount: string | number;
  giftcard_discount: string | number;
  membership_discount: string | number;
  gift_wrap_cost: string | number;
  promotion_code?: string | null;
  placed_at: string;
  payment_confirmed_at?: string | null;
  shipped_at?: string | null;
  delivered_at?: string | null;
  cancelled_at?: string | null;
  updated_at?: string | null;
  customer_name: string;
  customer_email: string;
  delivery_name: string;
  delivery_phone: string;
  delivery_address: string;
  delivery_city: string;
  delivery_district: string;
  delivery_ward?: string;
  payment_method: string;
  payment_status: string;
  tracking_number: string;
  carrier: string;
  items: OrderItem[];
  shipments: Shipment[];
}

export default function OrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [settings, setSettings] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [fulfilling, setFulfilling] = useState(false);

  // Fulfillment form state
  const [selectedItems, setSelectedItems] = useState<Record<number, number>>({});
  const [trackingCode, setTrackingCode] = useState('');
  const [carrier, setCarrier] = useState('GHTK');
  const [updatingStatus, setUpdatingStatus] = useState<string | null>(null);

  // AI Risk Assessment States
  const [riskAssessment, setRiskAssessment] = useState<{
    riskLevel: 'Low' | 'Medium' | 'High';
    score: number;
    reasons: string[];
    advice: string;
  } | null>(null);
  const [loadingRisk, setLoadingRisk] = useState(false);

  // Audit Log State
  const [isLogModalOpen, setIsLogModalOpen] = useState(false);

  useEffect(() => {
    fetchOrderDetails();
    fetchSiteSettings();
  }, [id]);

  const fetchSiteSettings = async () => {
    try {
      const response = await fetch('/api/site-data');
      const data = await response.json();
      if (data.success) {
        setSettings(data.data.settings);
      }
    } catch (error) {
      console.error('Error fetching site settings:', error);
    }
  };

  const fetchOrderDetails = async () => {
    try {
      const response = await fetch(`/api/admin/orders/${id}`);
      const data = await response.json();
      if (data.success) {
        setOrder(data.data);
        // Initialize fulfillment selections
        const initialSelections: Record<number, number> = {};
        data.data.items.forEach((item: OrderItem) => {
          const shippedQty =
            data.data.shipments?.reduce((sum: number, s: Shipment) => {
              const si = s.items.find((i) => i.order_item_id === item.id);
              return sum + (si?.quantity || 0);
            }, 0) || 0;
          const remaining = item.quantity - shippedQty;
          if (remaining > 0) {
            initialSelections[item.id] = remaining;
          }
        });
        setSelectedItems(initialSelections);

        // Gọi AI đánh giá rủi ro ngay sau khi tải đơn hàng thành công
        fetchRiskAssessment(data.data.id);
      }
    } catch (error) {
      console.error('Error fetching order details:', error);
      toast.error('Không thể tải thông tin đơn hàng');
    } finally {
      setLoading(false);
    }
  };

  const fetchRiskAssessment = async (orderId: number) => {
    try {
      setLoadingRisk(true);
      const response = await fetch('/api/admin/ai/assess-order-risk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId }),
      });
      const data = await response.json();
      if (data.success) {
        setRiskAssessment(data.data);
      }
    } catch (error) {
      console.error('Error fetching risk assessment:', error);
    } finally {
      setLoadingRisk(false);
    }
  };

  const handleFulfill = async () => {
    const itemsToShip = Object.entries(selectedItems)
      .filter(([_, qty]) => qty > 0)
      .map(([id, qty]) => ({ orderItemId: parseInt(id), quantity: qty }));

    if (itemsToShip.length === 0) {
      toast.error('Vui lòng chọn ít nhất một sản phẩm để giao');
      return;
    }

    setFulfilling(true);
    try {
      const response = await fetch('/api/admin/shipments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: order?.id,
          trackingCode,
          carrier,
          items: itemsToShip,
        }),
      });

      const data = await response.json();
      if (data.success) {
        toast.success('Tạo vận đơn thành công');
        fetchOrderDetails();
        setTrackingCode('');
      } else {
        toast.error(data.message || 'Tạo vận đơn thất bại');
      }
    } catch (error) {
      console.error('Fulfillment error:', error);
      toast.error('Lỗi máy chủ khi tạo vận đơn');
    } finally {
      setFulfilling(false);
    }
  };

  const getStatusNameVi = (status: string) => {
    const statusMapVi: Record<string, string> = {
      pending: 'Chờ xử lý',
      pending_payment_confirmation: 'Chờ xác nhận thanh toán',
      payment_received: 'Đã nhận thanh toán',
      confirmed: 'Đã xác nhận',
      processing: 'Đang đóng gói',
      shipped: 'Đang giao hàng',
      delivered: 'Đã giao thành công',
      cancelled: 'Đã hủy',
      refunded: 'Đã hoàn tiền',
    };
    return statusMapVi[status] || status;
  };

  const updateStatus = async (newStatus: string) => {
    const statusLabel = getStatusNameVi(newStatus).toUpperCase();
    if (!confirm(`Bạn có chắc chắn muốn chuyển trạng thái đơn hàng sang ${statusLabel}?`)) return;

    setUpdatingStatus(newStatus);
    try {
      const response = await fetch(`/api/admin/orders/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });

      const data = await response.json();
      if (data.success) {
        toast.success('Cập nhật trạng thái thành công');
        fetchOrderDetails();
      } else {
        toast.error(data.message || 'Cập nhật trạng thái thất bại');
      }
    } catch (error) {
      console.error('Update status error:', error);
      toast.error('Lỗi hệ thống khi cập nhật trạng thái');
    } finally {
      setUpdatingStatus(null);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center h-screen">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900"></div>
        </div>
      </AdminLayout>
    );
  }

  if (!order) {
    return (
      <AdminLayout>
        <div className="p-8 text-center">
          <h2 className="text-2xl font-bold">Order Not Found</h2>
          <Link href="/admin/orders" className="text-zinc-600 hover:underline mt-4 inline-block">
            Back to Orders
          </Link>
        </div>
      </AdminLayout>
    );
  }

  const hasUnfulfilledItems = order.items.some((item) => {
    const shippedQty =
      order.shipments?.reduce((sum, s) => {
        const si = s.items.find((i) => i.order_item_id === item.id);
        return sum + (si?.quantity || 0);
      }, 0) || 0;
    return item.quantity - shippedQty > 0;
  });

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      pending: 'bg-amber-50 text-amber-700 border border-amber-100',
      pending_payment_confirmation: 'bg-amber-50 text-amber-700 border border-amber-100',
      payment_received: 'bg-emerald-50 text-emerald-700 border border-emerald-100',
      processing: 'bg-sky-50 text-sky-700 border border-sky-100',
      shipped: 'bg-sky-50 text-sky-700 border border-sky-100',
      delivered: 'bg-emerald-50 text-emerald-700 border border-emerald-100',
      cancelled: 'bg-rose-50 text-rose-700 border border-rose-100',
    };
    return colors[status] || 'bg-zinc-100 text-zinc-600 border border-zinc-200';
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending':
        return <Clock className="w-4 h-4" />;
      case 'processing':
        return <Package className="w-4 h-4" />;
      case 'shipped':
        return <Truck className="w-4 h-4" />;
      case 'delivered':
        return <CheckCircle2 className="w-4 h-4" />;
      case 'cancelled':
        return <XCircle className="w-4 h-4" />;
      default:
        return <History className="w-4 h-4" />;
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6 pb-24 print:hidden">
        {/* Header Card */}
        <div className="bg-white rounded-3xl p-6 shadow-sm border border-zinc-100 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div className="flex items-center gap-4">
            <Link
              href="/admin/orders"
              className="p-2.5 bg-zinc-50 hover:bg-zinc-100 border border-zinc-200 rounded-2xl transition-colors text-zinc-700 shrink-0"
            >
              <ChevronLeft className="w-5 h-5" />
            </Link>
            <div>
              <div className="flex items-center gap-3 flex-wrap">
                <h1 className="text-xl sm:text-2xl font-black text-zinc-900 tracking-tight">
                  Đơn hàng #{order.order_number}
                </h1>
                <span
                  className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider border ${getStatusColor(order.status)}`}
                >
                  {getStatusIcon(order.status)}
                  {getStatusNameVi(order.status)}
                </span>
              </div>
              <p className="text-xs font-medium text-zinc-400 mt-1">
                Ngày đặt: {formatDateTime(order.placed_at)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap w-full md:w-auto justify-start md:justify-end pt-2 md:pt-0 border-t md:border-t-0 border-zinc-100">
            {/* Contextual Actions */}
            {order.status === 'pending' && (
              <button
                onClick={() => updateStatus('confirmed')}
                disabled={!!updatingStatus}
                className="flex items-center gap-2 px-5 py-2.5 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 transition-all font-bold shadow-lg shadow-emerald-100 disabled:opacity-50"
              >
                <Check className="w-4 h-4" />
                Xác nhận đơn
              </button>
            )}

            {order.status === 'pending_payment_confirmation' && (
              <button
                onClick={() => updateStatus('payment_received')}
                disabled={!!updatingStatus}
                className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-all font-bold shadow-lg shadow-indigo-100 disabled:opacity-50"
              >
                <Check className="w-4 h-4" />
                Xác nhận thanh toán
              </button>
            )}

            {(order.status === 'confirmed' || order.status === 'payment_received') && (
              <button
                onClick={() => updateStatus('processing')}
                disabled={!!updatingStatus}
                className="flex items-center gap-2 px-5 py-2.5 bg-sky-600 text-white rounded-xl hover:bg-sky-700 transition-all font-bold shadow-lg shadow-sky-100 disabled:opacity-50"
              >
                <Package className="w-4 h-4" />
                Bắt đầu đóng gói
              </button>
            )}

            {order.status === 'shipped' && (
              <button
                onClick={() => updateStatus('delivered')}
                disabled={!!updatingStatus}
                className="flex items-center gap-2 px-5 py-2.5 bg-teal-600 text-white rounded-xl hover:bg-teal-700 transition-all font-bold shadow-lg shadow-teal-100 disabled:opacity-50"
              >
                <CheckCircle2 className="w-4 h-4" />
                Xác nhận đã giao
              </button>
            )}

            {/* General Actions */}
            <button
              onClick={handlePrint}
              className="flex items-center gap-2 px-5 py-2.5 bg-white border border-zinc-200 text-zinc-900 rounded-xl hover:bg-zinc-50 transition-all font-bold shadow-sm"
            >
              <Printer className="w-4 h-4" />
              In hóa đơn
            </button>

            <button
              onClick={() => setIsLogModalOpen(true)}
              className="flex items-center gap-2 px-5 py-2.5 bg-white border border-zinc-200 text-zinc-900 rounded-xl hover:bg-zinc-50 transition-all font-bold shadow-sm"
            >
              <History className="w-4 h-4" />
              Lịch sử
            </button>

            {order.status !== 'cancelled' && order.status !== 'delivered' && (
              <button
                onClick={() => updateStatus('cancelled')}
                disabled={!!updatingStatus}
                className="flex items-center gap-2 px-5 py-2.5 bg-rose-50 text-rose-600 border border-rose-100 rounded-xl hover:bg-rose-100 hover:text-rose-700 transition-all font-bold shadow-xs disabled:opacity-50"
              >
                <XCircle className="w-4 h-4" />
                Hủy đơn
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Info */}
          <div className="lg:col-span-2 space-y-6">
            {/* Order Tracking Stepper Card (Synchronized with User UI Order Tracking) */}
            <div className="bg-white rounded-3xl p-6 shadow-sm border border-zinc-100 space-y-2">
              <h2 className="text-xl font-black text-zinc-900 px-2">Theo dõi đơn hàng</h2>
              <OrderTimeline
                status={order.status}
                dates={{
                  placed_at: order.placed_at,
                  confirmed_at: order.payment_confirmed_at || undefined,
                  shipped_at: order.shipped_at || undefined,
                  delivered_at: order.delivered_at || undefined,
                  cancelled_at: order.cancelled_at || undefined,
                }}
              />
            </div>

            {/* Items Card */}
            <div className="bg-white rounded-3xl shadow-sm border border-zinc-100 overflow-hidden">
              <div className="px-8 py-6 border-b border-zinc-100 flex justify-between items-center">
                <h2 className="text-xl font-black text-zinc-900">Order Items</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-zinc-100 min-w-[600px]">
                  <thead className="bg-zinc-50/50">
                    <tr>
                      <th className="px-6 py-4 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                        Product
                      </th>
                      <th className="px-6 py-4 text-center text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                        Size / Màu
                      </th>
                      <th className="px-6 py-4 text-center text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                        Qty
                      </th>
                      <th className="px-6 py-4 text-right text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                        Price
                      </th>
                      <th className="px-6 py-4 text-center text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                        Status
                      </th>
                      <th className="px-6 py-4 text-right text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                        Total
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100">
                    {order.items.map((item) => {
                      const shippedQty =
                        order.shipments?.reduce((sum, s) => {
                          const si = s.items.find((i) => i.order_item_id === item.id);
                          return sum + (si?.quantity || 0);
                        }, 0) || 0;
                      const remaining = item.quantity - shippedQty;

                      return (
                        <tr key={item.id} className="hover:bg-zinc-50/50 transition-colors">
                          <td className="px-6 py-4">
                            <div>
                              <div className="text-sm font-bold text-zinc-900 leading-snug">
                                {item.product_name}
                              </div>
                              <div className="text-xs text-zinc-500 font-mono mt-0.5">
                                SKU: {item.sku || 'N/A'}
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4 text-center text-xs font-semibold text-zinc-600">
                            {item.size || 'N/A'} {item.color ? `/ ${item.color}` : ''}
                          </td>
                          <td className="px-6 py-4 text-center text-sm font-bold text-zinc-900">
                            {item.quantity}
                          </td>
                          <td className="px-6 py-4 text-right text-sm font-semibold text-zinc-600">
                            {formatCurrency(item.unit_price)}
                          </td>
                          <td className="px-6 py-4 text-center">
                            {shippedQty >= item.quantity ? (
                              <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-600 border border-emerald-100">
                                Fulfilled
                              </span>
                            ) : shippedQty > 0 ? (
                              <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-50 text-amber-600 border border-amber-100">
                                Partial ({shippedQty}/{item.quantity})
                              </span>
                            ) : (
                              <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-zinc-100 text-zinc-600 border border-zinc-200">
                                Unfulfilled
                              </span>
                            )}
                            {remaining > 0 && shippedQty > 0 && (
                              <div className="text-[10px] font-bold uppercase tracking-widest text-zinc-600 mt-1">
                                {remaining} remaining
                              </div>
                            )}
                          </td>
                          <td className="px-6 py-4 text-right text-sm font-black text-zinc-900 tracking-tight">
                            {formatCurrency(item.total_price)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Fulfilment Card */}
            {order.status !== 'cancelled' &&
              order.status !== 'delivered' &&
              hasUnfulfilledItems && (
                <div className="bg-white rounded-3xl shadow-sm border border-zinc-100 overflow-hidden">
                  <div className="px-8 py-6 border-b border-zinc-100">
                    <h2 className="text-xl font-black text-zinc-900">Create Shipment</h2>
                    <p className="mt-1 text-sm font-medium text-zinc-500">
                      Select items to fulfill
                    </p>
                  </div>
                  <div className="p-8 space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-2 px-1">
                          Carrier
                        </label>
                        <select
                          value={carrier}
                          onChange={(e) => setCarrier(e.target.value)}
                          className="w-full px-5 py-3 text-sm border border-zinc-200 bg-zinc-50 rounded-2xl focus:bg-white focus:ring-2 focus:ring-black outline-none transition-all font-medium"
                        >
                          <option value="GHTK">Giao Hàng Tiết Kiệm</option>
                          <option value="GHN">Giao Hàng Nhanh</option>
                          <option value="VietnamPost">Vietnam Post</option>
                          <option value="Manual">Manual / Internal</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-2 px-1">
                          Tracking Code
                        </label>
                        <input
                          type="text"
                          value={trackingCode}
                          onChange={(e) => setTrackingCode(e.target.value)}
                          placeholder="TRK123456789"
                          className="w-full px-5 py-3 text-sm border border-zinc-200 bg-zinc-50 rounded-2xl focus:bg-white focus:ring-2 focus:ring-black outline-none transition-all font-medium"
                        />
                      </div>
                    </div>

                    <div className="border border-zinc-100 rounded-2xl overflow-hidden">
                      <table className="min-w-full divide-y divide-zinc-100">
                        <thead className="bg-zinc-50/50 text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                          <tr>
                            <th className="px-6 py-4 text-left">Item</th>
                            <th className="px-6 py-4 text-center w-32">Ship Qty</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-100">
                          {order.items.map((item) => {
                            const shippedQty =
                              order.shipments?.reduce((sum, s) => {
                                const si = s.items.find((i) => i.order_item_id === item.id);
                                return sum + (si?.quantity || 0);
                              }, 0) || 0;
                            const remaining = item.quantity - shippedQty;

                            if (remaining <= 0) return null;

                            return (
                              <tr key={`ship-${item.id}`}>
                                <td className="px-6 py-4 text-sm font-bold text-zinc-900">
                                  {item.product_name}{' '}
                                  <span className="text-zinc-500 font-medium">({item.size})</span>
                                </td>
                                <td className="px-6 py-4">
                                  <input
                                    type="number"
                                    min="0"
                                    max={remaining}
                                    value={selectedItems[item.id] || 0}
                                    onChange={(e) =>
                                      setSelectedItems({
                                        ...selectedItems,
                                        [item.id]: parseInt(e.target.value) || 0,
                                      })
                                    }
                                    className="w-full text-center px-4 py-2 text-sm border border-zinc-200 bg-zinc-50 rounded-xl focus:bg-white focus:ring-2 focus:ring-black outline-none transition-all font-bold"
                                  />
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>

                    <button
                      onClick={handleFulfill}
                      disabled={fulfilling}
                      className="w-full bg-black text-white py-4 rounded-2xl font-bold hover:bg-zinc-800 shadow-md shadow-zinc-200 transition-all disabled:opacity-50 disabled:shadow-none"
                    >
                      {fulfilling ? 'Creating Shipment...' : 'Create Shipment & Notify Customer'}
                    </button>
                  </div>
                </div>
              )}

            {/* Shipments History */}
            {order.shipments && order.shipments.length > 0 && (
              <div className="space-y-4">
                <h3 className="text-xl font-black text-zinc-900 px-2">Shipment History</h3>
                {order.shipments.map((shipment) => (
                  <div
                    key={shipment.id}
                    className="bg-white rounded-3xl shadow-sm border border-zinc-100 overflow-hidden"
                  >
                    <div className="px-8 py-5 bg-zinc-50/50 flex justify-between items-center border-b border-zinc-100">
                      <div className="flex items-center space-x-4">
                        <div className="font-bold text-zinc-900">{shipment.tracking_code}</div>
                        <span className="text-[10px] px-2 py-1 bg-zinc-100 text-zinc-600 rounded-full uppercase tracking-widest font-bold">
                          {shipment.carrier}
                        </span>
                      </div>
                      <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-600">
                        {shipment.status}
                      </span>
                    </div>
                    <div className="p-8 bg-white">
                      <ul className="text-sm text-zinc-600 space-y-2">
                        {shipment.items.map((item, idx) => (
                          <li key={idx} className="flex justify-between">
                            <span className="font-medium">
                              {item.product_name}{' '}
                              <span className="text-zinc-400">({item.sku})</span>
                            </span>
                            <span className="font-black text-zinc-900">x{item.quantity}</span>
                          </li>
                        ))}
                      </ul>
                      <div className="mt-6 pt-6 border-t border-zinc-100 text-xs font-bold text-zinc-400 uppercase tracking-widest">
                        Created on {formatDateTime(shipment.created_at)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Customer Details */}
            <div className="bg-white rounded-2xl shadow-sm border border-zinc-100 p-6 space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="font-black text-zinc-900 uppercase tracking-widest text-xs">
                  Thông tin khách hàng
                </h2>
                <div className="p-2 bg-zinc-100 text-zinc-600 rounded-lg">
                  <Mail className="w-4 h-4" />
                </div>
              </div>
              <div className="flex items-center space-x-4">
                <div className="h-12 w-12 rounded-2xl bg-zinc-900 text-white flex items-center justify-center text-lg font-black shadow-lg shadow-zinc-200">
                  {order.customer_name?.charAt(0)}
                </div>
                <div>
                  <div className="text-base font-bold text-zinc-900">{order.customer_name}</div>
                  <div className="text-sm text-zinc-500 font-medium">{order.customer_email}</div>
                </div>
              </div>
              <div className="pt-4 border-t border-zinc-50 space-y-3">
                <div className="flex items-center gap-3 text-sm text-zinc-600">
                  <Phone className="w-4 h-4 text-zinc-400" />
                  <span className="font-medium">{order.delivery_phone}</span>
                </div>
                <div className="flex items-start gap-3 text-sm text-zinc-600">
                  <MapPin className="w-4 h-4 text-zinc-400 mt-1" />
                  <span className="font-medium">
                    {order.delivery_address}
                    {order.delivery_ward ? `, ${order.delivery_ward}` : ''},{' '}
                    {order.delivery_district}, {order.delivery_city}
                  </span>
                </div>
              </div>
            </div>

            {/* AI Order Risk Assessment Widget */}
            <div className="bg-white rounded-2xl shadow-sm border border-zinc-100 p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-black text-zinc-900 uppercase tracking-widest text-xs flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-zinc-900 animate-pulse" />
                  Đánh giá rủi ro bằng AI
                </h2>
                <span className="px-2 py-0.5 bg-zinc-100 text-zinc-700 text-[9px] font-bold uppercase rounded">
                  Gemini
                </span>
              </div>

              {loadingRisk ? (
                <div className="py-6 flex flex-col items-center justify-center gap-2">
                  <Loader2 className="w-6 h-6 animate-spin text-black" />
                  <span className="text-xs text-zinc-500 font-medium">
                    AI đang phân tích đơn hàng...
                  </span>
                </div>
              ) : riskAssessment ? (
                <div className="space-y-4">
                  {/* Risk Level Badge */}
                  <div className="flex items-center justify-between p-3 rounded-xl border border-zinc-100 bg-zinc-50">
                    <span className="text-xs font-bold text-zinc-500">Mức độ rủi ro:</span>
                    <span
                      className={`text-xs font-black uppercase tracking-wider px-3 py-1 rounded-lg ${
                        riskAssessment.riskLevel === 'High'
                          ? 'bg-zinc-900 text-white'
                          : riskAssessment.riskLevel === 'Medium'
                            ? 'bg-zinc-800 text-white'
                            : 'bg-zinc-100 text-zinc-800'
                      }`}
                    >
                      {riskAssessment.riskLevel === 'High'
                        ? 'Cao (High)'
                        : riskAssessment.riskLevel === 'Medium'
                          ? 'Trung bình'
                          : 'Thấp (Low)'}
                    </span>
                  </div>

                  {/* Risk Score Progress Bar */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs font-semibold text-zinc-500">
                      <span>Điểm rủi ro:</span>
                      <span>{riskAssessment.score} / 100</span>
                    </div>
                    <div className="w-full h-2 bg-zinc-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          riskAssessment.score > 60
                            ? 'bg-black'
                            : riskAssessment.score > 30
                              ? 'bg-zinc-600'
                              : 'bg-zinc-300'
                        }`}
                        style={{ width: `${riskAssessment.score}%` }}
                      />
                    </div>
                  </div>

                  {/* Risk Reasons */}
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">
                      Lý do phát hiện:
                    </span>
                    <ul className="list-disc list-inside text-xs text-zinc-600 space-y-1 pl-1">
                      {riskAssessment.reasons.map((reason, index) => (
                        <li key={index} className="leading-relaxed">
                          {reason}
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* AI Advice */}
                  <div className="p-3 bg-zinc-900 text-white rounded-xl text-xs space-y-1 border border-black shadow-sm">
                    <span className="font-black text-zinc-400 uppercase text-[9px] tracking-wider block">
                      Khuyến nghị xử lý:
                    </span>
                    <p className="leading-relaxed italic font-medium">"{riskAssessment.advice}"</p>
                  </div>
                </div>
              ) : (
                <div className="py-4 text-center text-xs text-zinc-400 italic">
                  Không thể lấy dữ liệu phân tích.
                </div>
              )}
            </div>

            {/* Payment Summary */}
            <div className="bg-zinc-900 rounded-3xl shadow-2xl p-8 text-white relative overflow-hidden">
              <div className="relative z-10 space-y-6">
                <div className="flex items-center justify-between">
                  <h2 className="font-black uppercase tracking-widest text-xs text-zinc-400">
                    Tóm tắt thanh toán
                  </h2>
                  <CreditCard className="w-5 h-5 text-zinc-400" />
                </div>

                <div className="space-y-3 text-sm font-medium">
                  <div className="flex justify-between text-zinc-400">
                    <span>Tổng tiền hàng</span>
                    <span>{formatCurrency(order.subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-zinc-400">
                    <span>Phí vận chuyển</span>
                    <span>{formatCurrency(order.shipping_fee)}</span>
                  </div>
                  <div className="flex justify-between text-zinc-400">
                    <span>Thuế (VAT)</span>
                    <span>{formatCurrency(order.tax)}</span>
                  </div>

                  {Number(order.discount) > 0 && (
                    <div className="flex justify-between text-zinc-400">
                      <span>Tổng giảm giá</span>
                      <span>-{formatCurrency(order.discount)}</span>
                    </div>
                  )}

                  {Number(order.gift_wrap_cost) > 0 && (
                    <div className="flex justify-between text-zinc-400">
                      <span>Phí gói quà</span>
                      <span>{formatCurrency(order.gift_wrap_cost)}</span>
                    </div>
                  )}

                  <div className="h-px bg-zinc-800 my-4" />

                  <div className="flex justify-between text-xl font-black">
                    <span>TỔNG CỘNG</span>
                    <span className="text-zinc-400">{formatCurrency(order.total)}</span>
                  </div>
                </div>

                <div className="mt-6 p-4 bg-zinc-800/50 rounded-2xl border border-zinc-700/50">
                  <p className="text-[10px] font-bold text-zinc-500 uppercase mb-1">
                    Phương thức thanh toán
                  </p>
                  <p className="text-sm font-bold">
                    {order.payment_method === 'cod'
                      ? 'Thanh toán khi nhận hàng (COD)'
                      : order.payment_method === 'bank_transfer' || order.payment_method === 'bank'
                        ? 'Chuyển khoản qua ngân hàng (Mã QR)'
                        : order.payment_method === 'momo'
                          ? 'Ví điện tử MoMo'
                          : order.payment_method === 'vnpay'
                            ? 'VNPAY / Thẻ ATM / QR Code'
                            : order.payment_method}
                  </p>
                  {(() => {
                    const isPaid = order.payment_status === 'paid' || order.status === 'delivered';
                    const isCancelled = order.status === 'cancelled';
                    return (
                      <div className="mt-2 flex items-center gap-2">
                        <span
                          className={`w-2 h-2 rounded-full ${
                            isCancelled
                              ? isPaid
                                ? 'bg-emerald-500'
                                : 'bg-zinc-500'
                              : isPaid
                                ? 'bg-emerald-500'
                                : 'bg-amber-500'
                          }`}
                        />
                        <span
                          className={`text-xs font-bold uppercase tracking-wider ${
                            isCancelled
                              ? isPaid
                                ? 'text-emerald-500'
                                : 'text-zinc-500'
                              : isPaid
                                ? 'text-emerald-500'
                                : 'text-amber-500'
                          }`}
                        >
                          {isCancelled
                            ? isPaid
                              ? 'Đã thanh toán'
                              : 'Hủy thanh toán'
                            : isPaid
                              ? 'Đã thanh toán'
                              : 'Chờ thanh toán'}
                        </span>
                      </div>
                    );
                  })()}
                </div>
              </div>
              <div className="absolute top-0 right-0 w-32 h-32 bg-zinc-1000/10 rounded-full blur-3xl -mr-16 -mt-16" />
            </div>
          </div>
        </div>
      </div>

      {/* Audit Log Modal */}
      <AuditLogModal
        isOpen={isLogModalOpen}
        onClose={() => setIsLogModalOpen(false)}
        entityType="orders"
        entityId={order.id.toString()}
        title={`Đơn hàng #${order.order_number}`}
      />

      {/* Invoice Print Layout */}
      {(() => {
        const invoiceData: InvoiceData = {
          order_number: order.order_number,
          placed_at: order.placed_at,
          customer_name: order.delivery_name || order.customer_name,
          customer_email: order.customer_email || null,
          delivery_phone: order.delivery_phone,
          delivery_address: order.delivery_address,
          delivery_city: order.delivery_city,
          delivery_district: order.delivery_district,
          delivery_ward: order.delivery_ward || null,
          subtotal:
            typeof order.subtotal === 'string' ? parseFloat(order.subtotal) : order.subtotal,
          shipping_fee:
            typeof order.shipping_fee === 'string'
              ? parseFloat(order.shipping_fee)
              : order.shipping_fee,
          gift_wrap_cost:
            typeof order.gift_wrap_cost === 'string'
              ? parseFloat(order.gift_wrap_cost)
              : order.gift_wrap_cost,
          tax: typeof order.tax === 'string' ? parseFloat(order.tax) : order.tax,
          voucher_discount:
            typeof order.voucher_discount === 'string'
              ? parseFloat(order.voucher_discount)
              : order.voucher_discount,
          voucher_code: order.promotion_code || null,
          giftcard_discount:
            typeof order.giftcard_discount === 'string'
              ? parseFloat(order.giftcard_discount)
              : order.giftcard_discount,
          membership_discount:
            typeof order.membership_discount === 'string'
              ? parseFloat(order.membership_discount)
              : order.membership_discount,
          total: typeof order.total === 'string' ? parseFloat(order.total) : order.total,
          items: order.items.map((item) => ({
            id: item.id,
            product_name: item.product_name,
            sku: item.sku,
            size: item.size,
            color: item.color || null,
            quantity: item.quantity,
            unit_price:
              typeof item.unit_price === 'string' ? parseFloat(item.unit_price) : item.unit_price,
            total_price:
              typeof item.total_price === 'string'
                ? parseFloat(item.total_price)
                : item.total_price,
          })),
        };
        return (
          <div className="hidden print:block print-layout-root">
            <PrintableInvoice order={invoiceData} copyLabel="LIÊN 1: LƯU KHO" settings={settings} />
            <div className="page-break" />
            <PrintableInvoice
              order={invoiceData}
              copyLabel="LIÊN 2: KHÁCH HÀNG"
              settings={settings}
            />
          </div>
        );
      })()}

      <style jsx global>{`
        @media print {
          header,
          footer,
          nav,
          aside,
          .no-print,
          .print\:hidden {
            display: none !important;
          }

          @page {
            size: A4;
            margin: 0mm;
          }

          body {
            background-color: #fff !important;
            margin: 0 !important;
            padding: 0 !important;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }

          .print-layout-root {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            z-index: 9999;
          }

          .page-break {
            display: block;
            page-break-after: always;
            break-after: page;
            height: 0;
            overflow: hidden;
            border: none;
          }
        }
      `}</style>
    </AdminLayout>
  );
}
