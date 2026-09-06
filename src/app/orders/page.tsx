'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useLanguage } from '@/contexts/LanguageContext';
import { Button } from '@/components/ui/Button';
import { Package } from 'lucide-react';
import { formatDateTime, formatCurrency } from '@/lib/utils/date-utils';
import { useCart } from '@/contexts/CartContext';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import { toast } from 'react-hot-toast';

interface Order {
  id: number | string;
  orderNumber: string;
  orderDate: string;
  status: string;
  totalAmount: number;
  itemCount: number;
  previewImage: string;
  paymentMethod: string;
  paymentStatus: string;
}

export default function OrdersPage() {
  const { t, language } = useLanguage();
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const limit = 5; // Show 5 orders per page

  const { user: authUser, loading: isAuthLoading } = useAuth();

  useEffect(() => {
    const fetchOrders = async () => {
      // Wait for auth context to finish loading
      if (isAuthLoading) return;

      try {
        setLoading(true);
        setError(null);

        // Check if user is logged in
        if (!authUser || !authUser.id) {
          setError(t.common.error);
          setLoading(false);
          return;
        }

        const ordersRes = await fetch(
          `/api/orders?userId=${authUser.id}&page=${page}&limit=${limit}`
        );

        if (!ordersRes.ok) {
          throw new Error('Failed to fetch orders');
        }

        const result = await ordersRes.json();
        const ordersData = result.data;

        // Transform API data to match Order interface
        // Support both snake_case (legacy/direct) and camelCase (Drizzle)
        const transformedOrders =
          ordersData?.map((order: any) => ({
            id: order.id,
            orderNumber: order.order_number || order.orderNumber || 'N/A',
            orderDate: formatDateTime(order.placed_at || order.placedAt),
            status:
              (order.status === 'pending'
                ? 'pending'
                : order.status === 'processing'
                  ? 'confirmed'
                  : order.status === 'shipped'
                    ? 'shipping'
                    : order.status === 'delivered'
                      ? 'delivered'
                      : order.status === 'cancelled'
                        ? 'cancelled'
                        : order.status) || 'pending',
            totalAmount: parseFloat(order.total || order.totalAmount || '0'),
            itemCount: order.item_count || order.itemCount || 0,
            previewImage: order.preview_image || order.previewImage || '/placeholder.png',
            paymentMethod: order.payment_method || order.paymentMethod || 'cod',
            paymentStatus: order.payment_status || order.paymentStatus || 'pending',
          })) || [];

        setOrders(transformedOrders);
        setTotalPages(result.pagination?.totalPages || 1);
        setLoading(false);
      } catch (error) {
        console.error('Lỗi khi tải danh sách đơn hàng:', error);
        setError(
          language === 'en'
            ? 'An error occurred while loading orders'
            : 'Có lỗi xảy ra khi tải danh sách đơn hàng'
        );
        setOrders([]);
        setLoading(false);
      }
    };

    fetchOrders();
  }, [page, limit, authUser, isAuthLoading, t.common.error, language]);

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

  const getStatusLabel = (order: Order) => {
    const methodLower = (order.paymentMethod || '').toLowerCase();
    const isCod =
      methodLower.includes('cod') ||
      methodLower.includes('nhận hàng') ||
      methodLower.includes('mặt');

    // Nếu đơn hàng đã confirmed/processing và KHÔNG PHẢI COD, thì hiển thị là "Đã thanh toán" cho chuyên nghiệp
    if ((order.status === 'confirmed' || order.status === 'processing') && !isCod) {
      return t.orders.paid;
    }

    // Trường hợp đã nhận tiền nhưng chưa ship (SePay thường auto sang trạng thái này nếu có repo xử lý)
    if (order.status === 'payment_received') {
      return t.orders.paid;
    }

    return t.orders[order.status as keyof typeof t.orders] || order.status;
  };

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setPage(newPage);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const { addToCart, addMultipleToCart } = useCart();
  const [reordering, setReordering] = useState<string | null>(null);

  const handleReorder = async (orderNumber: string) => {
    try {
      setReordering(orderNumber);

      // 1. Lấy chi tiết đơn hàng để có danh sách items (bao gồm size)
      const res = await fetch(`/api/orders/${orderNumber}`);
      if (!res.ok)
        throw new Error(
          language === 'en' ? 'Could not fetch order details' : 'Không thể lấy chi tiết đơn hàng'
        );

      const data = await res.json();
      const orderItems = data.order?.items;

      if (!orderItems || orderItems.length === 0) {
        toast.error(
          language === 'en'
            ? 'No products found in this order'
            : 'Không tìm thấy sản phẩm trong đơn hàng này'
        );
        return;
      }

      // 2. Chuyển đổi sang định dạng API bulk add yêu cầu
      const itemsToReorder = orderItems.map((item: any) => ({
        productId: item.product_id,
        quantity: item.quantity,
        size: item.size,
        color: item.color,
      }));

      // 3. Gọi hàm bulk add
      const success = await addMultipleToCart(itemsToReorder);

      if (success) {
        // Chuyển hướng đến giỏ hàng để người dùng kiểm tra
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
      setReordering(null);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-black mx-auto mb-4"></div>
          <p className="text-gray-600">{t.common.loading}</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-zinc-600 mb-4">{error}</p>
          <Link href="/sign-in" className="text-black underline hover:no-underline">
            {t.common.login}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b">
        <div className="toan-container py-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold mb-2">{t.orders.title}</h1>
              <p className="text-gray-600">{t.orders.subtitle}</p>
            </div>
            <Link href="/" className="text-zinc-600 hover:text-zinc-800">
              ← {t.orders.back_home}
            </Link>
          </div>
        </div>
      </div>

      <div className="toan-container py-8">
        {orders.length === 0 ? (
          // Empty state
          <div className="text-center py-16">
            <div className="w-24 h-24 mx-auto mb-6 bg-gray-100 rounded-full flex items-center justify-center">
              <Package className="w-12 h-12 text-gray-400" />
            </div>
            <h2 className="text-2xl font-helvetica-medium mb-4">{t.orders.empty}</h2>
            <p className="text-gray-600 mb-8">{t.orders.empty_desc}</p>
            <Link href="/">
              <Button className="rounded-full px-6 py-6">{t.orders.shop_now}</Button>
            </Link>
          </div>
        ) : (
          // Orders list
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-helvetica-medium">
                {t.orders.total_orders.replace('{count}', orders.length.toString())} (Page {page}/
                {totalPages})
              </h2>
              <div className="flex items-center space-x-4">
                <select className="border border-gray-300 rounded-lg px-4 py-2">
                  <option value="">{t.orders.status_filter}</option>
                  <option value="pending">{t.orders.pending}</option>
                  <option value="confirmed">{t.orders.confirmed}</option>
                  <option value="shipping">{t.orders.shipping}</option>
                  <option value="delivered">{t.orders.delivered}</option>
                  <option value="cancelled">{t.orders.cancelled}</option>
                </select>
              </div>
            </div>

            <div className="space-y-4">
              {orders.map((order) => (
                <div
                  key={order.id}
                  className="bg-white rounded-lg shadow-sm border p-6 hover:shadow-md transition-shadow"
                >
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-6 items-center">
                    {/* Order Image & Info */}
                    <div className="flex items-center space-x-4">
                      <Image
                        src={order.previewImage}
                        alt={t.common.product || 'Product'}
                        width={64}
                        height={64}
                        className="w-16 h-16 object-cover rounded-lg"
                      />
                      <div>
                        <h3 className="font-helvetica-medium">#{order.orderNumber}</h3>
                        <p className="text-sm text-gray-600">
                          {order.itemCount} {t.orders.items}
                        </p>
                        <p className="text-sm text-gray-600">{order.orderDate}</p>
                      </div>
                    </div>

                    {/* Status */}
                    <div>
                      <span
                        className={`inline-block px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(order.status)}`}
                      >
                        {getStatusLabel(order)}
                      </span>
                    </div>

                    {/* Total Amount */}
                    <div className="text-right md:text-left">
                      <p className="font-helvetica-medium text-lg">
                        {formatCurrency(order.totalAmount)}
                      </p>
                    </div>

                    {/* Actions */}
                    <div className="flex space-x-2 justify-end">
                      <Link href={`/orders/${order.orderNumber}`}>
                        <Button
                          variant="outline"
                          size="sm"
                          className="rounded-full border-black text-black hover:bg-black hover:text-white"
                        >
                          {t.orders.view_detail}
                        </Button>
                      </Link>
                      {order.status === 'delivered' && (
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={reordering === order.orderNumber}
                          onClick={() => handleReorder(order.orderNumber)}
                          className="rounded-full border-gray-300 text-gray-700 hover:bg-gray-50"
                        >
                          {reordering === order.orderNumber ? (
                            <div className="flex items-center gap-2">
                              <div className="w-3 h-3 border-2 border-gray-400 border-t-transparent rounded-full animate-spin"></div>
                              <span>{t.common.loading || 'Đang xử lý...'}</span>
                            </div>
                          ) : (
                            t.orders.buy_again
                          )}
                        </Button>
                      )}
                      {order.status === 'shipping' && (
                        <Button
                          variant="outline"
                          size="sm"
                          className="rounded-full border-zinc-500 text-zinc-500 hover:bg-zinc-50"
                        >
                          {t.orders.track_order}
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex justify-center mt-12">
                <div className="flex items-center space-x-2">
                  <Button
                    onClick={() => handlePageChange(page - 1)}
                    variant="outline"
                    className="rounded-full"
                    disabled={page === 1}
                  >
                    ← {t.common.prev || 'Trước'}
                  </Button>

                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                    <Button
                      key={p}
                      onClick={() => handlePageChange(p)}
                      variant={page === p ? 'default' : 'outline'}
                      className={`rounded-full ${page !== p ? 'border-gray-300' : ''}`}
                    >
                      {p}
                    </Button>
                  ))}

                  <Button
                    onClick={() => handlePageChange(page + 1)}
                    variant="outline"
                    className="rounded-full"
                    disabled={page === totalPages}
                  >
                    {t.common.next || 'Sau'} →
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
