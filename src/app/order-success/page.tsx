'use client';

import React, { useEffect, useState, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Order } from '@/types/auth'; // Ensure this type exists or adjust import
import { Button } from '@/components/ui/Button';
import { CheckCircle, Facebook, Twitter, CreditCard, Printer } from 'lucide-react';
import { formatCurrency, formatDate } from '@/lib/utils/date-utils';
import PaymentQRCode from '@/components/checkout/PaymentQRCode';

function OrderSuccessContent() {
  const searchParams = useSearchParams();
  const orderNumber = searchParams?.get('orderNumber');
  // Define Order interface locally if not available in types/auth to be safe,
  // or use any if strict typing is an issue, but better to stick to existing patterns.
  // Assuming Order type matches what we need based on previous file content.
  const [orderData, setOrderData] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [siteSettings, setSiteSettings] = useState<any>(null);
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');

  useEffect(() => {
    fetch('/api/site-data')
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.data?.settings) {
          setSiteSettings(data.data.settings);
        }
      })
      .catch(console.error);
  }, []);

  useEffect(() => {
    const fetchOrderData = async () => {
      setLoading(true);
      setErrorMessage('');

      try {
        if (!orderNumber) {
          setOrderData(null);
          setErrorMessage('Không có mã đơn hàng trong đường dẫn.');
          return;
        }

        let phoneVal = searchParams?.get('phone') || '';
        let emailVal = searchParams?.get('email') || '';
        if (typeof window !== 'undefined') {
          if (!phoneVal && orderNumber)
            phoneVal = sessionStorage.getItem(`guest_order_phone_${orderNumber}`) || '';
          if (!emailVal && orderNumber)
            emailVal = sessionStorage.getItem(`guest_order_email_${orderNumber}`) || '';
        }
        setPhone(phoneVal);
        setEmail(emailVal);

        const queryParams = new URLSearchParams();
        if (phoneVal) queryParams.set('phone', phoneVal);
        if (emailVal) queryParams.set('email', emailVal);

        const fetchUrl = `/api/orders/${orderNumber}${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;
        let response = await fetch(fetchUrl);

        // Nếu 401 hoặc 403, thử refresh token rồi retry
        if (response.status === 401 || response.status === 403) {
          const refreshRes = await fetch('/api/auth/refresh', { method: 'POST' });
          if (refreshRes.ok) {
            response = await fetch(fetchUrl);
          }
        }

        if (response.status === 404) {
          setOrderData(null);
          setErrorMessage('Không tìm thấy thông tin đơn hàng.');
          return;
        }

        if (!response.ok) {
          setOrderData(null);
          setErrorMessage('Không thể tải thông tin đơn hàng. Vui lòng thử lại sau.');
          return;
        }

        const result = await response.json();
        const order = result.data;

        if (!order) {
          setOrderData(null);
          setErrorMessage('Dữ liệu đơn hàng không hợp lệ.');
          return;
        }

        setOrderData({
          id: order.id,
          orderNumber: order.order_number,
          userId: order.user_id,
          items: order.items || [],
          totalAmount: parseFloat(order.total),
          totalDiscount: parseFloat(order.discount || 0),
          subtotal: parseFloat(order.subtotal || 0),
          shippingFee: parseFloat(order.shipping_fee || 0),
          tax: parseFloat(order.tax || 0),
          voucherDiscount: parseFloat(order.voucher_discount || 0),
          giftcardDiscount: parseFloat(order.giftcard_discount || 0),
          giftWrapCost: parseFloat(order.gift_wrap_cost || 0),
          status: order.status,
          shippingAddress: {
            fullName: order.delivery_name || '',
            address: order.delivery_address || '',
            city: order.delivery_city || '',
            postalCode: order.shipping_postal_code || '',
            phone: order.delivery_phone || '',
          },
          paymentMethod: order.payment_method || 'Thanh toán khi nhận hàng',
          estimatedDelivery: order.estimated_delivery || 'Đang cập nhật',
          createdAt: order.placed_at,
          updatedAt: order.updated_at,
        });
      } catch (error) {
        console.warn('Không thể lấy thông tin đơn hàng:', error);
        setOrderData(null);
        setErrorMessage('Không thể tải thông tin đơn hàng. Vui lòng thử lại sau.');
      } finally {
        setLoading(false);
      }
    };

    fetchOrderData();
  }, [orderNumber]);

  // local formatPrice removed, using import from @/lib/date-utils

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-black mx-auto mb-4"></div>
          <p className="text-gray-600">Đang xử lý đơn hàng...</p>
        </div>
      </div>
    );
  }

  if (!orderNumber || !orderData) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-4">Lỗi</h2>
          <p className="text-gray-600 mb-6">
            {errorMessage || 'Không tìm thấy thông tin đơn hàng.'}
          </p>
          <div className="flex flex-col sm:flex-row justify-center gap-3">
            <Link href="/order-lookup">
              <Button className="rounded-full">Tra cứu đơn hàng</Button>
            </Link>
            <Link href="/">
              <Button variant="outline" className="rounded-full">
                Về trang chủ
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const normalizedPaymentMethod = (orderData.paymentMethod || '').toLowerCase();
  const isBankTransferPayment =
    normalizedPaymentMethod === 'bank_transfer' ||
    normalizedPaymentMethod.includes('chuyển khoản') ||
    normalizedPaymentMethod.includes('bank');

  // Social Sharing Logic
  const shareToSocial = (platform: 'facebook' | 'twitter') => {
    const url = window.location.origin;
    const text = `Tôi vừa đặt hàng thành công tại TOAN Store! Mã đơn hàng: #${orderData.orderNumber}`;

    let shareUrl = '';
    if (platform === 'facebook') {
      shareUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}&quote=${encodeURIComponent(text)}`;
    } else if (platform === 'twitter') {
      shareUrl = `https://twitter.com/intent/tweet?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`;
    }

    if (shareUrl) {
      window.open(shareUrl, '_blank', 'width=600,height=400');
    }
  };

  // Add to Calendar Logic (ICS Format)
  const addToCalendar = () => {
    const startTime = new Date();
    // Estimate delivery in 3 days
    const deliveryDate = new Date();
    deliveryDate.setDate(deliveryDate.getDate() + 3);

    const title = `Giao hàng TOAN Store #${orderData.orderNumber}`;
    const description = `Đơn hàng TOAN Store #${orderData.orderNumber} dự kiến sẽ được giao tới bạn.`;

    const formatDateICS = (date: Date) => {
      return date.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
    };

    const icsContent = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'BEGIN:VEVENT',
      `URL:${window.location.origin}/orders/${orderData.orderNumber}`,
      `DTSTART:${formatDateICS(deliveryDate)}`,
      `DTEND:${formatDateICS(new Date(deliveryDate.getTime() + 60 * 60000))}`,
      `SUMMARY:${title}`,
      `DESCRIPTION:${description}`,
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');

    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
    const link = document.createElement('a');
    link.href = window.URL.createObjectURL(blob);
    link.setAttribute('download', `toan-store-delivery-reminder-${orderData.orderNumber}.ics`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="toan-container py-16">
        <div className="max-w-2xl mx-auto text-center">
          {/* Success Icon */}
          <div className="w-20 h-20 bg-zinc-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle className="w-10 h-10 text-zinc-600" />
          </div>

          {/* Success Message */}
          <h1 className="text-3xl font-bold mb-4">Đặt hàng thành công!</h1>
          <p className="text-gray-600 mb-8">
            Cảm ơn bạn đã mua hàng tại TOAN Store. Chúng tôi đã nhận được đơn hàng của bạn và sẽ xử
            lý trong thời gian sớm nhất.
          </p>

          {/* Order Info */}
          <div className="bg-white rounded-lg shadow-sm border p-8 mb-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-left">
              <div>
                <h3 className="font-helvetica-medium text-lg mb-2">Thông tin đơn hàng</h3>
                <div className="space-y-2 text-sm">
                  <p>
                    <span className="font-medium">Mã đơn hàng:</span> #{orderData.orderNumber}
                  </p>
                  <p>
                    <span className="font-medium">Tổng tiền:</span>{' '}
                    {formatCurrency(orderData.totalAmount)}
                  </p>
                  <p>
                    <span className="font-medium">Dự kiến giao hàng:</span>{' '}
                    {orderData.estimatedDelivery}
                  </p>
                </div>
              </div>

              <div>
                <h3 className="font-helvetica-medium text-lg mb-2">Bước tiếp theo</h3>
                <div className="space-y-2 text-sm text-gray-600">
                  <p>• Chúng tôi sẽ gửi email xác nhận đơn hàng</p>
                  <p>• Theo dõi đơn hàng qua tài khoản của bạn</p>
                  <p>• Chuẩn bị nhận hàng trong 2-3 ngày tới</p>
                </div>
              </div>
            </div>

            {/* Add to Calendar Button */}
            <div className="mt-6 pt-6 border-t text-left">
              <Button
                variant="outline"
                size="sm"
                className="rounded-full text-xs"
                onClick={addToCalendar}
              >
                Tải lịch nhắc giao hàng (.ics)
              </Button>
            </div>

            {/* Order Items Summary */}
            <div className="mt-8 pt-8 border-t text-left">
              <h3 className="font-helvetica-medium text-lg mb-4">Chi tiết hàng hóa</h3>
              <div className="space-y-4 max-h-60 overflow-y-auto pr-2">
                {orderData.items.map((item, idx) => (
                  <div key={idx} className="flex justify-between items-center text-sm">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 bg-gray-100 rounded overflow-hidden">
                        <img
                          src={item.image}
                          alt={item.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div>
                        <p className="font-medium line-clamp-1">{item.name}</p>
                        <p className="text-gray-500 text-xs">
                          Size: {item.size} × {item.quantity}
                        </p>
                      </div>
                    </div>
                    <span>{formatCurrency(item.total_price || 0)}</span>
                  </div>
                ))}
              </div>

              <div className="mt-6 space-y-2 pt-4 border-t border-dashed">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Tạm tính:</span>
                  <span>{formatCurrency(orderData.subtotal || 0)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Phí vận chuyển:</span>
                  <span>{formatCurrency(orderData.shippingFee || 0)}</span>
                </div>
                {(orderData.giftWrapCost || 0) > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Phí gói quà:</span>
                    <span>{formatCurrency(orderData.giftWrapCost || 0)}</span>
                  </div>
                )}
                {(orderData.voucherDiscount || 0) > 0 && (
                  <div className="flex justify-between text-sm text-zinc-600">
                    <span>Giảm giá Voucher:</span>
                    <span>-{formatCurrency(orderData.voucherDiscount || 0)}</span>
                  </div>
                )}
                {(orderData.giftcardDiscount || 0) > 0 && (
                  <div className="flex justify-between text-sm text-zinc-600">
                    <span>Thẻ quà tặng:</span>
                    <span>-{formatCurrency(orderData.giftcardDiscount || 0)}</span>
                  </div>
                )}
                {(orderData.totalDiscount || 0) - (orderData.voucherDiscount || 0) > 1 && (
                  <div className="flex justify-between text-sm text-zinc-600">
                    <span>Ưu đãi thành viên:</span>
                    <span>
                      -
                      {formatCurrency(
                        (orderData.totalDiscount || 0) - (orderData.voucherDiscount || 0)
                      )}
                    </span>
                  </div>
                )}
                <div className="flex justify-between font-bold text-lg pt-2 border-t mt-2">
                  <span>Tổng thanh toán:</span>
                  <span className="text-black">{formatCurrency(orderData.totalAmount)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Bank transfer auto-confirmation */}
          {isBankTransferPayment && (
            <div className="bg-zinc-50 border border-zinc-200 rounded-lg p-6 mb-8 text-left">
              <h3 className="font-helvetica-medium text-lg mb-3 flex items-center gap-2">
                <CreditCard className="w-5 h-5" />
                Thông tin thanh toán chuyển khoản
              </h3>
              <p className="text-sm text-gray-700 mb-4">
                Bạn không cần gửi bill hay nhập số tiền đã chuyển. Quét mã QR dưới đây hoặc chuyển
                khoản theo thông tin. SePay sẽ tự động đối soát giao dịch và cập nhật trạng thái khi
                ngân hàng ghi nhận tiền.
              </p>

              <div className="mb-6 max-w-sm mx-auto bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
                <PaymentQRCode amount={orderData.totalAmount} description={orderData.orderNumber} />
              </div>

              <div className="flex justify-center">
                <Link href={`/orders/${orderNumber}`}>
                  <Button variant="outline" className="rounded-full border-gray-300 text-gray-700">
                    Xem trạng thái thanh toán
                  </Button>
                </Link>
              </div>
            </div>
          )}

          {/* Action Buttons */}
          {(() => {
            const detailsParams = new URLSearchParams();
            if (phone) detailsParams.set('phone', phone);
            if (email) detailsParams.set('email', email);
            const detailsUrl = `/orders/${orderNumber}${detailsParams.toString() ? `?${detailsParams.toString()}` : ''}`;

            const printParams = new URLSearchParams();
            printParams.set('print', 'true');
            if (phone) printParams.set('phone', phone);
            if (email) printParams.set('email', email);
            const printUrl = `/orders/${orderNumber}?${printParams.toString()}`;

            return (
              <div className="flex flex-col sm:flex-row justify-center items-center gap-4 mb-8 max-w-lg mx-auto w-full px-4">
                <Link href={detailsUrl} className="w-full sm:w-auto">
                  <Button className="w-full rounded-full">Xem chi tiết đơn hàng</Button>
                </Link>
                <Link href="/orders" className="w-full sm:w-auto">
                  <Button
                    variant="outline"
                    className="w-full rounded-full border-gray-300 text-gray-700 hover:bg-gray-50"
                  >
                    Xem tất cả đơn hàng
                  </Button>
                </Link>
                <Link href={printUrl} className="w-full sm:w-auto">
                  <Button
                    variant="outline"
                    className="w-full rounded-full border-gray-300 text-gray-700 hover:bg-gray-50 flex items-center justify-center gap-2"
                  >
                    <Printer className="w-4 h-4" />
                    In hóa đơn
                  </Button>
                </Link>
                <Link href="/" className="w-full sm:w-auto">
                  <Button
                    variant="outline"
                    className="w-full rounded-full border-gray-300 text-gray-700 hover:bg-gray-50"
                  >
                    Tiếp tục mua sắm
                  </Button>
                </Link>
              </div>
            );
          })()}

          {/* Additional Info */}
          <div className="bg-zinc-50 rounded-lg p-6">
            <h3 className="font-helvetica-medium text-lg mb-3">Thông tin hữu ích</h3>
            <div className="text-sm text-gray-700 space-y-2.5">
              <p>
                • <strong>Chính sách đổi trả:</strong> 30 ngày đổi trả miễn phí
              </p>
              <p className="flex items-center gap-1 flex-wrap justify-center">
                <span>
                  • <strong>Hỗ trợ khách hàng:</strong>
                </span>
                {siteSettings ? (
                  <span className="font-medium text-zinc-950">
                    {siteSettings.store_phone} (
                    {siteSettings.store_working_hours || 'Thứ 2 - Chủ Nhật: 8:00 - 22:00'})
                  </span>
                ) : (
                  <span className="inline-block h-3.5 bg-gray-200 rounded w-52 animate-pulse" />
                )}
              </p>
              <p className="flex items-center gap-1 flex-wrap justify-center">
                <span>
                  • <strong>Email hỗ trợ:</strong>
                </span>
                {siteSettings ? (
                  <span className="font-medium text-zinc-950">{siteSettings.store_email}</span>
                ) : (
                  <span className="inline-block h-3.5 bg-gray-200 rounded w-36 animate-pulse" />
                )}
              </p>
            </div>
          </div>

          {/* Social Sharing */}
          <div className="mt-8 pt-8 border-t">
            <p className="text-sm text-gray-600 mb-4">Chia sẻ niềm vui với bạn bè:</p>
            <div className="flex justify-center space-x-4">
              <Button
                variant="ghost"
                size="icon"
                className="p-2 bg-zinc-600 text-white rounded-full hover:bg-zinc-700 hover:text-white transition-colors"
                onClick={() => shareToSocial('facebook')}
              >
                <Facebook className="w-5 h-5" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="p-2 bg-zinc-800 text-white rounded-full hover:bg-zinc-900 hover:text-white transition-colors"
                onClick={() => shareToSocial('twitter')}
              >
                <Twitter className="w-5 h-5" />
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function OrderSuccessPage() {
  return (
    <Suspense
      fallback={<div className="min-h-screen flex items-center justify-center">Loading...</div>}
    >
      <OrderSuccessContent />
    </Suspense>
  );
}
