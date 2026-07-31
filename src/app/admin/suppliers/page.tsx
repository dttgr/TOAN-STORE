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
  X,
  Building2,
  Mail,
  Phone,
  MapPin,
  RefreshCw,
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useLanguage } from '@/contexts/LanguageContext';

interface SupplierItem {
  id: number;
  name: string;
  code: string;
  contactName?: string;
  email?: string;
  phone?: string;
  address?: string;
  status: 'active' | 'inactive';
  notes?: string;
  createdAt: string;
}

export default function SuppliersPage() {
  const { t: globalT } = useLanguage();
  const t = globalT.admin.suppliers;

  const [list, setList] = useState<SupplierItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState<SupplierItem | null>(null);

  // Audit Log state
  const [auditOpen, setAuditOpen] = useState(false);
  const [auditTarget, setAuditTarget] = useState<{ id: number; name: string }>({ id: 0, name: '' });

  // Form state
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [contactName, setContactName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [status, setStatus] = useState<'active' | 'inactive'>('active');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    fetchList();
  }, []);

  const fetchList = async () => {
    setLoading(true);
    setRefreshing(true);
    try {
      const res = await fetch(`/api/admin/suppliers?t=${Date.now()}`, { cache: 'no-store' });
      const data = await res.json();
      if (data.success) {
        setList(data.data || []);
      }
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
    setCode(`SUP_${Math.floor(100 + Math.random() * 900)}`);
    setContactName('');
    setEmail('');
    setPhone('');
    setAddress('');
    setStatus('active');
    setNotes('');
    setShowModal(true);
  };

  const handleOpenEdit = (item: SupplierItem) => {
    setEditingItem(item);
    setName(item.name);
    setCode(item.code);
    setContactName(item.contactName || '');
    setEmail(item.email || '');
    setPhone(item.phone || '');
    setAddress(item.address || '');
    setStatus(item.status);
    setNotes(item.notes || '');
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!name.trim() || !code.trim()) {
      toast.error(t.toastRequireFields);
      return;
    }
    try {
      const res = await fetch('/api/admin/suppliers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingItem?.id,
          name,
          code,
          contactName,
          email,
          phone,
          address,
          status,
          notes,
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
      const res = await fetch(`/api/admin/suppliers?id=${id}`, { method: 'DELETE' });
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

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-zinc-100 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-black text-white rounded-xl">
              <Building2 className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-zinc-900">{t.title}</h1>
              <p className="text-xs text-zinc-500 mt-0.5">{t.subtitle}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={fetchList}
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
              <Plus className="w-4 h-4" /> {t.addSupplier}
            </button>
          </div>
        </div>

        {/* List Table */}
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
                    <th className="p-4">{t.colCodeName}</th>
                    <th className="p-4">{t.colContact}</th>
                    <th className="p-4">{t.colInfo}</th>
                    <th className="p-4">{t.colStatus}</th>
                    <th className="p-4 text-right">{t.colActions}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {list.map((item) => (
                    <tr key={item.id} className="hover:bg-zinc-50/60 transition-colors">
                      <td className="p-4">
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 bg-zinc-100 text-zinc-600 rounded-md">
                          {item.code}
                        </span>
                        <h4 className="font-bold text-zinc-900 mt-1">{item.name}</h4>
                        {item.address && (
                          <p className="text-xs text-zinc-400 flex items-center gap-1 mt-0.5">
                            <MapPin className="w-3 h-3" /> {item.address}
                          </p>
                        )}
                      </td>
                      <td className="p-4 font-medium text-zinc-700">{item.contactName || '—'}</td>
                      <td className="p-4 space-y-1">
                        {item.phone && (
                          <div className="text-xs text-zinc-600 flex items-center gap-1.5 font-mono">
                            <Phone className="w-3 h-3 text-zinc-400" /> {item.phone}
                          </div>
                        )}
                        {item.email && (
                          <div className="text-xs text-zinc-500 flex items-center gap-1.5">
                            <Mail className="w-3 h-3 text-zinc-400" /> {item.email}
                          </div>
                        )}
                      </td>
                      <td className="p-4">
                        <span
                          className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-bold ${
                            item.status === 'active'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                              : 'bg-zinc-100 text-zinc-600'
                          }`}
                        >
                          {item.status === 'active' ? t.statusActive : t.statusInactive}
                        </span>
                      </td>
                      <td className="p-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => {
                              setAuditTarget({ id: item.id, name: item.name });
                              setAuditOpen(true);
                            }}
                            className="p-2 bg-indigo-50 text-indigo-600 border border-indigo-100 rounded-xl hover:bg-indigo-100 transition-all"
                            title={globalT.admin.inventory.historyTooltip}
                          >
                            <History className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleOpenEdit(item)}
                            className="p-2 bg-blue-50 text-blue-600 border border-blue-100 rounded-xl hover:bg-blue-100 transition-all"
                            title={globalT.admin.inventory.editTooltip}
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(item.id)}
                            className="p-2 bg-rose-50 text-rose-600 border border-rose-100 rounded-xl hover:bg-rose-100 transition-all"
                            title={globalT.admin.inventory.deleteTooltip}
                          >
                            <Trash2 className="w-4 h-4" />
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

        {/* Modal Create/Edit */}
        {showModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
            <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6 space-y-4">
              <div className="flex justify-between items-center border-b pb-3">
                <h2 className="text-lg font-bold text-zinc-900">
                  {editingItem ? t.modalEditTitle : t.modalAddTitle}
                </h2>
                <button
                  onClick={() => setShowModal(false)}
                  className="text-zinc-400 hover:text-zinc-600"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-zinc-600 mb-1">
                    {t.labelCode}
                  </label>
                  <input
                    type="text"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    className="w-full text-sm border border-zinc-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-black/10 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-zinc-600 mb-1">
                    {t.labelStatus}
                  </label>
                  <select
                    value={status}
                    onChange={(e: any) => setStatus(e.target.value)}
                    className="w-full text-sm border border-zinc-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-black/10"
                  >
                    <option value="active">{t.optionActive}</option>
                    <option value="inactive">{t.optionInactive}</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-zinc-600 mb-1">
                  {t.labelName}
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t.placeholderName}
                  className="w-full text-sm border border-zinc-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-black/10"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-zinc-600 mb-1">
                    {t.labelContact}
                  </label>
                  <input
                    type="text"
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    placeholder={t.placeholderContact}
                    className="w-full text-sm border border-zinc-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-black/10"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-zinc-600 mb-1">
                    {t.labelPhone}
                  </label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder={t.placeholderPhone}
                    className="w-full text-sm border border-zinc-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-black/10 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-zinc-600 mb-1">
                  {t.labelEmail}
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t.placeholderEmail}
                  className="w-full text-sm border border-zinc-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-black/10"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-zinc-600 mb-1">
                  {t.labelAddress}
                </label>
                <textarea
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder={t.placeholderAddress}
                  rows={2}
                  className="w-full text-sm border border-zinc-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-black/10"
                />
              </div>

              {t.labelNotes && (
                <div>
                  <label className="block text-xs font-bold uppercase text-zinc-600 mb-1">
                    {t.labelNotes}
                  </label>
                  <textarea
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder={t.placeholderNotes}
                    rows={2}
                    className="w-full text-sm border border-zinc-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-black/10"
                  />
                </div>
              )}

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
          entityType="supplier"
          entityId={auditTarget.id}
          title={auditTarget.name}
        />
      </div>
    </AdminLayout>
  );
}
