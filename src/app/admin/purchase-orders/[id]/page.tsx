'use client';

import { useEffect, useState, use } from 'react';
import Link from 'next/link';
import AdminLayout from '@/components/admin/AdminLayout';
import { formatDateTime, formatCurrency } from '@/lib/utils/date-utils';
import { toast } from 'react-hot-toast';
import {
  Printer,
  PackageCheck,
  Truck,
  Clock,
  Check,
  ChevronLeft,
  Mail,
  Phone,
  MapPin,
  History,
  Building2,
  FileText,
  X,
} from 'lucide-react';
import AuditLogModal from '@/components/admin/AuditLogModal';
import PrintablePurchaseOrder from '@/components/admin/PrintablePurchaseOrder';
import { format } from 'date-fns';
import { vi, enUS } from 'date-fns/locale';
import { useLanguage } from '@/contexts/LanguageContext';

interface POItem {
  id: number;
  productVariantId: number;
  productName: string;
  sku: string;
  size: string;
  color?: string;
  quantity: number;
  unitCost: number;
  totalPrice: number;
  receivedQuantity: number;
}

interface PODetail {
  id: number;
  poNumber: string;
  supplierId: number;
  supplierName: string;
  supplierCode: string;
  supplierPhone?: string;
  supplierEmail?: string;
  supplierAddress?: string;
  status: 'draft' | 'sent' | 'shipping' | 'received' | 'cancelled';
  totalAmount: number;
  expectedDelivery?: string | null;
  receivedAt?: string | null;
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
  items: POItem[];
}

