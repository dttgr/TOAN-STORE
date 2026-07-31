'use client';

import { useEffect, useState } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import AuditLogModal from '@/components/admin/AuditLogModal';
import {
  Award,
  Plus,
  History,
  Coins,
  UserCheck,
  ArrowUpRight,
  ArrowDownRight,
  RefreshCw,
  Crown,
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useLanguage } from '@/contexts/LanguageContext';

interface PointTx {
  id: number;
  userId: number;
  customerName?: string;
  customerEmail?: string;
  orderId?: number;
  points: number;
  type: 'earn' | 'redeem' | 'bonus' | 'adjust' | 'expire';
  description?: string;
  createdAt: string;
}

export default function LoyaltyPage() {
  const { t: globalT } = useLanguage();
  const t = globalT.admin.loyalty;

  const [list, setList] = useState<PointTx[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showModal, setShowModal] = useState(false);

  // Autocomplete customer search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [selectedCust, setSelectedCust] = useState<any | null>(null);
  const [showDropdown, setShowDropdown] = useState(false);

  // Audit Log state
  const [auditOpen, setAuditOpen] = useState(false);
  const [auditTarget, setAuditTarget] = useState<{ id: number; name: string }>({ id: 0, name: '' });

  // Form
  const [userId, setUserId] = useState('');
  const [points, setPoints] = useState(100);
  const [type, setType] = useState<'bonus' | 'adjust'>('bonus');
  const [description, setDescription] = useState(
    t.modalDescPlaceholder || 'Thưởng điểm tri ân khách hàng'
  );

  useEffect(() => {
    fetchList();
  }, []);

  const handleSearchCustomer = async (query: string) => {
    setSearchQuery(query);
    if (!query.trim()) {
      setSearchResults([]);
      setShowDropdown(false);
      return;
    }
    try {
      const res = await fetch(`/api/admin/loyalty?mode=users&search=${encodeURIComponent(query)}`);
      const data = await res.json();
      if (data.success) {
        setSearchResults(data.data || []);
        setShowDropdown(true);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const openAdjustModal = () => {
    setUserId('');
    setPoints(100);
    setType('bonus');
    setDescription(t.modalDescPlaceholder || 'Thưởng điểm tri ân khách hàng');
    setSearchQuery('');
    setSearchResults([]);
    setSelectedCust(null);
    setShowDropdown(false);
    setShowModal(true);
  };

  const fetchList = async () => {
    setLoading(true);
    setRefreshing(true);
    try {
      const res = await fetch('/api/admin/loyalty', { cache: 'no-store' });
      const data = await res.json();
      if (data.success) setList(data.data || []);
    } catch (err) {
      toast.error(t.toastFetchFail);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleSave = async () => {
    if (!userId || !points) {
      toast.error(t.toastRequireFields);
      return;
    }
    try {
      const res = await fetch('/api/admin/loyalty', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, points, type, description }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success(t.toastUpdateSuccess);
        setShowModal(false);
        fetchList();
      } else {
        toast.error(data.message || t.toastUpdateFail);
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
            <div className="p-3 bg-amber-500 text-white rounded-xl shadow-md shadow-amber-500/20">
              <Award className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-zinc-900">{t.title}</h1>
              <p className="text-xs text-zinc-500 mt-0.5">{t.subtitle}</p>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => fetchList()}
              disabled={refreshing}
              className="flex items-center gap-2 px-4 py-2 bg-zinc-900 hover:bg-zinc-700 text-white rounded-xl transition-all font-semibold text-sm disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
              Làm mới
            </button>
            <button
              onClick={openAdjustModal}
              className="flex items-center justify-center gap-2 px-4 py-2.5 bg-black text-white rounded-xl hover:bg-zinc-800 transition-all font-medium text-sm shadow-sm"
            >
              <Plus className="w-4 h-4" /> {t.adjustPoints}
            </button>
          </div>
        </div>

        {/* Overview Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white p-5 rounded-2xl border border-zinc-100 shadow-sm flex items-center gap-4">
            <div className="p-3 bg-amber-50 text-amber-600 rounded-xl">
              <Coins className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs text-zinc-400 font-bold uppercase">{t.ruleEarn}</p>
              <h3 className="text-lg font-black text-zinc-900 mt-0.5">{t.ruleEarnVal}</h3>
            </div>
          </div>
          <div className="bg-white p-5 rounded-2xl border border-zinc-100 shadow-sm flex items-center gap-4">
            <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
              <UserCheck className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs text-zinc-400 font-bold uppercase">{t.ruleRedeem}</p>
              <h3 className="text-lg font-black text-zinc-900 mt-0.5">{t.ruleRedeemVal}</h3>
            </div>
          </div>
          <div className="bg-white p-5 rounded-2xl border border-zinc-100 shadow-sm flex items-center gap-4">
            <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl">
              <Award className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs text-zinc-400 font-bold uppercase">{t.memberTiers}</p>
              <h3 className="text-sm font-bold text-zinc-800 mt-0.5">{t.memberTiersList}</h3>
            </div>
          </div>
        </div>

        {/* Transactions Table */}
        <div className="bg-white rounded-2xl border border-zinc-100 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-zinc-100 bg-zinc-50/50 flex justify-between items-center">
            <h3 className="font-bold text-zinc-800 text-sm">{t.tableTitle}</h3>
            <button
              onClick={fetchList}
              className="text-xs text-zinc-500 hover:text-black flex items-center gap-1"
            >
              <RefreshCw className="w-3.5 h-3.5" /> {t.btnRefresh}
            </button>
          </div>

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
                    <th className="p-4">{t.colCustomer}</th>
                    <th className="p-4">{t.colType}</th>
                    <th className="p-4">{t.colPoints}</th>
                    <th className="p-4">{t.colNotes}</th>
                    <th className="p-4 text-right">{t.colTime}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {list.map((item) => (
                    <tr key={item.id} className="hover:bg-zinc-50/60 transition-colors">
                      <td className="p-4">
                        <h4 className="font-bold text-zinc-900">
                          {item.customerName || `Customer #${item.userId}`}
                        </h4>
                        <p className="text-xs text-zinc-400">
                          {item.customerEmail || `User ID: ${item.userId}`}
                        </p>
                      </td>
                      <td className="p-4">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold ${
                            item.points > 0
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                              : 'bg-rose-50 text-rose-700 border border-rose-100'
                          }`}
                        >
                          {item.points > 0 ? (
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          ) : (
                            <ArrowDownRight className="w-3.5 h-3.5" />
                          )}
                          {item.type === 'earn'
                            ? t.typeEarn
                            : item.type === 'bonus'
                              ? t.typeBonus
                              : item.type === 'redeem'
                                ? t.typeRedeem
                                : t.typeAdjust}
                        </span>
                      </td>
                      <td
                        className={`p-4 font-black text-base ${item.points > 0 ? 'text-emerald-600' : 'text-rose-600'}`}
                      >
                        {item.points > 0 ? `+${item.points}` : item.points} pts
                      </td>
                      <td className="p-4 text-xs text-zinc-600 font-medium">
                        {item.description || '—'}{' '}
                        {item.orderId && (
                          <span className="text-zinc-400 font-mono">
                            {t.orderSuffix.replace('{id}', String(item.orderId))}
                          </span>
                        )}
                      </td>
                      <td className="p-4 text-right text-xs text-zinc-400 font-mono">
                        {new Date(item.createdAt).toLocaleString('vi-VN')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Modal Adjust Points */}
        {showModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
            <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 space-y-4">
              <h2 className="text-lg font-bold text-zinc-900 border-b pb-3">{t.modalTitle}</h2>
              <div className="relative">
                <label className="block text-xs font-bold uppercase text-zinc-600 mb-1">
                  {t.modalSelectCustomer}
                </label>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => handleSearchCustomer(e.target.value)}
                  onFocus={() => {
                    if (searchResults.length > 0) setShowDropdown(true);
                  }}
                  placeholder="Nhập email hoặc tên khách hàng..."
                  className="w-full text-sm border border-zinc-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-black/10 font-medium"
                />

                {/* Autocomplete Dropdown list */}
                {showDropdown && searchResults.length > 0 && (
                  <div className="absolute z-50 left-0 right-0 mt-1 bg-white border border-zinc-200 rounded-xl shadow-xl max-h-48 overflow-y-auto divide-y divide-zinc-100">
                    {searchResults.map((cust) => (
                      <button
                        key={cust.id}
                        type="button"
                        onClick={() => {
                          setUserId(String(cust.id));
                          setSelectedCust(cust);
                          setSearchQuery(
                            `${cust.fullName} (${cust.email || cust.phone || 'No Email'})`
                          );
                          setShowDropdown(false);
                        }}
                        className="w-full text-left px-4 py-2.5 hover:bg-zinc-50 transition-colors text-xs flex flex-col gap-0.5"
                      >
                        <span className="font-bold text-zinc-900">{cust.fullName}</span>
                        <span className="text-zinc-500 font-mono">
                          {cust.email || cust.phone || 'No Contact'}
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                {/* Selected customer summary card */}
                {selectedCust && (
                  <div className="mt-3 bg-zinc-50 border border-zinc-200/60 p-3 rounded-xl space-y-1 text-xs">
                    <div className="flex justify-between">
                      <span className="text-zinc-500 font-medium">Khách hàng:</span>
                      <span className="font-bold text-zinc-800">
                        #{selectedCust.id} - {selectedCust.fullName}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-zinc-500 font-medium">Email:</span>
                      <span className="font-mono text-zinc-600">{selectedCust.email || '—'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-zinc-500 font-medium">Điểm hiện tại:</span>
                      <span className="font-black text-amber-600">
                        {selectedCust.availablePoints || 0} pts
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-zinc-500 font-medium">Hạng hội viên:</span>
                      <span className="font-bold uppercase tracking-wider text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded text-[10px]">
                        {selectedCust.membershipTier || 'bronze'}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-zinc-600 mb-1">
                    {t.modalPoints}
                  </label>
                  <input
                    type="number"
                    value={points}
                    onChange={(e) => setPoints(Number(e.target.value))}
                    className="w-full text-sm border border-zinc-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-black/10 font-bold text-emerald-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-zinc-600 mb-1">
                    {t.modalReasonType}
                  </label>
                  <select
                    value={type}
                    onChange={(e: any) => setType(e.target.value)}
                    className="w-full text-sm border border-zinc-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-black/10"
                  >
                    <option value="bonus">{t.reasonBonus}</option>
                    <option value="adjust">{t.reasonAdjust}</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-zinc-600 mb-1">
                  {t.modalDesc}
                </label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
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
          entityType="loyalty"
          entityId={auditTarget.id}
          title={auditTarget.name}
        />
      </div>
    </AdminLayout>
  );
}
