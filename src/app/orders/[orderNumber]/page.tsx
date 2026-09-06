'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useParams, useRouter } from 'next/navigation';
import { useLanguage } from '@/contexts/LanguageContext';
import { useCart } from '@/contexts/CartContext';
import { Button } from '@/components/ui/Button';
import { formatDateTime, formatCurrency } from '@/lib/utils/date-utils';
import { toast } from 'react-hot-toast';
import { OrderTimeline } from '@/components/orders/OrderTimeline';
import {
  Printer,
  Share2,
  Calendar,
  Package,
  Headphones,
  CreditCard,
  Check,
  Clock,
  X,
} from 'lucide-react';
import PaymentQRCode from '@/components/checkout/PaymentQRCode';
import PrintableInvoice, { InvoiceData } from '@/components/orders/PrintableInvoice';

interface OrderItem {
  id: string;
  name: string;
  image: string;
  unit_price: number;
  total_price: number;
  size: string;
  color: string;
  quantity: number;
}

interface OrderData {
  orderNumber: string;
  orderDate: string;
  orderDateRaw: string; // Added for Timeline
  dates: {
    // Added for Timeline
    confirmed_at?: string;
    shipped_at?: string;
    delivered_at?: string;
    cancelled_at?: string;
  };
  status: string;
  totalAmount: number;
  shippingFee: number;
  tax: number;
  discount: number;
  voucherCode: string | null;
  voucherDiscount: number;
  giftcardNumber: string | null;
  giftcardDiscount: number;
  giftWrapCost: number;
  finalTotal: number;
  estimatedDelivery: string;
  trackingNumber: string;
  carrier: string | null;
  paymentMethod: string;
  paymentStatus: string;
  shippingAddress: {
    name: string;
    phone: string;
    address: string;
    city: string;
    district: string;
    ward: string;
  };
  items: OrderItem[];
}

import RefundModal from '@/components/refunds/RefundModal';
import EditShippingAddressModal from '@/components/orders/EditShippingAddressModal';

import { useAuth } from '@/contexts/AuthContext';