export default function PurchaseOrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { language } = useLanguage();
  const isEn = language === 'en';

  const [po, setPo] = useState<PODetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [auditOpen, setAuditOpen] = useState(false);

  useEffect(() => {
    fetchPODetail();
  }, [id]);

  const fetchPODetail = async () => {
    try {
      const res = await fetch(`/api/admin/purchase-orders/${id}`);
      const data = await res.json();
      if (data.success) {
        setPo(data.data);
      } else {
        toast.error(data.message || 'Không tìm thấy đơn nhập hàng');
      }
    } catch (err) {
      console.error('Error fetching PO detail:', err);
      toast.error('Lỗi khi tải chi tiết đơn nhập hàng');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateStatus = async (newStatus: string) => {
    if (!po) return;
    setUpdating(true);
    try {
      const res = await fetch('/api/admin/purchase-orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: po.id, status: newStatus }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success(data.message || 'Cập nhật trạng thái thành công');
        fetchPODetail();
      } else {
        toast.error(data.message || 'Lỗi cập nhật');
      }
    } catch (err) {
      toast.error('Lỗi server nội bộ');
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center h-screen">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-zinc-900" />
        </div>
      </AdminLayout>
    );
  }

  if (!po) {
    return (
      <AdminLayout>
        <div className="p-8 text-center">
          <h2 className="text-2xl font-bold">Không tìm thấy Đơn nhập hàng</h2>
          <Link
            href="/admin/purchase-orders"
            className="text-zinc-600 hover:underline mt-4 inline-block font-bold"
          >
            &larr; Quay lại danh sách Đơn nhập hàng
          </Link>
        </div>
      </AdminLayout>
    );
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'draft':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'sent':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'shipping':
        return 'bg-sky-50 text-sky-700 border-sky-200';
      case 'received':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'cancelled':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      default:
        return 'bg-zinc-100 text-zinc-600 border-zinc-200';
    }
  };

  const steps = [
    {
      id: 'draft',
      label: isEn ? 'Draft' : 'Nháp',
      icon: Clock,
      date: po.createdAt,
      isActive: true,
    },
    {
      id: 'sent',
      label: isEn ? 'Sent Supplier' : 'Đã gửi NCC',
      icon: Check,
      date: ['sent', 'shipping', 'received'].includes(po.status) ? po.updatedAt : null,
      isActive: ['sent', 'shipping', 'received'].includes(po.status),
    },
    {
      id: 'shipping',
      label: isEn ? 'Shipping' : 'Vận chuyển',
      icon: Truck,
      date: ['shipping', 'received'].includes(po.status)
        ? po.expectedDelivery || po.updatedAt
        : null,
      isActive: ['shipping', 'received'].includes(po.status),
    },
    {
      id: 'received',
      label: isEn ? 'Restocked' : 'Đã nhập kho',
      icon: PackageCheck,
      date: po.status === 'received' ? po.receivedAt || po.updatedAt : null,
      isActive: po.status === 'received',
    },
  ];

  return (
    <AdminLayout>
      <div className="space-y-6 pb-24 print:hidden">
        {/* Header Card */}
        <div className="bg-white rounded-3xl p-6 shadow-sm border border-zinc-100 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div className="flex items-center gap-4">
            <Link
              href="/admin/purchase-orders"
              className="p-2.5 bg-zinc-50 hover:bg-zinc-100 border border-zinc-200 rounded-2xl transition-colors text-zinc-700 shrink-0"
            >
              <ChevronLeft className="w-5 h-5" />
            </Link>
            <div>
              <div className="flex items-center gap-3 flex-wrap">
                <h1 className="text-xl sm:text-2xl font-black text-zinc-900 tracking-tight">
                  Đơn nhập kho #{po.poNumber}
                </h1>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider border ${getStatusColor(po.status)}`}
                >
                  {po.status === 'draft' && 'Nháp'}
                  {po.status === 'sent' && 'Đã gửi NCC'}
                  {po.status === 'shipping' && 'Đang vận chuyển'}
                  {po.status === 'received' && 'Đã nhập kho'}
                  {po.status === 'cancelled' && 'Đã hủy'}
                </span>
              </div>
              <p className="text-xs font-medium text-zinc-400 mt-1">
                Ngày tạo: {formatDateTime(po.createdAt)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap w-full md:w-auto justify-start md:justify-end pt-2 md:pt-0 border-t md:border-t-0 border-zinc-100">
            {po.status === 'draft' && (
              <button
                onClick={() => handleUpdateStatus('sent')}
                disabled={updating}
                className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-all font-bold text-xs shadow-md disabled:opacity-50"
              >
                <Check className="w-4 h-4" />
                Gửi NCC &rarr;
              </button>
            )}

            {po.status === 'sent' && (
              <button
                onClick={() => handleUpdateStatus('shipping')}
                disabled={updating}
                className="flex items-center gap-2 px-4 py-2.5 bg-sky-600 text-white rounded-xl hover:bg-sky-700 transition-all font-bold text-xs shadow-md disabled:opacity-50"
              >
                <Truck className="w-4 h-4" />
                Đang vận chuyển &rarr;
              </button>
            )}

            {po.status !== 'received' && po.status !== 'cancelled' && (
              <button
                onClick={() => handleUpdateStatus('received')}
                disabled={updating}
                className="flex items-center gap-2 px-4 py-2.5 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 transition-all font-bold text-xs shadow-md disabled:opacity-50"
              >
                <PackageCheck className="w-4 h-4" />
                Xác nhận Nhập kho
              </button>
            )}

            <button
              onClick={() => window.print()}
              className="flex items-center gap-2 px-4 py-2.5 bg-white border border-zinc-200 text-zinc-900 rounded-xl hover:bg-zinc-50 transition-all font-bold text-xs shadow-xs"
            >
              <Printer className="w-4 h-4" />
              In đơn
            </button>

            <button
              onClick={() => setAuditOpen(true)}
              className="flex items-center gap-2 px-4 py-2.5 bg-white border border-zinc-200 text-zinc-900 rounded-xl hover:bg-zinc-50 transition-all font-bold text-xs shadow-xs"
            >
              <History className="w-4 h-4" />
              Lịch sử
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Info */}
          <div className="lg:col-span-2 space-y-6">
            {/* Purchase Order Tracking Stepper Card */}
            <div className="bg-white rounded-3xl p-6 shadow-sm border border-zinc-100 space-y-4">
              <h2 className="text-xl font-black text-zinc-900 px-2">Theo dõi đơn nhập kho</h2>

              {po.status === 'cancelled' ? (
                <div className="bg-rose-50 border border-rose-200 rounded-2xl p-6 text-center">
                  <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-rose-100 mb-2">
                    <X className="w-6 h-6 text-rose-600" />
                  </div>
                  <h3 className="text-lg font-bold text-rose-800">Đơn nhập hàng đã bị hủy</h3>
                </div>
              ) : (
                <div className="w-full py-4">
                  <div className="relative flex items-center justify-between w-full">
                    {/* Connecting Line */}
                    <div className="absolute left-0 top-1/2 transform -translate-y-1/2 w-full h-1 bg-zinc-200 -z-0" />
                    <div
                      className="absolute left-0 top-1/2 transform -translate-y-1/2 h-1 bg-black transition-all duration-500 -z-0"
                      style={{
                        width: `${((steps.filter((s) => s.isActive).length - 1) / (steps.length - 1)) * 100}%`,
                      }}
                    />

                    {steps.map((step) => {
                      const Icon = step.icon;
                      return (
                        <div
                          key={step.id}
                          className="relative z-10 flex flex-col items-center bg-white px-2"
                        >
                          <div
                            className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-colors duration-300 ${
                              step.isActive
                                ? 'bg-black border-black text-white'
                                : 'bg-white border-zinc-300 text-zinc-400'
                            }`}
                          >
                            <Icon size={18} />
                          </div>
                          <div className="mt-2 text-center">
                            <p
                              className={`text-xs font-bold ${
                                step.isActive ? 'text-zinc-900' : 'text-zinc-400'
                              }`}
                            >
                              {step.label}
                            </p>
                            {step.isActive && step.date && (
                              <p className="text-[10px] text-zinc-500 font-medium mt-0.5">
                                {format(new Date(step.date), 'HH:mm dd/MM', { locale: vi })}
                              </p>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Items Card */}
            <div className="bg-white rounded-3xl shadow-sm border border-zinc-100 overflow-hidden">
              <div className="px-8 py-6 border-b border-zinc-100 flex justify-between items-center">
                <h2 className="text-xl font-black text-zinc-900">Danh sách sản phẩm nhập</h2>
                <span className="text-sm font-bold text-zinc-500">
                  Tổng: {po.items.length} mặt hàng
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-zinc-100">
                  <thead className="bg-zinc-50/50">
                    <tr>
                      <th className="px-6 py-4 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                        Sản phẩm
                      </th>
                      <th className="px-6 py-4 text-center text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                        Size
                      </th>
                      <th className="px-6 py-4 text-center text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                        Số lượng
                      </th>
                      <th className="px-6 py-4 text-right text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                        Giá nhập
                      </th>
                      <th className="px-6 py-4 text-right text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                        Thành tiền
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100">
                    {po.items.map((item) => (
                      <tr key={item.id}>
                        <td className="px-6 py-4">
                          <div className="text-sm font-bold text-zinc-900">{item.productName}</div>
                          <div className="text-xs text-zinc-500 font-medium">SKU: {item.sku}</div>
                        </td>
                        <td className="px-6 py-4 text-center text-sm font-medium text-zinc-600">
                          {item.size}
                        </td>
                        <td className="px-6 py-4 text-center text-sm font-bold text-zinc-900">
                          {item.quantity}
                        </td>
                        <td className="px-6 py-4 text-right text-sm font-medium text-zinc-600">
                          {formatCurrency(item.unitCost)}
                        </td>
                        <td className="px-6 py-4 text-right text-sm font-black text-emerald-600">
                          {formatCurrency(item.totalPrice)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="p-6 bg-zinc-50/50 border-t border-zinc-100 flex justify-end">
                <div className="text-right">
                  <span className="text-xs font-bold text-zinc-500 uppercase tracking-wider mr-4">
                    Tổng giá trị đơn nhập:
                  </span>
                  <span className="text-2xl font-black text-emerald-600">
                    {formatCurrency(Number(po.totalAmount))}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Supplier Details */}
            <div className="bg-white rounded-2xl shadow-sm border border-zinc-100 p-6 space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="font-black text-zinc-900 uppercase tracking-widest text-xs">
                  Nhà cung cấp
                </h2>
                <div className="p-2 bg-zinc-100 text-zinc-600 rounded-lg">
                  <Building2 className="w-4 h-4" />
                </div>
              </div>
              <div>
                <div className="text-lg font-bold text-zinc-900">{po.supplierName}</div>
                <div className="text-xs font-bold text-zinc-400 mt-0.5">
                  Mã NCC: {po.supplierCode}
                </div>
              </div>
              <div className="pt-4 border-t border-zinc-100 space-y-3">
                {po.supplierPhone && (
                  <div className="flex items-center gap-3 text-sm text-zinc-600">
                    <Phone className="w-4 h-4 text-zinc-400" />
                    <span className="font-medium">{po.supplierPhone}</span>
                  </div>
                )}
                {po.supplierEmail && (
                  <div className="flex items-center gap-3 text-sm text-zinc-600">
                    <Mail className="w-4 h-4 text-zinc-400" />
                    <span className="font-medium">{po.supplierEmail}</span>
                  </div>
                )}
                {po.supplierAddress && (
                  <div className="flex items-start gap-3 text-sm text-zinc-600">
                    <MapPin className="w-4 h-4 text-zinc-400 mt-1" />
                    <span className="font-medium">{po.supplierAddress}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Notes Widget */}
            {po.notes && (
              <div className="bg-white rounded-2xl shadow-sm border border-zinc-100 p-6 space-y-2">
                <h2 className="font-black text-zinc-900 uppercase tracking-widest text-xs flex items-center gap-2">
                  <FileText className="w-4 h-4 text-zinc-400" /> Ghi chú đơn nhập
                </h2>
                <p className="text-sm text-zinc-600 italic leading-relaxed">{po.notes}</p>
              </div>
            )}
          </div>
        </div>

        <AuditLogModal
          isOpen={auditOpen}
          onClose={() => setAuditOpen(false)}
          entityType="purchase_order"
          entityId={String(po.id)}
          title={`Đơn nhập kho #${po.poNumber}`}
        />
      </div>

      {/* Hidden Printable Area for A4 Printing */}
      <div className="hidden print:block print-layout-root">
        <PrintablePurchaseOrder po={po} copyLabel="LIÊN 1: LƯU KHO BẢN CHÍNH" />
        <div className="page-break" style={{ pageBreakBefore: 'always', margin: '2rem 0' }} />
        <PrintablePurchaseOrder po={po} copyLabel="LIÊN 2: GỬI NHÀ CUNG CẤP" />
      </div>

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
            display: block !important;
          }
        }
      `}</style>
    </AdminLayout>
  );
}
