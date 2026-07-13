'use client';

import { use, useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { toast } from 'react-hot-toast';
import PrintableInvoice, { InvoiceData } from '@/components/orders/PrintableInvoice';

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

interface OrderDetail {
  id: number;
  order_number: string;
  status: string;
  total: string | number;
  subtotal: string | number;
  shipping_fee: string | number;
  discount: string | number;
  voucher_discount: string | number;
  giftcard_discount: string | number;
  membership_discount: string | number;
  gift_wrap_cost: string | number;
  promotion_code?: string | null;
  tax: string | number;
  placed_at: string;
  customer_name: string;
  customer_email: string;
  delivery_name: string;
  delivery_phone: string;
  delivery_address: string;
  delivery_city: string;
  delivery_district: string;
  delivery_ward?: string;
  items: OrderItem[];
}

export default function OrderPrintPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [settings, setSettings] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchOrderDetails();
  }, [id]);

  const fetchOrderDetails = async () => {
    try {
      const [orderRes, siteDataRes] = await Promise.all([
        fetch(`/api/admin/orders/${id}`),
        fetch('/api/site-data'),
      ]);
      const orderData = await orderRes.json();
      const siteData = await siteDataRes.json();

      if (orderData.success) {
        setOrder(orderData.data);
      } else {
        toast.error('Không tìm thấy thông tin đơn hàng');
      }

      if (siteData.success) {
        setSettings(siteData.data.settings);
      }
    } catch (error) {
      console.error('Error fetching order details for printing:', error);
      toast.error('Lỗi khi tải thông tin đơn hàng');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (order) {
      // Đợi DOM render rồi kích hoạt in tự động
      const timer = setTimeout(() => {
        window.print();
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [order]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-white">
        <Loader2 className="w-10 h-10 animate-spin text-zinc-500 mb-2" />
        <p className="text-zinc-500 font-medium">Đang tải dữ liệu hóa đơn...</p>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-white text-zinc-800">
        <p className="text-lg font-bold">Không tìm thấy thông tin đơn hàng</p>
        <button
          onClick={() => window.close()}
          className="mt-4 px-4 py-2 bg-black text-white rounded-lg text-sm font-bold shadow-sm"
        >
          Đóng cửa sổ
        </button>
      </div>
    );
  }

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
    subtotal: typeof order.subtotal === 'string' ? parseFloat(order.subtotal) : order.subtotal,
    shipping_fee:
      typeof order.shipping_fee === 'string' ? parseFloat(order.shipping_fee) : order.shipping_fee,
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
        typeof item.total_price === 'string' ? parseFloat(item.total_price) : item.total_price,
    })),
  };

  return (
    <div className="bg-white min-h-screen">
      {/* Screen preview */}
      <div className="print:hidden py-6 px-4">
        <div className="max-w-4xl mx-auto space-y-8">
          <PrintableInvoice order={invoiceData} copyLabel="LIÊN 1: LƯU KHO" settings={settings} />
          <div className="h-px border-b-2 border-dashed border-zinc-300 my-8" />
          <PrintableInvoice
            order={invoiceData}
            copyLabel="LIÊN 2: KHÁCH HÀNG"
            settings={settings}
          />
        </div>
      </div>

      {/* Print layout — only visible during printing */}
      <div className="hidden print:block print-layout-root">
        <PrintableInvoice order={invoiceData} copyLabel="LIÊN 1: LƯU KHO" settings={settings} />
        <div className="page-break" />
        <PrintableInvoice order={invoiceData} copyLabel="LIÊN 2: KHÁCH HÀNG" settings={settings} />
      </div>

      <style jsx global>{`
        @media print {
          /* Hide EVERYTHING else in the page layout */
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
    </div>
  );
}
