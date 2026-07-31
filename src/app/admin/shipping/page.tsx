'use client';

import { useEffect, useState } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import AuditLogModal from '@/components/admin/AuditLogModal';
import {
  Truck,
  Plus,
  Edit3,
  Trash2,
  History,
  CheckCircle2,
  XCircle,
  ShieldCheck,
  RefreshCw,
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useLanguage } from '@/contexts/LanguageContext';

interface Carrier {
  id: number;
  name: string;
  code: string;
  baseFee: number;
  freeShippingThreshold?: number;
  estimatedDays?: string;
  isActive: number;
  createdAt: string;
}

export default function ShippingPage() {
  const { t: globalT } = useLanguage();
  const t = globalT.admin.shipping;

  const [list, setList] = useState<Carrier[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState<Carrier | null>(null);

  // Audit Log state
  const [auditOpen, setAuditOpen] = useState(false);
  const [auditTarget, setAuditTarget] = useState<{ id: number; name: string }>({ id: 0, name: '' });

  // Form state
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [baseFee, setBaseFee] = useState(30000);
  const [freeShippingThreshold, setFreeShippingThreshold] = useState(1000000);
  const [estimatedDays, setEstimatedDays] = useState('2-4 ngày');
  const [isActive, setIsActive] = useState(true);

  useEffect(() => {
    fetchList();
  }, []);

  const fetchList = async () => {
    setLoading(true);
    setRefreshing(true);
    try {
      const res = await fetch('/api/admin/shipping/carriers', { cache: 'no-store' });
      const data = await res.json();
      if (data.success) setList(data.data || []);
    } catch (err) {
      toast.error(t.toastFetchFail);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleOpenCreate = () => {
    setEditingItem(null);
    setName('');
    setCode('');
    setBaseFee(30000);
    setFreeShippingThreshold(1000000);
    setEstimatedDays('2-3 ngày');
    setIsActive(true);
    setShowModal(true);
  };

  const handleOpenEdit = (item: Carrier) => {
    setEditingItem(item);
    setName(item.name);
    setCode(item.code);
    setBaseFee(Number(item.baseFee));
    setFreeShippingThreshold(Number(item.freeShippingThreshold || 0));
    setEstimatedDays(item.estimatedDays || '2-4 ngày');
    setIsActive(Boolean(item.isActive));
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!name.trim() || !code.trim()) {
      toast.error(t.toastRequireFields);
      return;
    }
    try {
      const res = await fetch('/api/admin/shipping/carriers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingItem?.id,
          name,
          code,
          baseFee,
          freeShippingThreshold,
          estimatedDays,
          isActive,
        }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success(editingItem ? t.toastUpdateSuccess : t.toastAddSuccess);
        setShowModal(false);
        fetchList();
      } else {
        toast.error(data.message || t.toastSaveFail);
      }
    } catch (err) {
      toast.error(t.toastServerErr);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm(t.toastDeleteConfirm)) return;
    try {
      const res = await fetch(`/api/admin/shipping/carriers?id=${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        toast.success(t.toastDeleteSuccess);
        fetchList();
      } else {
        toast.error(data.message || t.toastDeleteFail);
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
            <div className="p-3 bg-sky-600 text-white rounded-xl shadow-md shadow-sky-600/20">
              <Truck className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-xl font-bold text-zinc-900">{t.title}</h1>
                <button
                  onClick={() => fetchList()}
                  disabled={refreshing}
                  className="flex items-center gap-2 px-4 py-2 bg-zinc-900 hover:bg-zinc-700 text-white rounded-xl transition-all font-semibold text-sm disabled:opacity-50"
                >
                  <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
                  Làm mới
                </button>
              </div>
              <p className="text-xs text-zinc-500 mt-0.5">{t.subtitle}</p>
            </div>
          </div>
          <button
            onClick={handleOpenCreate}
            className="flex items-center justify-center gap-2 px-4 py-2.5 bg-black text-white rounded-xl hover:bg-zinc-800 transition-all font-medium text-sm shadow-sm"
          >
            <Plus className="w-4 h-4" /> {t.addCarrier}
          </button>
        </div>

        {/* Carrier Cards Grid */}
        <div className="bg-white rounded-2xl border border-zinc-100 shadow-sm overflow-hidden">
          {loading ? (
            <div className="flex justify-center items-center h-48">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-black" />
            </div>
          ) : list.length === 0 ? (
            <div className="text-center py-16 text-zinc-400 italic text-sm">{t.noData}</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 p-6">
              {list.map((item) => (
                <div
                  key={item.id}
                  className="border border-zinc-200 rounded-2xl p-5 hover:shadow-md transition-all bg-zinc-50/50 flex flex-col justify-between space-y-4"
                >
                  <div>
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 font-mono">
                          {item.code}
                        </span>
                        <h3 className="text-lg font-black text-zinc-900 mt-0.5">{item.name}</h3>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                          item.isActive
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                            : 'bg-zinc-200 text-zinc-600'
                        }`}
                      >
                        {item.isActive ? t.statusActive : t.statusInactive}
                      </span>
                    </div>

                    <div className="space-y-2 text-xs border-t border-zinc-200/60 pt-3">
                      <div className="flex justify-between">
                        <span className="text-zinc-500 font-medium">{t.labelBaseFee}</span>
                        <span className="font-bold text-zinc-900">
                          {formatCurrency(Number(item.baseFee))}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-zinc-500 font-medium">{t.labelFreeship}</span>
                        <span className="font-bold text-emerald-600">
                          {item.freeShippingThreshold
                            ? formatCurrency(Number(item.freeShippingThreshold))
                            : t.notApplied}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-zinc-500 font-medium">{t.labelEstimatedDays}</span>
                        <span className="font-semibold text-sky-700 bg-sky-50 px-2 py-0.5 rounded">
                          {item.estimatedDays || '2-4 days'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-zinc-200/60">
                    <button
                      onClick={() => {
                        setAuditTarget({ id: item.id, name: item.name });
                        setAuditOpen(true);
                      }}
                      className="p-2 bg-indigo-50 text-indigo-600 border border-indigo-100 rounded-xl hover:bg-indigo-100 transition-all"
                      title={t.historyTooltip}
                    >
                      <History className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleOpenEdit(item)}
                      className="p-2 bg-blue-50 text-blue-600 border border-blue-100 rounded-xl hover:bg-blue-100 transition-all"
                      title={t.editTooltip}
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(item.id)}
                      className="p-2 bg-rose-50 text-rose-600 border border-rose-100 rounded-xl hover:bg-rose-100 transition-all"
                      title={t.deleteTooltip}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Modal Create/Edit Carrier */}
        {showModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
            <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 space-y-4">
              <h2 className="text-lg font-bold text-zinc-900 border-b pb-3">
                {editingItem ? t.modalEdit : t.modalAdd}
              </h2>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-zinc-600 mb-1">
                    {t.modalCode}
                  </label>
                  <input
                    type="text"
                    value={code}
                    onChange={(e) => setCode(e.target.value.toUpperCase())}
                    className="w-full text-sm border border-zinc-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-black/10 font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-zinc-600 mb-1">
                    {t.modalStatus}
                  </label>
                  <select
                    value={isActive ? '1' : '0'}
                    onChange={(e) => setIsActive(e.target.value === '1')}
                    className="w-full text-sm border border-zinc-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-black/10"
                  >
                    <option value="1">{t.statusOn}</option>
                    <option value="0">{t.statusOff}</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-zinc-600 mb-1">
                  {t.modalName}
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t.modalNamePlaceholder}
                  className="w-full text-sm border border-zinc-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-black/10 font-medium"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-zinc-600 mb-1">
                    {t.modalBaseFee}
                  </label>
                  <input
                    type="number"
                    value={baseFee}
                    onChange={(e) => setBaseFee(Number(e.target.value))}
                    className="w-full text-sm border border-zinc-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-black/10 font-bold text-zinc-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-zinc-600 mb-1">
                    {t.modalFreeship}
                  </label>
                  <input
                    type="number"
                    value={freeShippingThreshold}
                    onChange={(e) => setFreeShippingThreshold(Number(e.target.value))}
                    className="w-full text-sm border border-zinc-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-black/10 font-bold text-emerald-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-zinc-600 mb-1">
                  {t.modalEstDays}
                </label>
                <input
                  type="text"
                  value={estimatedDays}
                  onChange={(e) => setEstimatedDays(e.target.value)}
                  placeholder={t.modalEstDaysPlaceholder}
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
                  onClick={handleSave}
                  className="px-5 py-2 bg-black text-white rounded-xl text-xs font-bold hover:bg-zinc-800"
                >
                  {t.btnSave}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Audit Log Modal */}
        <AuditLogModal
          isOpen={auditOpen}
          onClose={() => setAuditOpen(false)}
          entityType="shipping_carrier"
          entityId={auditTarget.id}
          title={auditTarget.name}
        />
      </div>
    </AdminLayout>
  );
}
