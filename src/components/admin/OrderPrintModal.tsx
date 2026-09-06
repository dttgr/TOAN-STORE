'use client';

import { Printer, X, CheckCircle, Package, MapPin, Phone, Mail, User } from 'lucide-react';
import { formatCurrency, formatDateTime } from '@/lib/utils/date-utils';

interface OrderItem {
  id: number;
  productName: string;
  variantInfo?: string;
  quantity: number;
  price: number;
}

interface OrderPrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  order: {
    orderNumber: string;
    customerName: string;
    customerPhone?: string;
    customerEmail?: string;
    shippingAddress?: string;
    totalAmount: number;
    placedAt: string;
    paymentMethod?: string;
    items?: OrderItem[];
  } | null;
}

export default function OrderPrintModal({ isOpen, onClose, order }: OrderPrintModalProps) {
  if (!isOpen || !order) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      {/* Modal Card */}
      <div className="bg-white text-zinc-900 rounded-2xl shadow-2xl max-w-2xl w-full overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Top Bar (Hidden during print) */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-200 bg-zinc-50 print:hidden">
          <div className="flex items-center gap-2">
            <Printer size={20} className="text-zinc-700" />
            <h3 className="text-lg font-bold text-zinc-900">In Hóa đơn & Phiếu đóng gói</h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="flex items-center gap-2 px-4 py-2 bg-black hover:bg-zinc-800 text-white text-xs font-bold rounded-xl shadow-sm transition-all"
            >
              <Printer size={16} />
              <span>In Phiếu ngay (Print)</span>
            </button>
            <button
              onClick={onClose}
              className="p-2 text-zinc-400 hover:text-zinc-700 rounded-lg transition-colors"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Printable Section */}
        <div className="p-8 overflow-y-auto print:p-0 print:overflow-visible font-sans">
          {/* Company & Order Header */}
          <div className="flex justify-between items-start border-b border-zinc-200 pb-6 mb-6">
            <div>
              <h1 className="text-2xl font-black tracking-tight text-zinc-950">TOAN STORE</h1>
              <p className="text-xs text-zinc-500 mt-1">
                Cửa hàng Thời trang & Giày Thể thao Cao cấp
              </p>
              <p className="text-xs text-zinc-500">Hotline: 1900 8888 | Website: toanstore.com</p>
            </div>
            <div className="text-right">
              <span className="inline-block px-3 py-1 bg-zinc-100 font-mono text-sm font-bold text-zinc-900 rounded-lg border border-zinc-200">
                #{order.orderNumber}
              </span>
              <p className="text-xs text-zinc-500 mt-2">
                Ngày đặt: {formatDateTime(order.placedAt)}
              </p>
            </div>
          </div>

          {/* Customer Info */}
          <div className="grid grid-cols-2 gap-6 bg-zinc-50 p-4 rounded-xl border border-zinc-200 mb-6 text-xs">
            <div>
              <h4 className="font-bold text-zinc-900 uppercase text-[10px] tracking-wider mb-2">
                Thông tin Khách hàng
              </h4>
              <p className="font-bold text-sm text-zinc-900">{order.customerName}</p>
              {order.customerPhone && (
                <p className="text-zinc-600 mt-1">SĐT: {order.customerPhone}</p>
              )}
              {order.customerEmail && <p className="text-zinc-600">Email: {order.customerEmail}</p>}
            </div>
            <div>
              <h4 className="font-bold text-zinc-900 uppercase text-[10px] tracking-wider mb-2">
                Địa chỉ Giao hàng
              </h4>
              <p className="text-zinc-700 leading-relaxed">
                {order.shippingAddress || 'Nhận tại cửa hàng'}
              </p>
              <p className="text-zinc-500 mt-2 font-medium">
                Hình thức TT:{' '}
                <span className="font-bold text-zinc-900 uppercase">
                  {order.paymentMethod || 'COD'}
                </span>
              </p>
            </div>
          </div>

          {/* Items Table */}
          <table className="w-full text-xs text-left mb-6 border-collapse">
            <thead>
              <tr className="border-b-2 border-zinc-900 text-zinc-900 font-bold uppercase text-[10px]">
                <th className="py-2.5 px-2">STT</th>
                <th className="py-2.5 px-2">Tên Sản phẩm / Phân loại</th>
                <th className="py-2.5 px-2 text-center">SL</th>
                <th className="py-2.5 px-2 text-right">Đơn giá</th>
                <th className="py-2.5 px-2 text-right">Thành tiền</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200">
              {order.items && order.items.length > 0 ? (
                order.items.map((item, idx) => (
                  <tr key={item.id || idx}>
                    <td className="py-3 px-2 text-zinc-500 font-medium">{idx + 1}</td>
                    <td className="py-3 px-2">
                      <div className="font-bold text-zinc-900">{item.productName}</div>
                      {item.variantInfo && (
                        <div className="text-[11px] text-zinc-500">{item.variantInfo}</div>
                      )}
                    </td>
                    <td className="py-3 px-2 text-center font-bold">{item.quantity}</td>
                    <td className="py-3 px-2 text-right text-zinc-600">
                      {formatCurrency(item.price)}
                    </td>
                    <td className="py-3 px-2 text-right font-bold text-zinc-900">
                      {formatCurrency(item.price * item.quantity)}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="py-4 text-center text-zinc-400">
                    Chi tiết sản phẩm đơn hàng #{order.orderNumber}
                  </td>
                </tr>
              )}
            </tbody>
          </table>

          {/* Total Summary */}
          <div className="flex justify-between items-end border-t-2 border-zinc-900 pt-4">
            <div className="text-center text-[10px] text-zinc-500 italic max-w-xs">
              Cảm ơn quý khách đã mua sắm tại TOAN Store! <br />
              Vui lòng kiểm tra kỹ hàng trước khi thanh toán.
            </div>
            <div className="text-right space-y-1">
              <div className="text-xs text-zinc-500">Tổng tiền thanh toán:</div>
              <div className="text-xl font-black text-zinc-950">
                {formatCurrency(order.totalAmount)}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
