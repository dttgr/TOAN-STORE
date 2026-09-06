'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { formatDateTime, formatCurrency } from '@/lib/utils/date-utils';
import { useLanguage } from '@/contexts/LanguageContext';

interface OrderItem {
  id: number;
  product_name: string;
  size: string;
  color?: string | null;
  quantity: number;
  unit_price: number;
  image_url: string | null;
}

interface Order {
  order_number: string;
  placed_at: string;
  status: string;
  subtotal: number;
  shipping_fee: number;
  total: number;
  payment_method: string;
  payment_status: string;
  shipping_address:
    | string
    | {
        address: string;
        ward: string;
        district: string;
        city: string;
        name?: string;
        phone?: string;
      };
  phone: string;
  items: OrderItem[];
}

export default function OrderLookupPage() {
  const { t } = useLanguage();
  const [orderNumber, setOrderNumber] = useState('');
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [order, setOrder] = useState<Order | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;
    if (!orderNumber.trim() || !email.trim()) return;

    setIsLoading(true);
    setError('');
    setOrder(null);

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);

    try {
      const response = await fetch('/api/orders/lookup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ orderNumber, email }),
        signal: controller.signal,
      });

      const data = await response.json();

      if (response.ok && data.success) {
        setOrder(data.data);
      } else {
        setError(data.error || data.message || t.order_lookup.not_found);
      }
    } catch (err: any) {
      if (err?.name === 'AbortError') {
        setError(t.order_lookup.timeout_error);
      } else {
        setError(t.order_lookup.generic_error);
      }
    } finally {
      clearTimeout(timeout);
      setIsLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
      case 'pending_payment_confirmation':
        return 'bg-amber-50 text-amber-700 border border-amber-200/60';
      case 'confirmed':
      case 'processing':
      case 'payment_received':
        return 'bg-emerald-50 text-emerald-700 border border-emerald-200/60';
      case 'shipped':
      case 'shipping':
        return 'bg-sky-50 text-sky-700 border border-sky-200/60';
      case 'delivered':
        return 'bg-teal-50 text-teal-700 border border-teal-200/60';
      case 'cancelled':
        return 'bg-rose-50 text-rose-700 border border-rose-200/60';
      case 'refunded':
        return 'bg-purple-50 text-purple-700 border border-purple-200/60';
      default:
        return 'bg-gray-50 text-gray-700 border border-gray-200/60';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'pending':
        return t.order_lookup.status_pending;
      case 'pending_payment_confirmation':
        return t.order_lookup.status_pending_payment;
      case 'payment_received':
        return t.order_lookup.status_paid;
      case 'confirmed':
        return t.order_lookup.status_confirmed;
      case 'processing':
        return t.order_lookup.status_processing;
      case 'shipped':
        return t.order_lookup.status_shipping;
      case 'delivered':
        return t.order_lookup.status_delivered;
      case 'cancelled':
        return t.order_lookup.status_cancelled;
      case 'refunded':
        return t.order_lookup.status_refunded;
      default:
        return status;
    }
  };

  const getPaymentStatusText = (
    paymentStatus: string,
    orderStatus: string,
    paymentMethod: string
  ) => {
    if (paymentStatus === 'refunded') return t.order_lookup.status_refunded;
    if (orderStatus === 'delivered') return t.order_lookup.payment_paid;
    if (paymentStatus === 'paid') return t.order_lookup.payment_paid;
    const isCod =
      paymentMethod?.toLowerCase().includes('cod') ||
      paymentMethod?.toLowerCase().includes('nhận hàng');
    if (isCod) return t.order_lookup.payment_cod;
    return t.order_lookup.payment_pending;
  };

  const getPaymentMethodText = (method: string) => {
    const m = method?.toLowerCase() || '';
    if (m.includes('cod')) return t.order_lookup.payment_cod;
    if (m.includes('bank') || m.includes('transfer')) return t.checkout.bank_transfer;
    if (m.includes('momo')) return t.checkout.momo;
    if (m.includes('vnpay')) return t.checkout.vnpay;
    return method?.toUpperCase() || 'N/A';
  };

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="toan-container">
        <div className="max-w-2xl mx-auto">
          {/* Header */}
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold uppercase mb-2">{t.order_lookup.title}</h1>
            <p className="text-gray-600">{t.order_lookup.subtitle}</p>
          </div>

          {/* Form */}
          <div className="bg-white p-8 rounded-lg shadow-sm border mb-8">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="orderNumber" className="block text-sm font-medium mb-1">
                  {t.order_lookup.order_number_label}
                </label>
                <input
                  type="text"
                  id="orderNumber"
                  value={orderNumber}
                  onChange={(e) => setOrderNumber(e.target.value)}
                  placeholder="VD: NK1701234567"
                  className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-black focus:border-transparent"
                  required
                />
              </div>
              <div>
                <label htmlFor="email" className="block text-sm font-medium mb-1">
                  {t.order_lookup.email_label}
                </label>
                <input
                  type="email"
                  id="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-black focus:border-transparent"
                  required
                />
              </div>
              <button
                type="submit"
                disabled={isLoading}
                className={`w-full py-3 rounded-lg font-medium text-white transition-colors ${isLoading ? 'bg-gray-400' : 'bg-black hover:bg-gray-800'}`}
              >
                {isLoading ? t.order_lookup.searching : t.order_lookup.search_button}
              </button>
            </form>

            {error && (
              <div className="mt-4 p-3 bg-rose-50 border border-rose-100 text-rose-700 rounded text-sm text-center font-medium">
                {error}
              </div>
            )}
          </div>

          {/* Result */}
          {order && (
            <div className="bg-white rounded-lg shadow-sm border overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="p-6 border-b bg-gray-50 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                  <h2 className="text-xl font-bold">
                    {t.order_details.order_detail} #{order.order_number}
                  </h2>
                  <p className="text-sm text-gray-500">
                    {t.order_lookup.order_date}: {formatDateTime(order.placed_at)}
                  </p>
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(order.status)}`}
                >
                  {getStatusText(order.status)}
                </span>
              </div>

              <div className="p-6 space-y-6">
                {/* Items */}
                <div>
                  <h3 className="font-medium mb-3">{t.order_lookup.product_details}</h3>
                  <div className="space-y-4">
                    {order.items.map((item) => (
                      <div key={item.id} className="flex gap-4">
                        <div className="relative w-20 h-20 bg-gray-100 rounded flex-shrink-0">
                          {item.image_url ? (
                            <Image
                              src={item.image_url}
                              alt={item.product_name}
                              fill
                              className="object-cover rounded"
                            />
                          ) : (
                            <div className="flex items-center justify-center h-full text-xs text-gray-400">
                              No img
                            </div>
                          )}
                        </div>
                        <div className="flex-1">
                          <p className="font-medium line-clamp-2">{item.product_name}</p>
                          <p className="text-sm text-gray-500">
                            {item.color && (
                              <span>
                                {t.common.color || 'Màu'}: {item.color} |{' '}
                              </span>
                            )}
                            {item.size && <span>Size: {item.size} | </span>}
                            {t.cart.quantity || 'SL'}: {item.quantity}
                          </p>
                          <p className="text-sm font-medium mt-1">
                            {formatCurrency(item.unit_price)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="border-t pt-4 grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Address */}
                  <div>
                    <h3 className="font-medium mb-2">{t.order_details.shipping_info}</h3>
                    <p className="text-sm text-gray-600">
                      {order.phone && order.phone !== '***'
                        ? order.phone.replace(/(\d{3})\d{4}(\d{3})/, '$1****$2')
                        : null}
                      <br />
                      {(() => {
                        try {
                          const raw = order.shipping_address;
                          if (!raw)
                            return <span className="text-gray-400 italic">Chưa có địa chỉ</span>;
                          const addr = typeof raw === 'string' ? JSON.parse(raw) : raw;
                          if (typeof addr === 'object' && addr !== null) {
                            return (
                              <>
                                {addr.name && (
                                  <>
                                    <strong>{addr.name}</strong>
                                    <br />
                                  </>
                                )}
                                {addr.address}
                                <br />
                                {[addr.ward, addr.district].filter(Boolean).join(', ')}
                                <br />
                                {addr.city}
                              </>
                            );
                          }
                          return <span>{String(addr)}</span>;
                        } catch {
                          return <span className="text-gray-400 italic">Đã được bảo vệ</span>;
                        }
                      })()}
                    </p>
                  </div>

                  {/* Summary */}
                  <div>
                    <h3 className="font-medium mb-2">{t.order_details.order_summary}</h3>
                    <div className="space-y-1 text-sm">
                      <div className="flex justify-between">
                        <span className="text-gray-600">{t.order_lookup.subtotal}</span>
                        <span>{formatCurrency(order.subtotal)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">{t.order_lookup.shipping_fee}</span>
                        <span>{formatCurrency(order.shipping_fee)}</span>
                      </div>
                      <div className="flex justify-between text-lg font-bold pt-2 border-t mt-2">
                        <span>{t.order_lookup.total}</span>
                        <span>{formatCurrency(order.total)}</span>
                      </div>
                      <div className="mt-2 text-xs text-gray-500 text-right space-y-0.5">
                        <div>
                          {t.order_lookup.method_prefix}
                          {getPaymentMethodText(order.payment_method)}
                        </div>
                        <div
                          className={`font-medium ${
                            order.status === 'delivered' || order.payment_status === 'paid'
                              ? 'text-emerald-600'
                              : order.payment_status === 'refunded'
                                ? 'text-purple-600'
                                : 'text-amber-600'
                          }`}
                        >
                          {getPaymentStatusText(
                            order.payment_status,
                            order.status,
                            order.payment_method
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