export default function OrderDetailPage() {
  const { t, language } = useLanguage();
  const { user: authUser, loading: authLoading } = useAuth();
  const params = useParams();
  const router = useRouter();
  const { addMultipleToCart } = useCart();
  const orderNumber = params?.orderNumber as string;
  const [orderData, setOrderData] = useState<OrderData | null>(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);
  const [reordering, setReordering] = useState(false);
  const [showRefundModal, setShowRefundModal] = useState(false);
  const [showEditAddressModal, setShowEditAddressModal] = useState(false);
  const [refundStatus, setRefundStatus] = useState<string | null>(null);
  const [settings, setSettings] = useState<any>(null);

  useEffect(() => {
    const fetchOrderData = async () => {
      try {
        if (authLoading) return;

        let phone = '';
        let email = '';
        if (typeof window !== 'undefined') {
          const searchParams = new URLSearchParams(window.location.search);
          phone =
            searchParams.get('phone') ||
            sessionStorage.getItem(`guest_order_phone_${orderNumber}`) ||
            '';
          email =
            searchParams.get('email') ||
            sessionStorage.getItem(`guest_order_email_${orderNumber}`) ||
            '';
        }

        if (!authUser && !phone && !email) {
          router.push(`/login?callbackUrl=/orders/${orderNumber}`);
          return;
        }

        setLoading(true);

        try {
          const siteRes = await fetch('/api/site-data');
          if (siteRes.ok) {
            const siteJson = await siteRes.json();
            if (siteJson.success) {
              setSettings(siteJson.data.settings);
            }
          }
        } catch (e) {
          console.error('Error fetching site data', e);
        }

        const queryParams = new URLSearchParams();
        if (phone) queryParams.set('phone', phone);
        if (email) queryParams.set('email', email);

        let response = await fetch(
          `/api/orders/${orderNumber}${queryParams.toString() ? `?${queryParams.toString()}` : ''}`
        );

        if (response.status === 401) {
          // Thử refresh token một lần
          const refreshRes = await fetch('/api/auth/refresh', { method: 'POST' });
          if (refreshRes.ok) {
            response = await fetch(
              `/api/orders/${orderNumber}${queryParams.toString() ? `?${queryParams.toString()}` : ''}`
            );
          }
        }

        if (!response.ok) {
          if (response.status === 401) {
            router.push(`/login?callbackUrl=/orders/${orderNumber}`);
            return;
          }
          const errorData = await response.json().catch(() => ({}));
          throw new Error(errorData.message || 'Order not found');
        }

        const result = await response.json();
        const order = result.data;

        if (!order) {
          throw new Error('Order data is missing');
        }

        // Fetch refund status if delivered
        let refundState = null;
        if (order.status === 'delivered') {
          try {
            const refundRes = await fetch('/api/refunds');
            if (refundRes.ok) {
              const refundResult = await refundRes.json();
              const currentRefund = refundResult.data?.refunds?.find(
                (r: any) => r.order_id === order.id
              );
              if (currentRefund) {
                refundState = currentRefund.status;
              }
            }
          } catch (e) {
            console.error('Error fetching refund status', e);
          }
        }
        setRefundStatus(refundState);

        // Transform API data to match OrderData interface
        const transformedData: OrderData = {
          orderNumber: order.order_number,
          orderDate: formatDateTime(order.placed_at),
          orderDateRaw: order.placed_at,
          dates: {
            confirmed_at: order.payment_confirmed_at,
            shipped_at: order.shipped_at,
            delivered_at: order.delivered_at,
            cancelled_at: order.cancelled_at,
          },
          status:
            order.status === 'pending'
              ? 'pending'
              : order.status === 'processing'
                ? 'confirmed'
                : order.status === 'shipped'
                  ? 'shipping'
                  : order.status === 'delivered'
                    ? 'delivered'
                    : order.status === 'cancelled'
                      ? 'cancelled'
                      : order.status,
          totalAmount: parseFloat(order.subtotal || 0),
          shippingFee: parseFloat(order.shipping_fee || 0),
          tax: parseFloat(order.tax || 0),
          discount: parseFloat(order.discount || 0),
          voucherCode: order.voucher_code || null,
          voucherDiscount: parseFloat(order.voucher_discount || 0),
          giftcardNumber: order.giftcard_number || null,
          giftcardDiscount: parseFloat(order.giftcard_discount || 0),
          giftWrapCost: parseFloat(order.gift_wrap_cost || 0),
          finalTotal: parseFloat(order.total || 0),
          estimatedDelivery:
            order.estimated_delivery || (language === 'en' ? 'Updating' : 'Đang cập nhật'),
          trackingNumber:
            order.tracking_number || (language === 'en' ? 'Not available' : 'Chưa có'),
          carrier: order.carrier || null,
          paymentMethod:
            order.payment_method ||
            (language === 'en' ? 'Cash on Delivery (COD)' : 'Thanh toán khi nhận hàng'),
          paymentStatus: order.payment_status || 'pending',
          shippingAddress: {
            name: order.delivery_name || '',
            phone: order.delivery_phone || '',
            address: order.delivery_address || '',
            city: order.delivery_city || '',
            district: order.delivery_district || '',
            ward: order.delivery_ward || '',
          },
          items:
            order.items?.map((item: any) => ({
              id: item.id.toString(),
              product_id: item.product_id, // Ensure we pass it for handleReorder
              productVariantId: item.productVariantId,
              name: item.product_name || item.name,
              image: item.image || '/placeholder-product.png',
              unit_price: parseFloat(item.unit_price || 0),
              total_price: parseFloat(item.total_price || 0),
              size: item.size || 'N/A',
              color: item.color || 'N/A',
              quantity: item.quantity,
            })) || [],
        };

        // Inject original ID for RefundModal
        (transformedData as any).id = order.id;

        setOrderData(transformedData);
        setLoading(false);

        // Kích hoạt In hóa đơn tự động nếu có flag print=true trong URL
        if (typeof window !== 'undefined') {
          const urlParams = new URLSearchParams(window.location.search);
          if (urlParams.get('print') === 'true') {
            setTimeout(() => {
              window.print();
            }, 800);
          }
        }
      } catch (error) {
        console.error('Lỗi khi tải thông tin đơn hàng:', error);
        setOrderData(null);
        setLoading(false);
      }
    };

    if (orderNumber) {
      fetchOrderData();
    }
  }, [orderNumber, authUser, authLoading, router]);

  const getTrackingUrl = (carrier: string | null, trackingNumber: string) => {
    if (!trackingNumber || trackingNumber === 'Chưa có') return null;

    const carrierLower = carrier?.toLowerCase() || '';
    if (carrierLower.includes('ghtk'))
      return `https://khachhang.ghtk.vn/khach-hang/v2/don-hang?id=${trackingNumber}`;
    if (carrierLower.includes('ghn'))
      return `https://ghn.vn/blogs/trang-thai-don-hang?id=${trackingNumber}`;
    if (carrierLower.includes('viettel'))
      return `https://viettelpost.com.vn/tra-cuu-hanh-trinh-don-hang?id=${trackingNumber}`;
    if (carrierLower.includes('vnpost') || carrierLower.includes('vietnam post'))
      return `https://www.vnpost.vn/vi-vn/tra-cuu-gia-cuoc?type=tracking&code=${trackingNumber}`;

    return `https://www.google.com/search?q=tracking+${trackingNumber}`;
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
      case 'pending_payment_confirmation':
        return 'bg-amber-50 text-amber-700 border border-amber-200/60';
      case 'confirmed':
      case 'payment_received':
        return 'bg-emerald-50 text-emerald-700 border border-emerald-200/60';
      case 'shipping':
      case 'shipped':
        return 'bg-sky-50 text-sky-700 border border-sky-200/60';
      case 'delivered':
        return 'bg-teal-50 text-teal-700 border border-teal-200/60';
      case 'cancelled':
        return 'bg-rose-50 text-rose-700 border border-rose-200/60';
      default:
        return 'bg-gray-50 text-gray-700 border border-gray-200/60';
    }
  };

  const getStatusLabel = (status: string, paymentMethod: string) => {
    // Nếu đơn hàng đã confirmed/processing và KHÔNG PHẢI COD, thì hiển thị là "Đã thanh toán" cho chuyên nghiệp
    const methodLower = paymentMethod.toLowerCase();
    const isCod =
      methodLower.includes('cod') ||
      methodLower.includes('nhận hàng') ||
      methodLower.includes('mặt');

    if ((status === 'confirmed' || status === 'processing') && !isCod) {
      return t.orders.paid;
    }

    if (status === 'payment_received') {
      return t.orders.paid;
    }

    return t.orders[status as keyof typeof t.orders] || status;
  };

  const handleShareOrder = () => {
    const url = window.location.href;
    navigator.clipboard
      .writeText(url)
      .then(() => {
        toast.success(
          language === 'en'
            ? 'Order link copied to clipboard!'
            : 'Đã sao chép liên kết đơn hàng vào bộ nhớ tạm!'
        );
      })
      .catch(() => {
        toast.error(language === 'en' ? 'Could not copy link' : 'Không thể sao chép liên kết');
      });
  };

  const handleAddToCalendar = () => {
    if (!orderData) return;

    const title =
      language === 'en'
        ? `TOAN Store Delivery - Order #${orderData.orderNumber}`
        : `Giao hàng TOAN Store - Đơn #${orderData.orderNumber}`;
    const details =
      language === 'en'
        ? `Your order #${orderData.orderNumber} is estimated for delivery on ${orderData.estimatedDelivery}. Total: ${formatCurrency(orderData.finalTotal)}`
        : `Đơn hàng của bạn #${orderData.orderNumber} dự kiến giao vào ${orderData.estimatedDelivery}. Tổng tiền: ${formatCurrency(orderData.finalTotal)}`;
    const googleCalendarUrl = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(title)}&details=${encodeURIComponent(details)}`;

    window.open(googleCalendarUrl, '_blank');
  };

  const handleCancelOrder = async () => {
    if (
      !confirm(
        language === 'en'
          ? 'Are you sure you want to cancel this order?'
          : 'Bạn có chắc chắn muốn hủy đơn hàng này?'
      )
    )
      return;

    try {
      setCancelling(true);
      const response = await fetch(`/api/orders/${orderNumber}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'cancelled' }),
      });

      const result = await response.json();
      if (result.success) {
        toast.success(
          language === 'en' ? 'Order cancelled successfully' : 'Đã hủy đơn hàng thành công'
        );
        window.location.reload();
      } else {
        toast.error(
          result.message ||
            (language === 'en' ? 'Failed to cancel order' : 'Không thể hủy đơn hàng')
        );
      }
    } catch (error) {
      console.error('Lỗi khi hủy đơn hàng:', error);
      toast.error(language === 'en' ? 'Error cancelling order' : 'Lỗi khi hủy đơn hàng');
    } finally {
      setCancelling(false);
    }
  };

  const handleReorder = async () => {
    if (!orderData || orderData.items.length === 0) return;

    try {
      setReordering(true);

      const itemsToReorder = orderData.items.map((item) => ({
        productId: (item as any).productId || (item as any).product_id || parseInt(item.id),
        quantity: item.quantity,
        size: item.size,
        color: item.color,
      }));

      const success = await addMultipleToCart(itemsToReorder);
      if (success) {
        router.push('/cart');
      } else {
        toast.error(
          language === 'en'
            ? 'Unable to reorder. Items may be out of stock.'
            : 'Không thể đặt lại đơn hàng. Có thể sản phẩm đã hết hàng hoặc không còn kinh doanh.'
        );
      }
    } catch (error) {
      console.error('Lỗi khi Reorder:', error);
      toast.error(
        language === 'en'
          ? 'An error occurred while reordering'
          : 'Có lỗi xảy ra khi đặt lại đơn hàng'
      );
    } finally {
      setReordering(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-black mx-auto mb-4"></div>
          <p className="text-gray-600">
            {language === 'en' ? 'Loading order details...' : 'Đang tải thông tin đơn hàng...'}
          </p>
        </div>
      </div>
    );
  }

  if (!orderData) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-4">
            {language === 'en' ? 'Order Not Found' : 'Không tìm thấy đơn hàng'}
          </h2>
          <p className="text-gray-600 mb-6">
            {language === 'en'
              ? `Order #${orderNumber} does not exist.`
              : `Đơn hàng với mã số ${orderNumber} không tồn tại.`}
          </p>
          <Link href="/orders">
            <Button className="rounded-full">
              {language === 'en' ? 'View All Orders' : 'Xem tất cả đơn hàng'}
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="print:hidden">
        <div className="bg-white border-b">
          <div className="toan-container py-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <Link
                  href="/orders"
                  className="text-zinc-600 hover:text-zinc-800 inline-flex items-center mb-2 text-sm font-medium"
                >
                  ← {t.order_details.back_to_list}
                </Link>
                <h1 className="text-2xl sm:text-3xl font-bold break-all text-left">
                  {t.order_details.order_detail} #{orderData.orderNumber}
                </h1>
                <p className="text-sm text-gray-600 mt-1 text-left">
                  {t.order_details.order_date} {orderData.orderDate}
                </p>
              </div>
              <div className="md:text-right text-left">
                <span
                  className={`inline-block px-4 py-2 rounded-full text-sm font-bold shadow-sm ${getStatusColor(orderData.status)}`}
                >
                  {getStatusLabel(orderData.status, orderData.paymentMethod)}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="toan-container py-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-8">
              <div className="bg-white rounded-lg shadow-sm border p-6">
                <h2 className="text-xl font-helvetica-medium mb-6">{t.order_details.tracking}</h2>
                <OrderTimeline
                  status={orderData.status}
                  dates={{
                    placed_at: orderData.orderDateRaw, // We need raw date for timeline formatting
                    confirmed_at: orderData.dates?.confirmed_at,
                    shipped_at: orderData.dates?.shipped_at,
                    delivered_at: orderData.dates?.delivered_at,
                    cancelled_at: orderData.dates?.cancelled_at,
                  }}
                  confirmedLabel={getStatusLabel(orderData.status, orderData.paymentMethod)}
                />
                {orderData.trackingNumber && orderData.trackingNumber !== 'Chưa có' && (
                  <div className="mt-4 p-4 bg-zinc-50 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <p className="text-sm text-zinc-800 font-bold text-left">
                        {language === 'en' ? 'Tracking Code' : 'Mã vận đơn'}:{' '}
                        {orderData.trackingNumber}
                      </p>
                      {orderData.carrier && (
                        <p className="text-xs text-zinc-600 text-left mt-0.5">
                          {language === 'en' ? 'Carrier' : 'Đơn vị vận chuyển'}: {orderData.carrier}
                        </p>
                      )}
                    </div>
                    <a
                      href={getTrackingUrl(orderData.carrier, orderData.trackingNumber) || '#'}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-4 py-2 bg-zinc-600 text-white text-xs font-bold rounded-full hover:bg-zinc-700 transition text-center w-full sm:w-auto"
                    >
                      {language === 'en'
                        ? 'Track on carrier website'
                        : 'Theo dõi tại web vận chuyển'}
                    </a>
                  </div>
                )}
              </div>

              <div className="bg-white rounded-lg shadow-sm border p-6">
                <h2 className="text-xl font-helvetica-medium mb-6">
                  {t.order_details.items_purchased} ({orderData.items.length}{' '}
                  {language === 'en' ? 'items' : 'sản phẩm'})
                </h2>
                <div className="space-y-4">
                  {orderData.items.map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-col sm:flex-row items-start sm:items-center gap-4 p-4 border rounded-lg"
                    >
                      <div className="flex items-center space-x-4 w-full sm:w-auto">
                        <Image
                          src={item.image}
                          alt={item.name}
                          width={80}
                          height={80}
                          className="w-20 h-20 object-cover rounded-lg flex-shrink-0"
                        />
                        <div className="flex-1 text-left">
                          <h3 className="font-helvetica-medium text-base sm:text-lg text-left">
                            {item.name}
                          </h3>
                          <div className="text-xs sm:text-sm text-gray-600 space-y-0.5 mt-1 text-left">
                            <p>
                              {t.cart.size || 'Size'}: {item.size}
                            </p>
                            {item.color && (
                              <p>
                                {t.common.color || 'Color'}: {item.color}
                              </p>
                            )}
                            <p>
                              {t.cart.quantity || 'Quantity'}: {item.quantity}
                            </p>
                            <p className="sm:hidden">
                              {language === 'en' ? 'Unit Price' : 'Đơn giá'}:{' '}
                              {formatCurrency(item.unit_price)}
                            </p>
                          </div>
                        </div>
                      </div>
                      <div className="hidden sm:block flex-1" />
                      <div className="w-full sm:w-auto sm:text-right border-t sm:border-t-0 pt-2 sm:pt-0 flex sm:flex-col justify-between sm:justify-center items-center sm:items-end">
                        <p className="text-xs text-gray-500 sm:hidden">
                          {t.cart.total || 'Subtotal'}:
                        </p>
                        <div className="text-right">
                          <p className="font-helvetica-medium text-base sm:text-lg">
                            {formatCurrency(item.total_price)}
                          </p>
                          <p className="text-xs text-gray-400 hidden sm:block">
                            ({item.quantity} × {formatCurrency(item.unit_price)})
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white rounded-lg shadow-sm border p-6">
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-xl font-helvetica-medium">{t.order_details.shipping_info}</h2>
                  {(orderData.status === 'pending' ||
                    orderData.status === 'pending_payment' ||
                    orderData.status === 'paid' ||
                    orderData.status === 'confirmed') && (
                    <button
                      onClick={() => setShowEditAddressModal(true)}
                      className="text-sm font-medium text-zinc-600 hover:text-zinc-800 underline disabled:opacity-50"
                      disabled={loading}
                    >
                      {language === 'en' ? 'Edit Address' : 'Sửa địa chỉ'}
                    </button>
                  )}
                </div>
                <div className="space-y-2">
                  <p>
                    <span className="font-medium">{t.order_details.receiver}:</span>{' '}
                    {orderData.shippingAddress.name}
                  </p>
                  <p>
                    <span className="font-medium">{t.order_details.phone}:</span>{' '}
                    {orderData.shippingAddress.phone}
                  </p>
                  <p>
                    <span className="font-medium">{t.order_details.address}:</span>{' '}
                    {orderData.shippingAddress.address}
                  </p>
                  <p>
                    <span className="font-medium">{t.order_details.ward}:</span>{' '}
                    {orderData.shippingAddress.ward}
                  </p>
                  <p>
                    <span className="font-medium">{t.order_details.district}:</span>{' '}
                    {orderData.shippingAddress.district}
                  </p>
                  <p>
                    <span className="font-medium">{t.order_details.province}:</span>{' '}
                    {orderData.shippingAddress.city}
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-6">
              <div className="bg-white rounded-lg shadow-sm border p-6">
                <h2 className="text-xl font-helvetica-medium mb-6">
                  {t.order_details.order_summary}
                </h2>
                <div className="space-y-4">
                  <div className="flex justify-between">
                    <span>{t.order_details.subtotal}:</span>
                    <span>{formatCurrency(orderData.totalAmount)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>{t.order_details.shipping_fee}:</span>
                    <span>{formatCurrency(orderData.shippingFee)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>{t.order_details.tax}:</span>
                    <span>{formatCurrency(orderData.tax)}</span>
                  </div>
                  {orderData.voucherDiscount > 0 && (
                    <div className="flex justify-between text-zinc-600">
                      <span>
                        {t.order_details.voucher_discount} ({orderData.voucherCode}):
                      </span>
                      <span>-{formatCurrency(orderData.voucherDiscount)}</span>
                    </div>
                  )}
                  {orderData.giftcardDiscount > 0 && (
                    <div className="flex justify-between text-zinc-600">
                      <span>
                        {t.order_details.giftcard_discount} (****
                        {orderData.giftcardNumber?.slice(-4)}):
                      </span>
                      <span>-{formatCurrency(orderData.giftcardDiscount)}</span>
                    </div>
                  )}
                  {orderData.discount - orderData.voucherDiscount > 1 && (
                    <div className="flex justify-between text-zinc-600">
                      <span>{t.order_details.member_discount}:</span>
                      <span>-{formatCurrency(orderData.discount - orderData.voucherDiscount)}</span>
                    </div>
                  )}
                  {orderData.giftWrapCost > 0 && (
                    <div className="flex justify-between">
                      <span>{t.order_details.giftwrap_fee}:</span>
                      <span>{formatCurrency(orderData.giftWrapCost)}</span>
                    </div>
                  )}
                  <hr />
                  <div className="flex justify-between font-helvetica-medium text-lg">
                    <span>{t.order_details.total}:</span>
                    <span>{formatCurrency(orderData.finalTotal)}</span>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow-sm border p-6">
                <h2 className="text-xl font-helvetica-medium mb-4">
                  {language === 'en' ? 'Payment Method' : 'Phương thức thanh toán'}
                </h2>
                <p className="text-gray-700">
                  {orderData.paymentMethod === 'cod'
                    ? t.checkout.cod
                    : orderData.paymentMethod === 'bank_transfer' ||
                        orderData.paymentMethod === 'bank'
                      ? t.checkout.bank_transfer
                      : orderData.paymentMethod === 'momo'
                        ? t.checkout.momo
                        : orderData.paymentMethod === 'vnpay'
                          ? t.checkout.vnpay
                          : orderData.paymentMethod}
                </p>
                {(orderData.paymentMethod === 'bank_transfer' ||
                  orderData.paymentMethod.toLowerCase().includes('chuyển khoản') ||
                  orderData.paymentMethod.toLowerCase().includes('bank')) && (
                  <span
                    className={`inline-flex items-center gap-1.5 mt-2 px-3 py-1 rounded-full text-xs font-semibold ${
                      orderData.status === 'cancelled'
                        ? orderData.paymentStatus === 'paid' ||
                          orderData.paymentStatus === 'confirmed'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-zinc-100 text-zinc-600 border border-zinc-200'
                        : orderData.paymentStatus === 'paid' ||
                            orderData.paymentStatus === 'confirmed'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-amber-50 text-amber-700 border border-amber-200'
                    }`}
                  >
                    {orderData.status === 'cancelled' ? (
                      orderData.paymentStatus === 'paid' ||
                      orderData.paymentStatus === 'confirmed' ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>{t.order_details.paid_status}</span>
                        </>
                      ) : (
                        <>
                          <X className="w-3.5 h-3.5" />
                          <span>{language === 'en' ? 'Payment Cancelled' : 'Hủy thanh toán'}</span>
                        </>
                      )
                    ) : orderData.paymentStatus === 'paid' ||
                      orderData.paymentStatus === 'confirmed' ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>{t.order_details.paid_status}</span>
                      </>
                    ) : (
                      <>
                        <Clock className="w-3.5 h-3.5 animate-pulse" />
                        <span>{t.order_details.unpaid_status}</span>
                      </>
                    )}
                  </span>
                )}
              </div>

              {/* Bank Transfer QR — only show when pending payment */}
              {(orderData.paymentMethod === 'bank_transfer' ||
                orderData.paymentMethod.toLowerCase().includes('chuyển khoản') ||
                orderData.paymentMethod.toLowerCase().includes('bank')) &&
                orderData.paymentStatus !== 'paid' &&
                orderData.paymentStatus !== 'confirmed' &&
                orderData.status !== 'cancelled' && (
                  <div className="bg-white rounded-lg shadow-sm border p-6">
                    <h2 className="text-xl font-helvetica-medium mb-2 flex items-center gap-2">
                      <CreditCard className="w-5 h-5" />
                      {language === 'en' ? 'Bank Transfer Details' : 'Thông tin chuyển khoản'}
                    </h2>
                    <p className="text-sm text-gray-500 mb-4">
                      {language === 'en'
                        ? 'Scan the QR code or transfer to the account details below. The system will automatically confirm once payment is received.'
                        : 'Quét mã QR hoặc chuyển khoản theo thông tin bên dưới. Hệ thống sẽ tự xác nhận sau khi nhận được tiền.'}
                    </p>
                    <PaymentQRCode
                      amount={orderData.finalTotal}
                      description={orderData.orderNumber}
                    />
                    <p className="text-xs text-center text-gray-400 mt-3">
                      {language === 'en' ? 'Transfer content' : 'Nội dung chuyển khoản'}:{' '}
                      <strong>{orderData.orderNumber}</strong>
                    </p>
                  </div>
                )}

              <div className="bg-white rounded-lg shadow-sm border p-6">
                <h2 className="text-xl font-helvetica-medium mb-4">{t.order_details.actions}</h2>
                <div className="space-y-3">
                  <Link href={`/orders/${orderNumber}`} className="block w-full">
                    <Button
                      variant="outline"
                      className="w-full rounded-full border-gray-300 text-gray-700 hover:bg-gray-50 flex items-center justify-center gap-2"
                    >
                      <Package className="w-4 h-4" />
                      {t.order_details.tracking}
                    </Button>
                  </Link>
                  <Button
                    variant="outline"
                    onClick={handleShareOrder}
                    className="w-full rounded-full border-gray-300 text-gray-700 hover:bg-gray-50 flex items-center justify-center gap-2"
                  >
                    <Share2 className="w-4 h-4" />
                    {t.order_details.share_order}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={handleAddToCalendar}
                    className="w-full rounded-full border-gray-300 text-gray-700 hover:bg-gray-50 flex items-center justify-center gap-2"
                  >
                    <Calendar className="w-4 h-4" />
                    {t.order_details.add_calendar}
                  </Button>
                  <Link href="/help/contact" className="block w-full">
                    <Button
                      variant="outline"
                      className="w-full rounded-full border-gray-300 text-gray-700 hover:bg-gray-50 flex items-center justify-center gap-2"
                    >
                      <Headphones className="w-4 h-4" />
                      {t.order_details.contact_support}
                    </Button>
                  </Link>
                  <Button
                    variant="outline"
                    onClick={() => window.print()}
                    className="w-full rounded-full border-gray-300 text-gray-700 hover:bg-gray-50 flex items-center justify-center gap-2"
                  >
                    <Printer className="w-4 h-4" />
                    {t.order_details.print_invoice}
                  </Button>
                  {orderData.status === 'pending' && (
                    <Button
                      variant="outline"
                      onClick={handleCancelOrder}
                      disabled={cancelling}
                      className="w-full rounded-full border-red-500 text-red-600 hover:bg-red-50 disabled:opacity-50"
                    >
                      {cancelling
                        ? language === 'en'
                          ? 'Cancelling...'
                          : 'Đang hủy...'
                        : language === 'en'
                          ? 'Cancel Order'
                          : 'Hủy đơn hàng'}
                    </Button>
                  )}
                </div>
              </div>

              <div className="bg-white rounded-lg shadow-sm border p-6">
                <h2 className="text-xl font-helvetica-medium mb-4">
                  {language === 'en' ? 'Reorder' : 'Mua lại'}
                </h2>
                <Button
                  className="w-full rounded-full mb-3"
                  onClick={handleReorder}
                  disabled={reordering}
                >
                  {reordering ? (
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      <span>{t.common.loading}</span>
                    </div>
                  ) : (
                    t.order_details.reorder
                  )}
                </Button>

                {/* Refund Button Logic */}
                {orderData.status === 'delivered' && (
                  <>
                    {refundStatus ? (
                      <div className="text-center p-3 rounded-lg border bg-zinc-50 border-zinc-200 text-zinc-700">
                        <p className="font-medium">
                          {language === 'en' ? 'Refund Status' : 'Trạng thái hoàn tiền'}:
                          {refundStatus === 'pending'
                            ? language === 'en'
                              ? ' Pending'
                              : ' Đang chờ xử lý'
                            : refundStatus === 'approved'
                              ? language === 'en'
                                ? ' Approved'
                                : ' Đã chấp nhận'
                              : refundStatus === 'rejected'
                                ? language === 'en'
                                  ? ' Rejected'
                                  : ' Đã từ chối'
                                : refundStatus}
                        </p>
                      </div>
                    ) : (
                      <Button
                        variant="outline"
                        className="w-full rounded-full border-gray-300 text-gray-700 hover:bg-gray-100"
                        onClick={() => setShowRefundModal(true)}
                      >
                        {t.order_details.refund_return}
                      </Button>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        </div>

        {orderData && (
          <RefundModal
            isOpen={showRefundModal}
            onClose={() => setShowRefundModal(false)}
            orderId={(orderData as any).id}
            orderNumber={orderData.orderNumber}
            items={orderData.items}
            orderTotal={orderData.finalTotal}
            onSuccess={() => {
              setRefundStatus('pending');
              // Could re-fetch data here if needed
            }}
          />
        )}

        {orderData && (
          <EditShippingAddressModal
            isOpen={showEditAddressModal}
            onClose={() => setShowEditAddressModal(false)}
            orderNumber={orderData.orderNumber}
            currentAddress={orderData.shippingAddress}
            onSuccess={() => {
              window.location.reload();
            }}
          />
        )}
      </div>

      {/* Invoice Print Layout (Hidden on screen, visible on print) */}
      {orderData &&
        (() => {
          const invoiceData: InvoiceData = {
            order_number: orderData.orderNumber,
            placed_at: orderData.orderDateRaw || orderData.orderDate,
            customer_name: orderData.shippingAddress.name,
            customer_email: null,
            delivery_phone: orderData.shippingAddress.phone,
            delivery_address: orderData.shippingAddress.address,
            delivery_city: orderData.shippingAddress.city,
            delivery_district: orderData.shippingAddress.district,
            delivery_ward: orderData.shippingAddress.ward || null,
            subtotal: orderData.totalAmount,
            shipping_fee: orderData.shippingFee,
            gift_wrap_cost: orderData.giftWrapCost,
            tax: orderData.tax,
            voucher_discount: orderData.voucherDiscount,
            voucher_code: orderData.voucherCode,
            giftcard_discount: orderData.giftcardDiscount,
            membership_discount: orderData.discount - orderData.voucherDiscount,
            total: orderData.finalTotal,
            items: orderData.items.map((item) => ({
              id: item.id,
              product_name: item.name,
              size: item.size,
              color: item.color,
              quantity: item.quantity,
              unit_price: item.unit_price,
              total_price: item.total_price,
            })),
          };
          return (
            <div className="hidden print:block bg-white p-0 print-layout-root">
              <PrintableInvoice
                order={invoiceData}
                copyLabel="LIÊN 1: CỬA HÀNG"
                settings={settings}
              />
              <div className="page-break"></div>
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
          /* Hide EVERYTHING else in the app layout */
          header,
          footer,
          nav,
          aside,
          .no-print {
            display: none !important;
          }

          @page {
            size: A4;
            margin: 0mm; /* Let the component handle internal padding */
          }

          body {
            background-color: #fff !important;
            margin: 0 !important;
            padding: 0 !important;
            -webkit-print-color-adjust: exact;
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
            height: 0;
            overflow: hidden;
            border: none;
          }
        }
      `}</style>
    </div>
  );
}
