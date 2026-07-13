'use client';

import { formatDateTime, formatCurrency } from '@/lib/utils/date-utils';
import { useLanguage } from '@/contexts/LanguageContext';

export interface InvoiceItem {
  id: string | number;
  product_name: string;
  sku?: string | null;
  size: string;
  color?: string | null;
  quantity: number;
  unit_price: number;
  total_price: number;
}

export interface InvoiceData {
  order_number: string;
  placed_at: string;
  customer_name: string;
  customer_email?: string | null;
  delivery_phone: string;
  delivery_address: string;
  delivery_city: string;
  delivery_district: string;
  delivery_ward?: string | null;
  subtotal: number;
  shipping_fee: number;
  gift_wrap_cost?: number;
  tax?: number;
  voucher_discount?: number;
  voucher_code?: string | null;
  giftcard_discount?: number;
  membership_discount?: number;
  total: number;
  items: InvoiceItem[];
}

interface PrintableInvoiceProps {
  order: InvoiceData;
  copyLabel: string;
  settings: {
    store_address?: string;
    store_city?: string;
    store_phone?: string;
    store_email?: string;
  } | null;
}

export default function PrintableInvoice({ order, copyLabel, settings }: PrintableInvoiceProps) {
  const { t } = useLanguage();
  const qrDataUrl = `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(
    `${typeof window !== 'undefined' ? window.location.origin : ''}/orders/${order.order_number}`
  )}`;

  return (
    <div className="p-8 border-2 border-zinc-900 rounded-3xl max-w-4xl mx-auto my-4 text-zinc-900 font-sans bg-white">
      {/* Header */}
      <div className="flex justify-between items-start mb-8">
        <div className="space-y-1">
          <h1 className="text-3xl font-black uppercase tracking-tighter text-left">TOAN STORE</h1>
          <p className="text-xs font-bold text-zinc-500 italic text-left">
            Premium Sneaker & Apparel
          </p>
          <div className="text-[10px] text-zinc-400 font-medium text-left">
            {settings ? (
              <>
                <p>
                  Add: {settings.store_address}
                  {settings.store_city ? `, ${settings.store_city}` : ''}
                </p>
                <p>
                  Hotline: {settings.store_phone} | Email: {settings.store_email}
                </p>
              </>
            ) : (
              <div className="space-y-1.5 mt-1">
                <div className="h-3.5 bg-gray-100 rounded w-72 animate-pulse" />
                <div className="h-3.5 bg-gray-100 rounded w-64 animate-pulse" />
              </div>
            )}
          </div>
        </div>
        <div className="text-right space-y-1">
          <div className="bg-zinc-900 text-white px-4 py-1 text-xs font-black rounded-lg inline-block uppercase mb-2">
            {copyLabel}
          </div>
          <h2 className="text-xl font-black">{t.invoice.title}</h2>
          <p className="text-sm font-bold text-zinc-500">
            {t.invoice.order_number} #{order.order_number}
          </p>
          <p className="text-xs font-medium text-zinc-400">{formatDateTime(order.placed_at)}</p>
        </div>
      </div>

      {/* Recipient & Shipping Info */}
      <div className="grid grid-cols-2 gap-8 mb-8 p-6 bg-zinc-50 rounded-2xl border border-zinc-100 text-left">
        <div className="space-y-2">
          <p className="text-[10px] font-black text-zinc-400 uppercase tracking-widest mb-1">
            {t.invoice.recipient}
          </p>
          <p className="text-base font-black">{order.customer_name}</p>
          <p className="text-xs font-bold text-zinc-600">{order.delivery_phone}</p>
          {order.customer_email && (
            <p className="text-xs font-medium text-zinc-500">{order.customer_email}</p>
          )}
        </div>
        <div className="space-y-2">
          <p className="text-[10px] font-black text-zinc-400 uppercase tracking-widest mb-1">
            {t.invoice.shipping_address}
          </p>
          <p className="text-xs font-bold text-zinc-700 leading-relaxed">
            {order.delivery_address}
            <br />
            {order.delivery_ward && `${order.delivery_ward}, `}
            {order.delivery_district}, {order.delivery_city}
          </p>
          <p className="text-[10px] font-bold text-zinc-400 mt-2 uppercase">
            {t.invoice.note}{' '}
            <span className="text-zinc-600 normal-case">{t.invoice.note_value}</span>
          </p>
        </div>
      </div>

      {/* Product Table */}
      <table className="w-full mb-8">
        <thead>
          <tr className="border-b-2 border-zinc-900 text-left">
            <th className="pb-4 text-[10px] font-black uppercase tracking-widest text-zinc-400 text-left">
              {t.invoice.product}
            </th>
            <th className="pb-4 text-center text-[10px] font-black uppercase tracking-widest text-zinc-400">
              {t.invoice.size_color}
            </th>
            <th className="pb-4 text-center text-[10px] font-black uppercase tracking-widest text-zinc-400">
              {t.invoice.quantity_short}
            </th>
            <th className="pb-4 text-right text-[10px] font-black uppercase tracking-widest text-zinc-400">
              {t.invoice.unit_price}
            </th>
            <th className="pb-4 text-right text-[10px] font-black uppercase tracking-widest text-zinc-400">
              {t.invoice.total_price}
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-100">
          {order.items.map((item) => (
            <tr key={item.id} className="text-sm font-bold">
              <td className="py-4 text-left">
                <p className="font-black">{item.product_name}</p>
                {item.sku && (
                  <p className="text-[10px] text-zinc-400 font-medium">SKU: {item.sku}</p>
                )}
              </td>
              <td className="py-4 text-center">
                {item.size} {item.color ? `/ ${item.color}` : ''}
              </td>
              <td className="py-4 text-center">x{item.quantity}</td>
              <td className="py-4 text-right">{formatCurrency(item.unit_price)}</td>
              <td className="py-4 text-right font-black">{formatCurrency(item.total_price)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Financial Breakdown */}
      <div className="flex justify-end pt-6 border-t-2 border-zinc-900">
        <div className="w-64 space-y-3 text-left">
          <div className="flex justify-between text-xs font-bold text-zinc-500">
            <span>{t.invoice.subtotal}</span>
            <span>{formatCurrency(order.subtotal)}</span>
          </div>
          <div className="flex justify-between text-xs font-bold text-zinc-500">
            <span>{t.invoice.shipping_fee}</span>
            <span>{formatCurrency(order.shipping_fee)}</span>
          </div>
          {Number(order.gift_wrap_cost) > 0 && (
            <div className="flex justify-between text-xs font-bold text-zinc-500">
              <span>{t.invoice.gift_wrap}</span>
              <span>{formatCurrency(order.gift_wrap_cost || 0)}</span>
            </div>
          )}
          {Number(order.tax) > 0 && (
            <div className="flex justify-between text-xs font-bold text-zinc-500">
              <span>{t.invoice.tax}</span>
              <span>{formatCurrency(order.tax || 0)}</span>
            </div>
          )}
          {Number(order.voucher_discount) > 0 && (
            <div className="flex justify-between text-xs font-black text-zinc-900 italic">
              <span>
                {t.invoice.voucher_discount}
                {order.voucher_code ? ` (${order.voucher_code})` : ''}:
              </span>
              <span>-{formatCurrency(order.voucher_discount || 0)}</span>
            </div>
          )}
          {Number(order.giftcard_discount) > 0 && (
            <div className="flex justify-between text-xs font-black text-zinc-900 italic">
              <span>{t.invoice.giftcard_discount}</span>
              <span>-{formatCurrency(order.giftcard_discount || 0)}</span>
            </div>
          )}
          {Number(order.membership_discount) > 0 && (
            <div className="flex justify-between text-xs font-black text-zinc-900 italic">
              <span>{t.invoice.member_discount}</span>
              <span>-{formatCurrency(order.membership_discount || 0)}</span>
            </div>
          )}
          <div className="flex justify-between text-lg font-black pt-3 border-t border-zinc-100">
            <span>{t.invoice.total}</span>
            <span className="text-zinc-600">{formatCurrency(order.total)}</span>
          </div>
        </div>
      </div>

      {/* Signatures */}
      <div className="mt-12 flex justify-between items-end">
        <div className="text-center w-32 space-y-12">
          <p className="text-[10px] font-black uppercase text-zinc-400">{t.invoice.buyer}</p>
          <div className="h-0.5 w-full bg-zinc-100" />
        </div>
        <div className="text-center space-y-2 flex flex-col items-center">
          <div className="w-24 h-24 bg-zinc-50 rounded-xl border border-dashed border-zinc-200 flex items-center justify-center overflow-hidden">
            <img
              src={qrDataUrl}
              alt="QR Code"
              width="96"
              height="96"
              className="w-full h-full object-contain"
            />
          </div>
          <p className="text-[8px] text-zinc-400 text-center font-bold">
            {t.invoice.qr_title}
            <br />
            {t.invoice.qr_desc}
          </p>
          <p className="text-[10px] font-black uppercase text-zinc-900 pt-1">
            {t.invoice.thank_you}
          </p>
        </div>
        <div className="text-center w-32 space-y-12">
          <p className="text-[10px] font-black uppercase text-zinc-400">{t.invoice.seller}</p>
          <div className="h-0.5 w-full bg-zinc-100" />
        </div>
      </div>
    </div>
  );
}
