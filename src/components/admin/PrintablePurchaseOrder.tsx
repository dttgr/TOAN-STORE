'use client';

import { formatDateTime, formatCurrency } from '@/lib/utils/date-utils';

export interface PrintablePOData {
  poNumber: string;
  createdAt: string;
  expectedDelivery?: string | null;
  receivedAt?: string | null;
  supplierName: string;
  supplierCode: string;
  supplierPhone?: string;
  supplierEmail?: string;
  supplierAddress?: string;
  totalAmount: number;
  notes?: string | null;
  items: Array<{
    id: number;
    productName: string;
    sku: string;
    size: string;
    quantity: number;
    unitCost: number;
    totalPrice: number;
  }>;
}

interface PrintablePurchaseOrderProps {
  po: PrintablePOData;
  copyLabel: string;
}

export default function PrintablePurchaseOrder({ po, copyLabel }: PrintablePurchaseOrderProps) {
  const totalQty = po.items.reduce((sum, item) => sum + Number(item.quantity || 0), 0);

  return (
    <div className="p-8 border-2 border-zinc-900 rounded-3xl max-w-4xl mx-auto my-4 text-zinc-900 font-sans bg-white">
      {/* Header */}
      <div className="flex justify-between items-start mb-8 border-b-2 border-zinc-900 pb-6">
        <div className="space-y-1 text-left">
          <h1 className="text-3xl font-black uppercase tracking-tighter text-zinc-900">
            TOAN STORE
          </h1>
          <p className="text-xs font-bold text-zinc-600 italic">
            Hệ thống Quản lý Chuỗi Cung ứng & Kho hàng
          </p>
          <div className="text-xs text-zinc-600 font-medium space-y-0.5 mt-2">
            <p>Địa chỉ kho: TTN14 Xuân Thới Sơn, Hóc Môn, TP. Hồ Chí Minh</p>
            <p>Hotline: 0869.426.904 | Email: info@toanstore.com</p>
          </div>
        </div>
        <div className="text-right space-y-1">
          <div className="bg-zinc-900 text-white px-4 py-1 text-xs font-black rounded-lg inline-block uppercase mb-2">
            {copyLabel}
          </div>
          <h2 className="text-2xl font-black uppercase tracking-wide text-zinc-900">
            PHIẾU NHẬP KHO
          </h2>
          <p className="text-sm font-bold text-zinc-600">Mã đơn: #{po.poNumber}</p>
          <p className="text-xs font-medium text-zinc-500">
            Ngày lập: {formatDateTime(po.createdAt)}
          </p>
        </div>
      </div>

      {/* Supplier & Delivery Info */}
      <div className="grid grid-cols-2 gap-8 mb-8 p-6 bg-zinc-50 rounded-2xl border border-zinc-200 text-left">
        <div className="space-y-1.5">
          <p className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">
            Thông tin Nhà Cung Cấp
          </p>
          <p className="text-base font-black text-zinc-900">{po.supplierName}</p>
          <p className="text-xs font-bold text-zinc-600">Mã NCC: {po.supplierCode}</p>
          {po.supplierPhone && (
            <p className="text-xs font-medium text-zinc-600">Điện thoại: {po.supplierPhone}</p>
          )}
          {po.supplierEmail && (
            <p className="text-xs font-medium text-zinc-600">Email: {po.supplierEmail}</p>
          )}
          {po.supplierAddress && (
            <p className="text-xs font-medium text-zinc-600">Địa chỉ: {po.supplierAddress}</p>
          )}
        </div>
        <div className="space-y-1.5 border-l border-zinc-200 pl-6">
          <p className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">
            Thông tin Giao hàng & Nhập kho
          </p>
          <p className="text-xs font-bold text-zinc-800">
            Địa điểm nhận hàng: Kho Trung tâm TOAN Store (Kho 1)
          </p>
          {po.expectedDelivery && (
            <p className="text-xs font-medium text-zinc-600">
              Dự kiến giao hàng: {formatDateTime(po.expectedDelivery)}
            </p>
          )}
          {po.receivedAt && (
            <p className="text-xs font-bold text-emerald-700">
              Thực tế nhập kho: {formatDateTime(po.receivedAt)}
            </p>
          )}
          {po.notes && (
            <p className="text-xs italic text-zinc-600 mt-2">
              <span className="font-bold">Ghi chú:</span> {po.notes}
            </p>
          )}
        </div>
      </div>

      {/* Products Table */}
      <table className="w-full mb-8 border-collapse">
        <thead>
          <tr className="border-b-2 border-zinc-900 text-left">
            <th className="pb-3 text-[11px] font-black uppercase tracking-widest text-zinc-500 w-12 text-center">
              STT
            </th>
            <th className="pb-3 text-[11px] font-black uppercase tracking-widest text-zinc-500 text-left">
              Tên Sản Phẩm / Mã SKU
            </th>
            <th className="pb-3 text-center text-[11px] font-black uppercase tracking-widest text-zinc-500 w-20">
              Size
            </th>
            <th className="pb-3 text-center text-[11px] font-black uppercase tracking-widest text-zinc-500 w-24">
              SL Đặt
            </th>
            <th className="pb-3 text-right text-[11px] font-black uppercase tracking-widest text-zinc-500">
              Đơn Giá Nhập
            </th>
            <th className="pb-3 text-right text-[11px] font-black uppercase tracking-widest text-zinc-500">
              Thành Tiền
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-200">
          {po.items.map((item, index) => (
            <tr key={item.id} className="text-sm font-bold">
              <td className="py-3 text-center text-zinc-500 font-medium">{index + 1}</td>
              <td className="py-3 text-left">
                <p className="font-black text-zinc-900">{item.productName}</p>
                <p className="text-[10px] text-zinc-500 font-mono">SKU: {item.sku}</p>
              </td>
              <td className="py-3 text-center font-medium">{item.size}</td>
              <td className="py-3 text-center font-black text-zinc-900">x{item.quantity}</td>
              <td className="py-3 text-right text-zinc-700">{formatCurrency(item.unitCost)}</td>
              <td className="py-3 text-right font-black text-zinc-900">
                {formatCurrency(item.totalPrice)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Financial Breakdown */}
      <div className="flex justify-between items-center pt-6 border-t-2 border-zinc-900">
        <div className="text-left text-xs font-bold text-zinc-600">
          Tổng số lượng mặt hàng:{' '}
          <span className="font-black text-zinc-900">{po.items.length} loại</span> ({totalQty} sản
          phẩm)
        </div>
        <div className="text-right space-y-1">
          <span className="text-xs font-bold text-zinc-500 uppercase tracking-widest mr-4">
            TỔNG GIÁ TRỊ NHẬP KHO:
          </span>
          <span className="text-2xl font-black text-zinc-900">
            {formatCurrency(Number(po.totalAmount))}
          </span>
        </div>
      </div>

      {/* Signatures */}
      <div className="mt-16 grid grid-cols-3 gap-6 text-center">
        <div className="space-y-16">
          <div>
            <p className="text-xs font-black uppercase text-zinc-900">NGƯỜI LẬP ĐƠN</p>
            <p className="text-[10px] text-zinc-400 font-medium">(Ký & ghi rõ họ tên)</p>
          </div>
          <div className="h-0.5 w-32 bg-zinc-300 mx-auto" />
        </div>
        <div className="space-y-16">
          <div>
            <p className="text-xs font-black uppercase text-zinc-900">THỦ KHO XÁC NHẬN</p>
            <p className="text-[10px] text-zinc-400 font-medium">(Ký & ghi rõ họ tên)</p>
          </div>
          <div className="h-0.5 w-32 bg-zinc-300 mx-auto" />
        </div>
        <div className="space-y-16">
          <div>
            <p className="text-xs font-black uppercase text-zinc-900">ĐẠI DIỆN NHÀ CUNG CẤP</p>
            <p className="text-[10px] text-zinc-400 font-medium">(Ký & ghi rõ họ tên)</p>
          </div>
          <div className="h-0.5 w-32 bg-zinc-300 mx-auto" />
        </div>
      </div>
    </div>
  );
}
