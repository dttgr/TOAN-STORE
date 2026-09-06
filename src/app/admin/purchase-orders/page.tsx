'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import AdminLayout from '@/components/admin/AdminLayout';
import AuditLogModal from '@/components/admin/AuditLogModal';
import {
  ShoppingBag,
  Plus,
  History,
  CheckCircle,
  PackageCheck,
  Clock,
  FileText,
  X,
  RefreshCw,
  Eye,
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useLanguage } from '@/contexts/LanguageContext';
import { formatDate } from '@/lib/utils/date-utils';

interface PurchaseOrder {
  id: number;
  poNumber: string;
  supplierId: number;
  supplierName: string;
  status: 'draft' | 'sent' | 'shipping' | 'received' | 'cancelled';
  totalAmount: number;
  expectedDelivery?: string;
  receivedAt?: string;
  notes?: string;
  createdAt: string;
}

export default function PurchaseOrdersPage() {
  const { t: globalT } = useLanguage();
  const t = globalT.admin.purchaseOrders;

  const [list, setList] = useState<PurchaseOrder[]>([]);
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [productsList, setProductsList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showModal, setShowModal] = useState(false);

  // Audit Log state
  const [auditOpen, setAuditOpen] = useState(false);
  const [auditTarget, setAuditTarget] = useState<{ id: number; name: string }>({ id: 0, name: '' });

  // Form state
  const [supplierId, setSupplierId] = useState('');
  const [expectedDelivery, setExpectedDelivery] = useState('');
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState<
    Array<{ productVariantId: string; quantity: number; unitCost: number }>
  >([]);

  useEffect(() => {
    fetchList();
    fetchSuppliers();
    fetchInventoryVariants();
  }, []);

  const fetchList = async () => {
    setLoading(true);
    setRefreshing(true);
    try {
      const res = await fetch(`/api/admin/purchase-orders?t=${Date.now()}`, { cache: 'no-store' });
      const data = await res.json();
      if (data.success) setList(data.data || []);
    } catch (err) {
      toast.error(t.toastFetchFail);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const fetchSuppliers = async () => {
    try {
      const res = await fetch(`/api/admin/suppliers?t=${Date.now()}`, { cache: 'no-store' });
      const data = await res.json();
      if (data.success) setSuppliers(data.data || []);
    } catch (_) {}
  };

  const fetchInventoryVariants = async () => {
    try {
      const res = await fetch(`/api/admin/inventory?t=${Date.now()}`, { cache: 'no-store' });
      const data = await res.json();
      if (data.success) setProductsList(data.data || []);
    } catch (_) {}
  };

  const handleOpenCreate = () => {
    setSupplierId(suppliers[0]?.id ? String(suppliers[0].id) : '');
    setNotes('');
    setItems([
      {
        productVariantId: productsList[0]?.id ? String(productsList[0].id) : '',
        quantity: 10,
        unitCost: 1500000,
      },
    ]);
    setShowModal(true);
  };

  const handleAddItem = () => {
    const defaultVariant = productsList[0]?.id ? String(productsList[0].id) : '';
    setItems([...items, { productVariantId: defaultVariant, quantity: 10, unitCost: 1000000 }]);
  };

  const handleRemoveItem = (idx: number) => {
    setItems(items.filter((_, i) => i !== idx));
  };

  const handleItemChange = (idx: number, field: string, val: any) => {
    const updated = [...items];
    (updated[idx] as any)[field] = val;
    setItems(updated);
  };

  const handleSavePO = async () => {
    if (!supplierId) {
      toast.error(t.toastSelectSupplier);
      return;
    }
    if (items.length === 0) {
      toast.error(t.toastAddProduct);
      return;
    }

    try {
      const res = await fetch('/api/admin/purchase-orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          supplierId,
          notes,
          items,
        }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success(t.toastCreateSuccess);
        setShowModal(false);
        fetchList();
      } else {
        toast.error(data.message || t.toastCreateFail);
      }
    } catch (err) {
      toast.error(t.toastConnectFail);
    }
  };

  const handleUpdateStatus = async (id: number, status: string) => {
    const isReceive = status === 'received';
    const msg = isReceive ? t.confirmReceive : t.confirmStatusChange.replace('{status}', status);

    if (!confirm(msg)) return;

    try {
      const res = await fetch('/api/admin/purchase-orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success(isReceive ? t.toastReceiveSuccess : t.toastStatusUpdateSuccess);
        fetchList();
      } else {
        toast.error(data.message || t.toastUpdateFail);
      }
    } catch (err) {
      toast.error(t.toastServerErr);
    }
  };

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-zinc-100 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-black text-white rounded-xl">
              <ShoppingBag className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-zinc-900">{t.title}</h1>
              <p className="text-xs text-zinc-500 mt-0.5">{t.subtitle}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                fetchList();
                fetchSuppliers();
                fetchInventoryVariants();
              }}
              disabled={refreshing}
              className="px-4 py-2.5 bg-white text-zinc-700 border border-zinc-200 rounded-xl hover:bg-zinc-50 transition-all font-semibold text-sm flex items-center gap-2 shadow-sm disabled:opacity-50"
              title="Làm mới dữ liệu"
            >
              <RefreshCw className={`w-4 h-4 text-zinc-500 ${refreshing ? 'animate-spin' : ''}`} />
              Làm mới
            </button>
            <button
              onClick={handleOpenCreate}
              className="flex items-center justify-center gap-2 px-4 py-2.5 bg-black text-white rounded-xl hover:bg-zinc-800 transition-all font-medium text-sm shadow-sm"
            >
              <Plus className="w-4 h-4" /> {t.createPo}
            </button>
          </div>
        </div>

        {/* PO List */}
        <div className="bg-white rounded-2xl border border-zinc-100 shadow-sm overflow-hidden">
          {loading ? (
            <div className="flex justify-center items-center h-48">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-black" />
            </div>
          ) : list.length === 0 ? (
            <div className="text-center py-16 text-zinc-400 italic text-sm">{t.noData}</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-zinc-50 border-b border-zinc-100 text-xs font-bold text-zinc-500 uppercase tracking-wider">
                  <tr>
                    <th className="p-4">{t.colPoNumberDate}</th>
                    <th className="p-4">{t.colSupplier}</th>
                    <th className="p-4">{t.colTotal}</th>
                    <th className="p-4">{t.colStatus}</th>
                    <th className="p-4 text-right">{t.colActions}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {list.map((item) => (
                    <tr key={item.id} className="hover:bg-zinc-50/60 transition-colors">
                      <td className="p-4">
                        <span className="font-mono font-bold text-zinc-900 text-sm block">
                          {item.poNumber}
                        </span>
                        <span className="text-[11px] text-zinc-400">
                          {formatDate(item.createdAt)}
                        </span>
                      </td>
                      <td className="p-4 font-bold text-zinc-800">
                        {item.supplierName || `Supplier #${item.supplierId}`}
                      </td>
                      <td className="p-4 font-black text-emerald-600">
                        {formatCurrency(Number(item.totalAmount))}
                      </td>
                      <td className="p-4">
                        {item.status === 'cancelled' ? (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200">
                            <X className="w-3.5 h-3.5" /> {t.statusCancelled}
                          </span>
                        ) : (
                          <div className="space-y-2 min-w-[280px]">
                            {/* Visual Timeline Stepper Matching Customer Orders Style */}
                            <div className="relative flex items-center justify-between px-1">
                              {/* Background Connecting Line */}
                              <div className="absolute left-2 right-2 top-1/2 -translate-y-1/2 h-0.5 bg-zinc-200 -z-0" />
                              {/* Progress Active Line */}
                              <div
                                className="absolute left-2 top-1/2 -translate-y-1/2 h-0.5 bg-zinc-900 transition-all duration-500 -z-0"
                                style={{
                                  width:
                                    item.status === 'received'
                                      ? 'calc(100% - 16px)'
                                      : item.status === 'shipping'
                                        ? '66%'
                                        : item.status === 'sent'
                                          ? '33%'
                                          : '0%',
                                }}
                              />

                              {/* Step 1: Draft / Nháp */}
                              <div className="relative z-10 flex flex-col items-center">
                                <div className="w-5 h-5 rounded-full bg-zinc-900 text-white flex items-center justify-center text-[10px] font-bold ring-2 ring-white">
                                  ✓
                                </div>
                                <span className="text-[10px] font-bold text-zinc-900 mt-1">
                                  Nháp
                                </span>
                              </div>

                              {/* Step 2: Sent / Đã gửi */}
                              <div className="relative z-10 flex flex-col items-center">
                                <div
                                  className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ring-2 ring-white transition-colors ${
                                    ['sent', 'shipping', 'received'].includes(item.status)
                                      ? 'bg-zinc-900 text-white'
                                      : 'bg-zinc-100 text-zinc-400 border border-zinc-300'
                                  }`}
                                >
                                  {['sent', 'shipping', 'received'].includes(item.status)
                                    ? '✓'
                                    : '2'}
                                </div>
                                <span
                                  className={`text-[10px] font-bold mt-1 ${
                                    ['sent', 'shipping', 'received'].includes(item.status)
                                      ? 'text-zinc-900'
                                      : 'text-zinc-400'
                                  }`}
                                >
                                  Đã gửi
                                </span>
                              </div>

                              {/* Step 3: Shipping / Vận chuyển */}
                              <div className="relative z-10 flex flex-col items-center">
                                <div
                                  className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ring-2 ring-white transition-colors ${
                                    ['shipping', 'received'].includes(item.status)
                                      ? 'bg-zinc-900 text-white'
                                      : 'bg-zinc-100 text-zinc-400 border border-zinc-300'
                                  }`}
                                >
                                  {['shipping', 'received'].includes(item.status) ? '✓' : '3'}
                                </div>
                                <span
                                  className={`text-[10px] font-bold mt-1 ${
                                    ['shipping', 'received'].includes(item.status)
                                      ? 'text-zinc-900'
                                      : 'text-zinc-400'
                                  }`}
                                >
                                  Vận chuyển
                                </span>
                              </div>

                              {/* Step 4: Received / Nhập kho */}
                              <div className="relative z-10 flex flex-col items-center">
                                <div
                                  className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ring-2 ring-white transition-colors ${
                                    item.status === 'received'
                                      ? 'bg-emerald-600 text-white'
                                      : 'bg-zinc-100 text-zinc-400 border border-zinc-300'
                                  }`}
                                >
                                  {item.status === 'received' ? '✓' : '4'}
                                </div>
                                <span
                                  className={`text-[10px] font-bold mt-1 ${
                                    item.status === 'received'
                                      ? 'text-emerald-600'
                                      : 'text-zinc-400'
                                  }`}
                                >
                                  Nhập kho
                                </span>
                              </div>
                            </div>
                          </div>
                        )}
                      </td>
                      <td className="p-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <Link
                            href={`/admin/purchase-orders/${item.id}`}
                            className="p-1.5 bg-zinc-100 text-zinc-700 hover:bg-zinc-200 border border-zinc-200 rounded-lg transition-all font-bold"
                            title="Xem chi tiết đơn nhập hàng"
                          >
                            <Eye className="w-4 h-4" />
                          </Link>
                          {item.status === 'draft' && (
                            <button
                              onClick={() => handleUpdateStatus(item.id, 'sent')}
                              className="px-2.5 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-lg text-xs font-bold transition-all"
                            >
                              Gửi NCC &rarr;
                            </button>
                          )}
                          {item.status === 'sent' && (
                            <button
                              onClick={() => handleUpdateStatus(item.id, 'shipping')}
                              className="px-2.5 py-1 bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 rounded-lg text-xs font-bold transition-all"
                            >
                              Vận chuyển &rarr;
                            </button>
                          )}
                          {(item.status === 'shipping' ||
                            item.status === 'sent' ||
                            item.status === 'draft') && (
                            <button
                              onClick={() => handleUpdateStatus(item.id, 'received')}
                              className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold shadow-sm flex items-center gap-1 transition-all"
                            >
                              <PackageCheck className="w-3.5 h-3.5" /> {t.btnReceive}
                            </button>
                          )}
                          <button
                            onClick={() => {
                              setAuditTarget({ id: item.id, name: item.poNumber });
                              setAuditOpen(true);
                            }}
                            className="p-1.5 bg-indigo-50 text-indigo-600 border border-indigo-100 rounded-lg hover:bg-indigo-100 transition-all"
                            title={t.historyTooltip}
                          >
                            <History className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Modal Create PO */}
        {showModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
            <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-center border-b pb-3">
                <h2 className="text-lg font-bold text-zinc-900">{t.modalCreateTitle}</h2>
                <button
                  onClick={() => setShowModal(false)}
                  className="text-zinc-400 hover:text-zinc-600"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-zinc-600 mb-1">
                  {t.modalSelectSupplier}
                </label>
                <select
                  value={supplierId}
                  onChange={(e) => setSupplierId(e.target.value)}
                  className="w-full text-sm border border-zinc-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-black/10 font-medium"
                >
                  {suppliers.map((sup) => (
                    <option key={sup.id} value={sup.id}>
                      {sup.name} ({sup.code})
                    </option>
                  ))}
                </select>
              </div>

              {/* Items Table */}
              <div>
                <div className="flex justify-between items-center mb-2">
                  <label className="block text-xs font-bold uppercase text-zinc-600">
                    {t.modalProductList}
                  </label>
                  <button
                    onClick={handleAddItem}
                    className="text-xs text-blue-600 hover:text-blue-800 font-bold flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" /> {t.modalAddRow}
                  </button>
                </div>

                <div className="border border-zinc-200 rounded-xl overflow-hidden text-xs">
                  <table className="w-full text-left">
                    <thead className="bg-zinc-100 font-bold text-zinc-700 border-b border-zinc-200">
                      <tr>
                        <th className="p-2.5">{t.tableProductVariant}</th>
                        <th className="p-2.5 w-24">{t.tableQuantity}</th>
                        <th className="p-2.5 w-32">{t.tableUnitCost}</th>
                        <th className="p-2.5 w-10"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100">
                      {items.map((it, idx) => (
                        <tr key={idx}>
                          <td className="p-2">
                            <select
                              value={it.productVariantId}
                              onChange={(e) =>
                                handleItemChange(idx, 'productVariantId', e.target.value)
                              }
                              className="w-full text-xs border border-zinc-200 rounded-lg p-1.5 font-medium"
                            >
                              {productsList.map((p) => (
                                <option key={p.id} value={p.id}>
                                  {p.product_name} — Size {p.size} (Tồn hiện tại: {p.quantity})
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="p-2">
                            <input
                              type="number"
                              value={it.quantity}
                              onChange={(e) =>
                                handleItemChange(idx, 'quantity', Number(e.target.value))
                              }
                              className="w-full text-center border border-zinc-200 rounded-lg p-1.5 font-bold"
                            />
                          </td>
                          <td className="p-2">
                            <input
                              type="number"
                              value={it.unitCost}
                              onChange={(e) =>
                                handleItemChange(idx, 'unitCost', Number(e.target.value))
                              }
                              className="w-full text-right border border-zinc-200 rounded-lg p-1.5 font-bold text-emerald-600"
                            />
                          </td>
                          <td className="p-2">
                            <button
                              onClick={() => handleRemoveItem(idx)}
                              className="text-rose-500 hover:text-rose-700 p-1"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-zinc-600 mb-1">
                  {t.modalNotes}
                </label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={2}
                  placeholder={t.modalNotesPlaceholder}
                  className="w-full text-sm border border-zinc-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-black/10"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t">
                <button
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 border border-zinc-200 rounded-xl text-xs font-medium hover:bg-zinc-50"
                >
                  {t.btnCancel}
                </button>
                <button
                  onClick={handleSavePO}
                  className="px-5 py-2 bg-black text-white rounded-xl text-xs font-bold hover:bg-zinc-800"
                >
                  {t.btnConfirm}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Audit Log Modal */}
        <AuditLogModal
          isOpen={auditOpen}
          onClose={() => setAuditOpen(false)}
          entityType="purchase_order"
          entityId={auditTarget.id}
          title={auditTarget.name}
        />
      </div>
    </AdminLayout>
  );
}
