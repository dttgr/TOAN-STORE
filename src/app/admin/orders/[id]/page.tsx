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
} from 'lucide-react';
import AuditLogModal from '@/components/admin/AuditLogModal';

interface OrderItem {
  id: number;
  product_id: number;
  product_name: string;
  sku: string;
  size: string;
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
  placed_at: string;
  customer_name: string;
  customer_email: string;
  delivery_name: string;
  delivery_phone: string;
  delivery_address: string;
  delivery_city: string;
  delivery_district: string;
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
  const [loading, setLoading] = useState(true);
  const [fulfilling, setFulfilling] = useState(false);

  // Fulfillment form state
  const [selectedItems, setSelectedItems] = useState<Record<number, number>>({});
  const [trackingCode, setTrackingCode] = useState('');
  const [carrier, setCarrier] = useState('GHTK');
  const [updatingStatus, setUpdatingStatus] = useState<string | null>(null);

  // Audit Log State
  const [isLogModalOpen, setIsLogModalOpen] = useState(false);

  useEffect(() => {
    fetchOrderDetails();
  }, [id]);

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
      }
    } catch (error) {
      console.error('Error fetching order details:', error);
      toast.error('Failed to load order details');
    } finally {
      setLoading(false);
    }
  };

  const handleFulfill = async () => {
    const itemsToShip = Object.entries(selectedItems)
      .filter(([_, qty]) => qty > 0)
      .map(([id, qty]) => ({ orderItemId: parseInt(id), quantity: qty }));

    if (itemsToShip.length === 0) {
      toast.error('Please select at least one item to ship');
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
        toast.success('Shipment created successfully');
        fetchOrderDetails();
        setTrackingCode('');
      } else {
        toast.error(data.message || 'Failed to create shipment');
      }
    } catch (error) {
      console.error('Fulfillment error:', error);
      toast.error('Internal server error');
    } finally {
      setFulfilling(false);
    }
  };

  const updateStatus = async (newStatus: string) => {
    if (
      !confirm(`Bạn có chắc chắn muốn chuyển trạng thái đơn hàng sang ${newStatus.toUpperCase()}?`)
    )
      return;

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
          <Link href="/admin/orders" className="text-blue-600 hover:underline mt-4 inline-block">
            Back to Orders
          </Link>
        </div>
      </AdminLayout>
    );
  }

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      pending: 'bg-amber-50 text-amber-700 border-amber-200',
      pending_payment_confirmation: 'bg-orange-50 text-orange-700 border-orange-200',
      payment_received: 'bg-teal-50 text-teal-700 border-teal-200',
      processing: 'bg-blue-50 text-blue-700 border-blue-200',
      shipped: 'bg-purple-50 text-purple-700 border-purple-200',
      delivered: 'bg-green-50 text-green-700 border-green-200',
      cancelled: 'bg-red-50 text-red-700 border-red-200',
    };
    return colors[status] || 'bg-gray-50 text-zinc-700 border-zinc-200';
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
        {/* Header with Sticky Actions */}
        <div className="sticky top-0 z-30 bg-zinc-50/80 backdrop-blur-md -mx-8 px-8 py-4 border-b border-zinc-200 flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-4">
            <Link
              href="/admin/orders"
              className="p-2 hover:bg-zinc-200 rounded-full transition-colors"
            >
              <ChevronLeft className="w-6 h-6" />
            </Link>
            <div>
              <h1 className="text-2xl font-black text-zinc-900 tracking-tight">
                Đơn hàng #{order.order_number}
              </h1>
              <div className="flex items-center gap-2 mt-1">
                <span
                  className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider border ${getStatusColor(order.status)}`}
                >
                  {getStatusIcon(order.status)}
                  {order.status.split('_').join(' ')}
                </span>
                <span className="text-xs font-medium text-zinc-400">
                  {formatDateTime(order.placed_at)}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap justify-center">
            {/* Contextual Actions */}
            {order.status === 'pending' && (
              <button
                onClick={() => updateStatus('confirmed')}
                disabled={!!updatingStatus}
                className="flex items-center gap-2 px-5 py-2.5 bg-zinc-900 text-white rounded-xl hover:bg-zinc-800 transition-all font-bold shadow-lg shadow-zinc-200 disabled:opacity-50"
              >
                <Check className="w-4 h-4" />
                Xác nhận đơn
              </button>
            )}

            {order.status === 'pending_payment_confirmation' && (
              <button
                onClick={() => updateStatus('payment_received')}
                disabled={!!updatingStatus}
                className="flex items-center gap-2 px-5 py-2.5 bg-teal-600 text-white rounded-xl hover:bg-teal-700 transition-all font-bold shadow-lg shadow-teal-100 disabled:opacity-50"
              >
                <Check className="w-4 h-4" />
                Xác nhận thanh toán
              </button>
            )}

            {(order.status === 'confirmed' || order.status === 'payment_received') && (
              <button
                onClick={() => updateStatus('processing')}
                disabled={!!updatingStatus}
                className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-all font-bold shadow-lg shadow-blue-100 disabled:opacity-50"
              >
                <Package className="w-4 h-4" />
                Bắt đầu đóng gói
              </button>
            )}

            {order.status === 'shipped' && (
              <button
                onClick={() => updateStatus('delivered')}
                disabled={!!updatingStatus}
                className="flex items-center gap-2 px-5 py-2.5 bg-green-600 text-white rounded-xl hover:bg-green-700 transition-all font-bold shadow-lg shadow-green-100 disabled:opacity-50"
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
                className="flex items-center gap-2 px-5 py-2.5 bg-white border border-red-200 text-red-600 rounded-xl hover:bg-red-50 transition-all font-bold shadow-sm disabled:opacity-50"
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
            {/* Items Card */}
            <div className="bg-white rounded-3xl shadow-sm border border-zinc-100 overflow-hidden">
              <div className="px-8 py-6 border-b border-zinc-100 flex justify-between items-center">
                <h2 className="text-xl font-black text-zinc-900">Order Items</h2>
              </div>
              <table className="min-w-full divide-y divide-zinc-100">
                <thead className="bg-zinc-50/50">
                  <tr>
                    <th className="px-6 py-4 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                      Product
                    </th>
                    <th className="px-6 py-4 text-center text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                      Size
                    </th>
                    <th className="px-6 py-4 text-center text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                      Qty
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
                      <tr key={item.id}>
                        <td className="px-6 py-4">
                          <div className="text-sm font-bold text-zinc-900">{item.product_name}</div>
                          <div className="text-xs text-zinc-500 font-medium">SKU: {item.sku}</div>
                        </td>
                        <td className="px-6 py-4 text-center text-sm font-medium text-zinc-600">
                          {item.size}
                        </td>
                        <td className="px-6 py-4 text-center">
                          <div className="text-sm font-bold text-zinc-900">{item.quantity}</div>
                          {shippedQty > 0 && (
                            <div className="text-[10px] font-bold uppercase tracking-widest text-emerald-600 mt-1">
                              {shippedQty} shipped
                            </div>
                          )}
                          {remaining > 0 && shippedQty > 0 && (
                            <div className="text-[10px] font-bold uppercase tracking-widest text-amber-600 mt-1">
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

            {/* Fulfilment Card */}
            {order.status !== 'cancelled' && order.status !== 'delivered' && (
              <div className="bg-white rounded-3xl shadow-sm border border-zinc-100 overflow-hidden">
                <div className="px-8 py-6 border-b border-zinc-100">
                  <h2 className="text-xl font-black text-zinc-900">Create Shipment</h2>
                  <p className="mt-1 text-sm font-medium text-zinc-500">Select items to fulfill</p>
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
                      <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-600">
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
                    {order.delivery_address}, {order.delivery_district}, {order.delivery_city}
                  </span>
                </div>
              </div>
            </div>

            {/* Payment Summary */}
            <div className="bg-zinc-900 rounded-3xl shadow-2xl p-8 text-white relative overflow-hidden">
              <div className="relative z-10 space-y-6">
                <div className="flex items-center justify-between">
                  <h2 className="font-black uppercase tracking-widest text-xs text-zinc-400">
                    Tóm tắt thanh toán
                  </h2>
                  <CreditCard className="w-5 h-5 text-indigo-400" />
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
                    <div className="flex justify-between text-emerald-400">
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
                    <span className="text-indigo-400">{formatCurrency(order.total)}</span>
                  </div>
                </div>

                <div className="mt-6 p-4 bg-zinc-800/50 rounded-2xl border border-zinc-700/50">
                  <p className="text-[10px] font-bold text-zinc-500 uppercase mb-1">
                    Phương thức thanh toán
                  </p>
                  <p className="text-sm font-bold">{order.payment_method}</p>
                  <div className="mt-2 flex items-center gap-2">
                    <span
                      className={`w-2 h-2 rounded-full ${order.payment_status === 'paid' ? 'bg-emerald-500' : 'bg-amber-500'}`}
                    />
                    <span className="text-xs font-bold uppercase tracking-wider">
                      {order.payment_status === 'paid' ? 'Đã thanh toán' : 'Chờ thanh toán'}
                    </span>
                  </div>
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
      <div className="hidden print:block bg-white p-0">
        <InvoiceSection order={order} copyLabel="LIÊN 1: LƯU KHO" />
        <div className="h-px border-b-2 border-dashed border-zinc-300 my-8 print:my-4" />
        <InvoiceSection order={order} copyLabel="LIÊN 2: KHÁCH HÀNG" />
      </div>

      <style jsx global>{`
        @media print {
          header,
          footer,
          nav,
          aside,
          .print\:hidden {
            display: none !important;
          }
          body {
            background: white !important;
            padding: 0 !important;
            margin: 0 !important;
          }
          @page {
            size: A4;
            margin: 10mm;
          }
        }
      `}</style>
    </AdminLayout>
  );
}

function InvoiceSection({ order, copyLabel }: { order: OrderDetail; copyLabel: string }) {
  return (
    <div className="p-8 border-2 border-zinc-900 rounded-3xl max-w-4xl mx-auto my-4 text-zinc-900 font-sans">
      <div className="flex justify-between items-start mb-8">
        <div className="space-y-1">
          <h1 className="text-3xl font-black uppercase tracking-tighter">TOAN STORE</h1>
          <p className="text-xs font-bold text-zinc-500 italic">Premium Sneaker & Apparel</p>
          <div className="text-[10px] text-zinc-400 font-medium">
            <p>Add: 123 Luxury Street, HCM City</p>
            <p>Hotline: 1800-TOAN-STORE | Web: toanstore.demo</p>
          </div>
        </div>
        <div className="text-right space-y-1">
          <div className="bg-zinc-900 text-white px-4 py-1 text-xs font-black rounded-lg inline-block uppercase mb-2">
            {copyLabel}
          </div>
          <h2 className="text-xl font-black">HÓA ĐƠN BÁN HÀNG</h2>
          <p className="text-sm font-bold text-zinc-500">Mã đơn: #{order.order_number}</p>
          <p className="text-xs font-medium text-zinc-400">{formatDateTime(order.placed_at)}</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-8 mb-8 p-6 bg-zinc-50 rounded-2xl border border-zinc-100">
        <div className="space-y-2">
          <p className="text-[10px] font-black text-zinc-400 uppercase tracking-widest mb-1">
            Người mua hàng
          </p>
          <p className="text-base font-black">{order.customer_name}</p>
          <p className="text-xs font-bold text-zinc-600">{order.delivery_phone}</p>
          <p className="text-xs font-medium text-zinc-500">{order.customer_email}</p>
        </div>
        <div className="space-y-2">
          <p className="text-[10px] font-black text-zinc-400 uppercase tracking-widest mb-1">
            Địa chỉ giao hàng
          </p>
          <p className="text-xs font-bold text-zinc-700 leading-relaxed">
            {order.delivery_address}
            <br />
            {order.delivery_district}, {order.delivery_city}
          </p>
          <p className="text-[10px] font-bold text-zinc-400 mt-2 uppercase">
            Ghi chú:{' '}
            <span className="text-zinc-600 normal-case">
              Vui lòng kiểm tra hàng trước khi nhận.
            </span>
          </p>
        </div>
      </div>

      <table className="w-full mb-8">
        <thead>
          <tr className="border-b-2 border-zinc-900 text-left">
            <th className="pb-4 text-[10px] font-black uppercase tracking-widest text-zinc-400">
              Sản phẩm
            </th>
            <th className="pb-4 text-center text-[10px] font-black uppercase tracking-widest text-zinc-400">
              Size
            </th>
            <th className="pb-4 text-center text-[10px] font-black uppercase tracking-widest text-zinc-400">
              SL
            </th>
            <th className="pb-4 text-right text-[10px] font-black uppercase tracking-widest text-zinc-400">
              Đơn giá
            </th>
            <th className="pb-4 text-right text-[10px] font-black uppercase tracking-widest text-zinc-400">
              Thành tiền
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-100">
          {order.items.map((item) => (
            <tr key={item.id} className="text-sm font-bold">
              <td className="py-4">
                <p className="font-black">{item.product_name}</p>
                <p className="text-[10px] text-zinc-400 font-medium">SKU: {item.sku}</p>
              </td>
              <td className="py-4 text-center">{item.size}</td>
              <td className="py-4 text-center">x{item.quantity}</td>
              <td className="py-4 text-right">{formatCurrency(item.unit_price)}</td>
              <td className="py-4 text-right font-black">{formatCurrency(item.total_price)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="flex justify-end pt-6 border-t-2 border-zinc-900">
        <div className="w-64 space-y-3">
          <div className="flex justify-between text-xs font-bold text-zinc-500">
            <span>Tổng tiền hàng:</span>
            <span>{formatCurrency(order.subtotal)}</span>
          </div>
          <div className="flex justify-between text-xs font-bold text-zinc-500">
            <span>Phí vận chuyển:</span>
            <span>{formatCurrency(order.shipping_fee)}</span>
          </div>
          <div className="flex justify-between text-xs font-bold text-zinc-500">
            <span>Thuế (VAT 10%):</span>
            <span>{formatCurrency(order.tax)}</span>
          </div>
          {Number(order.discount) > 0 && (
            <div className="flex justify-between text-xs font-black text-zinc-900 italic">
              <span>Tổng giảm giá:</span>
              <span>-{formatCurrency(order.discount)}</span>
            </div>
          )}
          <div className="flex justify-between text-lg font-black pt-3 border-t border-zinc-100">
            <span>TỔNG CỘNG:</span>
            <span className="text-zinc-600">{formatCurrency(order.total)}</span>
          </div>
        </div>
      </div>

      <div className="mt-12 flex justify-between items-end">
        <div className="text-center w-32 space-y-12">
          <p className="text-[10px] font-black uppercase text-zinc-400">Người mua hàng</p>
          <div className="h-0.5 w-full bg-zinc-100" />
        </div>
        <div className="text-center space-y-4 flex flex-col items-center">
          <div className="w-24 h-24 bg-zinc-50 rounded-xl border border-dashed border-zinc-200 flex items-center justify-center">
            <p className="text-[8px] text-zinc-400 text-center font-bold px-2">
              QR Code
              <br />
              Truy xuất nhanh
            </p>
          </div>
          <p className="text-[10px] font-black uppercase text-zinc-900">Cảm ơn bạn đã mua sắm!</p>
        </div>
        <div className="text-center w-32 space-y-12">
          <p className="text-[10px] font-black uppercase text-zinc-400">Người bán hàng</p>
          <div className="h-0.5 w-full bg-zinc-100" />
        </div>
      </div>
    </div>
  );
}
