'use client';

import { useEffect, useState } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import AuditLogModal from '@/components/admin/AuditLogModal';
import {
  Ruler,
  Plus,
  Edit3,
  Trash2,
  History,
  Check,
  X,
  ShieldAlert,
  RefreshCw,
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useLanguage } from '@/contexts/LanguageContext';

interface SizeChartItem {
  id: number;
  brand: string;
  category: string;
  gender: 'men' | 'women' | 'unisex' | 'kids';
  chartData: Array<{ eu: string; us: string; uk: string; cm: string }>;
  createdAt: string;
}

export default function SizeChartsPage() {
  const { t: globalT } = useLanguage();
  const t = globalT.admin.sizeCharts;

  const [list, setList] = useState<SizeChartItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState<SizeChartItem | null>(null);

  // Audit Log state
  const [auditOpen, setAuditOpen] = useState(false);
  const [auditTarget, setAuditTarget] = useState<{ id: number; name: string }>({ id: 0, name: '' });

  // Form state
  const [brand, setBrand] = useState('Nike');
  const [gender, setGender] = useState<'men' | 'women' | 'unisex' | 'kids'>('unisex');
  const [rows, setRows] = useState<Array<{ eu: string; us: string; uk: string; cm: string }>>([
    { eu: '38', us: '5.5', uk: '5', cm: '24' },
    { eu: '39', us: '6.5', uk: '6', cm: '24.5' },
    { eu: '40', us: '7', uk: '6.5', cm: '25' },
    { eu: '41', us: '8', uk: '7', cm: '26' },
    { eu: '42', us: '8.5', uk: '7.5', cm: '26.5' },
    { eu: '43', us: '9.5', uk: '8.5', cm: '27.5' },
  ]);

  useEffect(() => {
    fetchList();
  }, []);

  const fetchList = async () => {
    setLoading(true);
    setRefreshing(true);
    try {
      const res = await fetch(`/api/admin/size-charts?t=${Date.now()}`, { cache: 'no-store' });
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
    setBrand('Nike');
    setGender('unisex');
    setRows([
      { eu: '39', us: '6.5', uk: '6', cm: '24.5' },
      { eu: '40', us: '7', uk: '6.5', cm: '25' },
      { eu: '41', us: '8', uk: '7', cm: '26' },
      { eu: '42', us: '8.5', uk: '7.5', cm: '26.5' },
    ]);
    setShowModal(true);
  };

  const handleOpenEdit = (item: SizeChartItem) => {
    setEditingItem(item);
    setBrand(item.brand);
    setGender(item.gender);
    setRows(Array.isArray(item.chartData) ? item.chartData : []);
    setShowModal(true);
  };

  const handleAddRow = () => {
    setRows([...rows, { eu: '', us: '', uk: '', cm: '' }]);
  };

  const handleRemoveRow = (index: number) => {
    setRows(rows.filter((_, i) => i !== index));
  };

  const handleRowChange = (index: number, field: keyof (typeof rows)[0], val: string) => {
    const updated = [...rows];
    updated[index][field] = val;
    setRows(updated);
  };

  const handleSave = async () => {
    if (!brand.trim()) {
      toast.error(t.toastRequireFields);
      return;
    }
    try {
      const res = await fetch('/api/admin/size-charts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingItem?.id,
          brand,
          gender,
          chartData: rows,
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
      const res = await fetch(`/api/admin/size-charts?id=${id}`, { method: 'DELETE' });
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
        {/* Top Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-zinc-100 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-black text-white rounded-xl">
              <Ruler className="w-6 h-6" />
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
              <Plus className="w-4 h-4" /> {t.addChart}
            </button>
          </div>
        </div>

        {/* Content Table */}
        <div className="bg-white rounded-2xl border border-zinc-100 shadow-sm overflow-hidden">
          {loading ? (
            <div className="flex justify-center items-center h-48">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-black" />
            </div>
          ) : list.length === 0 ? (
            <div className="text-center py-16 text-zinc-400 italic text-sm">{t.noData}</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 p-6">
              {list.map((item) => (
                <div
                  key={item.id}
                  className="border border-zinc-200 rounded-2xl p-5 hover:shadow-md transition-all bg-zinc-50/50 flex flex-col justify-between space-y-4"
                >
                  <div>
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                          {t.colBrandCategory}
                        </span>
                        <h3 className="text-lg font-black text-zinc-900">{item.brand}</h3>
                      </div>
                      <span className="px-2.5 py-1 bg-black text-white text-[10px] font-bold uppercase rounded-lg">
                        {item.gender === 'men'
                          ? t.genderMen
                          : item.gender === 'women'
                            ? t.genderWomen
                            : item.gender === 'kids'
                              ? t.genderKids
                              : t.genderUnisex}
                      </span>
                    </div>

                    {/* Preview Table */}
                    <div className="border border-zinc-200 rounded-xl overflow-hidden bg-white text-xs">
                      <table className="w-full text-center">
                        <thead className="bg-zinc-100 font-bold text-zinc-600 border-b border-zinc-200">
                          <tr>
                            <th className="py-1.5 px-2">{t.tableEu}</th>
                            <th className="py-1.5 px-2">{t.tableUs}</th>
                            <th className="py-1.5 px-2">{t.tableUk}</th>
                            <th className="py-1.5 px-2">{t.tableCm}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-100">
                          {(Array.isArray(item.chartData) ? item.chartData.slice(0, 4) : []).map(
                            (row, idx) => (
                              <tr key={idx} className="hover:bg-zinc-50">
                                <td className="py-1 px-2 font-semibold text-zinc-900">{row.eu}</td>
                                <td className="py-1 px-2 text-zinc-600">{row.us}</td>
                                <td className="py-1 px-2 text-zinc-600">{row.uk}</td>
                                <td className="py-1 px-2 text-emerald-600 font-medium">
                                  {row.cm} cm
                                </td>
                              </tr>
                            )
                          )}
                        </tbody>
                      </table>
                      {Array.isArray(item.chartData) && item.chartData.length > 4 && (
                        <div className="py-1 text-[10px] text-center text-zinc-400 bg-zinc-50 border-t border-zinc-100">
                          + {item.chartData.length - 4} dòng size khác...
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-zinc-200/60">
                    <button
                      onClick={() => {
                        setAuditTarget({ id: item.id, name: `Bảng size ${item.brand}` });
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

        {/* Modal Create/Edit */}
        {showModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
            <div className="bg-white rounded-2xl shadow-2xl max-w-xl w-full p-6 space-y-5 max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-center border-b pb-3">
                <h2 className="text-lg font-bold text-zinc-900">
                  {editingItem ? t.modalEdit : t.modalAdd}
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
                    {t.labelBrand}
                  </label>
                  <input
                    type="text"
                    value={brand}
                    onChange={(e) => setBrand(e.target.value)}
                    placeholder="VD: Nike, Adidas, Puma..."
                    className="w-full text-sm border border-zinc-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-black/10"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-zinc-600 mb-1">
                    {t.labelGender}
                  </label>
                  <select
                    value={gender}
                    onChange={(e: any) => setGender(e.target.value)}
                    className="w-full text-sm border border-zinc-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-black/10"
                  >
                    <option value="unisex">{t.genderUnisex}</option>
                    <option value="men">{t.genderMen}</option>
                    <option value="women">{t.genderWomen}</option>
                    <option value="kids">{t.genderKids}</option>
                  </select>
                </div>
              </div>

              {/* Matrix Table Input */}
              <div>
                <div className="flex justify-between items-center mb-2">
                  <label className="block text-xs font-bold uppercase text-zinc-600">
                    {t.labelChartTable}
                  </label>
                  <button
                    onClick={handleAddRow}
                    className="text-xs text-blue-600 hover:text-blue-800 font-bold flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" /> {t.labelAddRow}
                  </button>
                </div>
                <div className="border border-zinc-200 rounded-xl overflow-hidden text-xs">
                  <table className="w-full text-center">
                    <thead className="bg-zinc-100 font-bold text-zinc-700 border-b border-zinc-200">
                      <tr>
                        <th className="p-2">{t.tableEu}</th>
                        <th className="p-2">{t.tableUs}</th>
                        <th className="p-2">{t.tableUk}</th>
                        <th className="p-2">{t.tableCm}</th>
                        <th className="p-2 w-10"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100">
                      {rows.map((row, idx) => (
                        <tr key={idx}>
                          <td className="p-1.5">
                            <input
                              type="text"
                              value={row.eu}
                              onChange={(e) => handleRowChange(idx, 'eu', e.target.value)}
                              className="w-full text-center border border-zinc-200 rounded-lg p-1"
                            />
                          </td>
                          <td className="p-1.5">
                            <input
                              type="text"
                              value={row.us}
                              onChange={(e) => handleRowChange(idx, 'us', e.target.value)}
                              className="w-full text-center border border-zinc-200 rounded-lg p-1"
                            />
                          </td>
                          <td className="p-1.5">
                            <input
                              type="text"
                              value={row.uk}
                              onChange={(e) => handleRowChange(idx, 'uk', e.target.value)}
                              className="w-full text-center border border-zinc-200 rounded-lg p-1"
                            />
                          </td>
                          <td className="p-1.5">
                            <input
                              type="text"
                              value={row.cm}
                              onChange={(e) => handleRowChange(idx, 'cm', e.target.value)}
                              className="w-full text-center border border-zinc-200 rounded-lg p-1 font-semibold text-emerald-600"
                            />
                          </td>
                          <td className="p-1.5">
                            <button
                              onClick={() => handleRemoveRow(idx)}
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
          entityType="size_chart"
          entityId={auditTarget.id}
          title={auditTarget.name}
        />
      </div>
    </AdminLayout>
  );
}
