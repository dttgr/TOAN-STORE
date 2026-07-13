'use client';

import { useEffect, useState } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import Link from 'next/link';
import { formatCurrency, formatDate, formatDateTime } from '@/lib/utils/date-utils';
import {
  Trash2,
  Lock,
  Unlock,
  History,
  Plus,
  Eye,
  SlidersHorizontal,
  X,
  Loader2,
  ClipboardList,
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import AuditLogModal from '@/components/admin/AuditLogModal';
import { useLanguage } from '@/contexts/LanguageContext';

interface GiftCard {
  id: number;
  card_number: string;
  pin: string;
  initial_balance: number;
  current_balance: number;
  status: string;
  failed_attempts: number;
  expires_at: string;
  created_at: string;
}

export default function AdminGiftCardsPage() {
  const { t: globalT } = useLanguage();
  const t = globalT.admin.giftCards;

  const [giftCards, setGiftCards] = useState<GiftCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  // Detail Modal State
  const [detailCard, setDetailCard] = useState<any | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  // History Modal State
  const [historyCard, setHistoryCard] = useState<any | null>(null);
  const [historyTxs, setHistoryTxs] = useState<any[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  // Adjust Balance Modal State
  const [adjustCard, setAdjustCard] = useState<any | null>(null);
  const [adjustAmount, setAdjustAmount] = useState<string>('');
  const [adjustType, setAdjustType] = useState<'add' | 'subtract'>('add');
  const [adjustReason, setAdjustReason] = useState<string>('');
  const [adjustSaving, setAdjustSaving] = useState(false);

  // Audit Log State
  const [auditOpen, setAuditOpen] = useState(false);
  const [auditTarget, setAuditTarget] = useState<{ id: string; name: string }>({
    id: '',
    name: '',
  });

  useEffect(() => {
    fetchGiftCards();
  }, [page, search]); // eslint-disable-line react-hooks/exhaustive-deps

  const fetchGiftCards = async () => {
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '20',
      });
      if (search) params.append('search', search);

      const response = await fetch(`/api/admin/gift-cards?${params}`);
      const data = await response.json();

      if (data.success) {
        setGiftCards(data.data);
        setTotalPages(data.pagination?.totalPages || 1);
        setTotal(data.pagination?.total || 0);
      }
    } catch (error) {
      console.error('Error fetching gift cards:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm(t.toastDeleteConfirm)) return;

    try {
      const response = await fetch(`/api/admin/gift-cards/${id}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        toast.success(t.toastDeleteSuccess);
        fetchGiftCards();
      } else {
        toast.error(t.toastDeleteFail);
      }
    } catch (error) {
      console.error('Error deleting gift card:', error);
      toast.error(t.toastConnFail);
    }
  };

  const handleUnlock = async (id: number) => {
    if (!confirm(t.toastUnlockConfirm)) return;

    try {
      const response = await fetch(`/api/admin/gift-cards/${id}/unlock`, {
        method: 'PATCH',
      });

      if (response.ok) {
        toast.success(t.toastUnlockSuccess);
        fetchGiftCards();
      } else {
        const data = await response.json();
        toast.error(data.message || t.toastUnlockFail);
      }
    } catch (error) {
      console.error('Error unlocking gift card:', error);
      toast.error(t.toastConnFail);
    }
  };

  const handleLock = async (id: number) => {
    if (!confirm(t.toastLockConfirm)) return;

    try {
      const response = await fetch(`/api/admin/gift-cards/${id}/lock`, {
        method: 'PATCH',
      });

      if (response.ok) {
        toast.success(t.toastLockSuccess);
        fetchGiftCards();
      } else {
        const data = await response.json();
        toast.error(data.message || t.toastLockFail);
      }
    } catch (error) {
      console.error('Error locking gift card:', error);
      toast.error(t.toastConnFail);
    }
  };

  // 1. Xem chi tiết thẻ quà tặng (Giải mã số thẻ và PIN)
  const openDetailModal = async (card: GiftCard) => {
    setDetailLoading(true);
    setDetailCard({
      id: card.id,
      card_number: t.modalDetailDecrypting,
      pin: t.modalDetailDecrypting,
    });
    try {
      const response = await fetch(`/api/admin/gift-cards/${card.id}`);
      const data = await response.json();
      if (data.success && data.data) {
        setDetailCard(data.data);
      } else {
        toast.error(data.message || t.toastDetailFail);
        setDetailCard(null);
      }
    } catch (err) {
      console.error(err);
      toast.error(t.toastDetailLoadFail);
      setDetailCard(null);
    } finally {
      setDetailLoading(false);
    }
  };

  // 2. Xem lịch sử giao dịch của thẻ
  const openHistoryModal = async (card: GiftCard) => {
    setHistoryCard(card);
    setHistoryLoading(true);
    setHistoryTxs([]);
    try {
      const response = await fetch(`/api/admin/gift-cards/${card.id}/transactions`);
      const data = await response.json();
      if (data.success && data.data) {
        setHistoryTxs(data.data);
      } else {
        toast.error(t.toastHistoryFail);
      }
    } catch (err) {
      console.error(err);
      toast.error(t.toastConnFail);
    } finally {
      setHistoryLoading(false);
    }
  };

  // 3. Thực hiện điều chỉnh số dư thẻ
  const handleAdjustBalanceSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustCard || !adjustAmount || adjustSaving) return;

    const amountNum = parseFloat(adjustAmount);
    if (isNaN(amountNum) || amountNum <= 0) {
      toast.error(t.toastAdjustInvalidAmount);
      return;
    }

    const finalAmount = adjustType === 'add' ? amountNum : -amountNum;

    setAdjustSaving(true);
    try {
      const response = await fetch(`/api/admin/gift-cards/${adjustCard.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'adjust',
          amount: finalAmount,
          description: adjustReason.trim() || undefined,
        }),
      });

      const data = await response.json();
      if (response.ok && data.success) {
        toast.success(t.toastAdjustSuccess);
        setAdjustCard(null);
        setAdjustAmount('');
        setAdjustReason('');
        fetchGiftCards();
      } else {
        toast.error(data.message || t.toastAdjustFail);
      }
    } catch (err) {
      console.error(err);
      toast.error(t.toastConnFail);
    } finally {
      setAdjustSaving(false);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-zinc-900">{t.title}</h1>
            <p className="mt-1 text-sm text-zinc-500">{t.subtitle}</p>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-sm font-medium bg-gray-100 px-4 py-2 rounded-full">
              {t.totalCards.replace('{count}', String(total))}
            </div>
            <Link
              href="/admin/gift-cards/new"
              className="px-4 py-2 bg-black text-white rounded-lg hover:bg-gray-800 transition-colors font-bold text-sm"
            >
              {t.btnCreate}
            </Link>
          </div>
        </div>

        <div className="bg-white rounded-3xl shadow-sm border border-zinc-100 p-6">
          <input
            type="text"
            placeholder={t.searchPlaceholder}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="w-full px-4 py-2 border border-zinc-200 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent outline-none"
          />
        </div>

        <div className="bg-white rounded-3xl shadow-sm border border-zinc-100 overflow-x-auto">
          {loading ? (
            <div className="flex justify-center p-8">{t.loading}</div>
          ) : (
            <table className="min-w-full divide-y divide-zinc-100">
              <thead className="bg-zinc-50/50">
                <tr>
                  <th className="px-6 py-3 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                    {t.colCardNumber}
                  </th>
                  <th className="px-6 py-3 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                    {t.colPin}
                  </th>
                  <th className="px-6 py-3 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                    {t.colOriginalVal}
                  </th>
                  <th className="px-6 py-3 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                    {t.colBalance}
                  </th>
                  <th className="px-6 py-3 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                    {t.colStatus}
                  </th>
                  <th className="px-6 py-3 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                    {t.colExpires}
                  </th>
                  <th className="px-6 py-3 text-center text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                    {t.colFailedAttempts}
                  </th>
                  <th className="px-6 py-3 text-right text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                    {t.colActions}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 bg-white">
                {giftCards.map((card) => (
                  <tr key={card.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-zinc-900 select-all">
                      {card.card_number}
                    </td>
                    <td className="px-6 py-4 text-sm font-mono text-gray-400 select-all">••••</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-zinc-900 font-medium">
                      {formatCurrency(card.initial_balance)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-zinc-900 font-bold">
                      {formatCurrency(card.current_balance)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <span
                        className={`px-3 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider border ${
                          card.status === 'active'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-100/60'
                            : card.status === 'used'
                              ? 'bg-sky-50 text-sky-700 border-sky-100/60'
                              : card.status === 'locked'
                                ? 'bg-rose-50 text-rose-700 border-rose-100/60'
                                : 'bg-zinc-100 text-zinc-600 border-zinc-200/60'
                        }`}
                      >
                        {card.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-zinc-500">
                      {card.expires_at ? formatDate(card.expires_at) : t.statusForever}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center text-sm">
                      <span
                        className={`font-semibold ${card.failed_attempts >= 5 ? 'text-red-600' : 'text-zinc-500'}`}
                      >
                        {card.failed_attempts || 0}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right">
                      <div className="flex flex-col items-end gap-2">
                        {/* Row 1: Unlock/Status, History, Adjust */}
                        <div className="flex items-center justify-end gap-2">
                          {card.status === 'locked' ? (
                            <button
                              onClick={() => handleUnlock(card.id)}
                              className="p-2 bg-emerald-50 text-emerald-600 border border-emerald-100 rounded-xl hover:bg-emerald-100 hover:text-emerald-700 transition-all"
                              title={t.tooltipUnlock}
                            >
                              <Unlock className="w-4 h-4" />
                            </button>
                          ) : card.status === 'active' || card.status === 'inactive' ? (
                            <button
                              onClick={() => handleLock(card.id)}
                              className="p-2 bg-amber-50 text-amber-600 border border-amber-100 rounded-xl hover:bg-amber-100 hover:text-amber-700 transition-all"
                              title={t.tooltipLock}
                            >
                              <Lock className="w-4 h-4" />
                            </button>
                          ) : (
                            <div className="p-2 text-zinc-300">
                              <Lock className="w-4 h-4 opacity-20" />
                            </div>
                          )}

                          <button
                            onClick={() => openHistoryModal(card)}
                            className="p-2 bg-indigo-50 text-indigo-600 border border-indigo-100 rounded-xl hover:bg-indigo-100 hover:text-indigo-700 transition-all"
                            title={t.tooltipHistory}
                          >
                            <History className="w-4 h-4" />
                          </button>

                          <button
                            onClick={() => {
                              setAdjustCard(card);
                              setAdjustAmount('');
                              setAdjustReason('');
                            }}
                            className="p-2 bg-purple-50 text-purple-600 border border-purple-100 rounded-xl hover:bg-purple-100 hover:text-purple-700 transition-all"
                            title={t.tooltipAdjust}
                          >
                            <SlidersHorizontal className="w-4 h-4" />
                          </button>
                        </div>

                        {/* Row 2: Delete, View */}
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => handleDelete(card.id)}
                            className="p-2 bg-red-50 text-red-600 border border-red-100 rounded-xl hover:bg-red-100 hover:text-red-700 transition-all"
                            title={t.tooltipDelete}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => openDetailModal(card)}
                            className="p-2 bg-sky-50 text-sky-600 border border-sky-100 rounded-xl hover:bg-sky-100 hover:text-sky-700 transition-all"
                            title={t.tooltipDetails}
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => {
                              setAuditTarget({
                                id: card.id.toString(),
                                name: `Thẻ: ${card.card_number}`,
                              });
                              setAuditOpen(true);
                            }}
                            className="p-2 bg-zinc-50 text-zinc-600 border border-zinc-200 rounded-xl hover:bg-zinc-100 hover:text-zinc-700 transition-all"
                            title={t.tooltipAudit}
                          >
                            <ClipboardList className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {totalPages > 1 && (
          <div className="flex justify-center gap-2">
            <button
              onClick={() => setPage(Math.max(1, page - 1))}
              disabled={page === 1}
              className="px-4 py-2 bg-zinc-50 text-zinc-700 border border-zinc-200 rounded-xl hover:bg-zinc-100 transition-all font-bold disabled:opacity-50 disabled:hover:bg-zinc-50 text-sm"
            >
              {t.btnPrev}
            </button>
            <span className="px-4 py-2 text-sm text-zinc-600 font-bold">
              {t.paginationText
                .replace('{page}', String(page))
                .replace('{totalPages}', String(totalPages))}
            </span>
            <button
              onClick={() => setPage(Math.min(totalPages, page + 1))}
              disabled={page === totalPages}
              className="px-4 py-2 bg-zinc-50 text-zinc-700 border border-zinc-200 rounded-xl hover:bg-zinc-100 transition-all font-bold disabled:opacity-50 disabled:hover:bg-zinc-50 text-sm"
            >
              {t.btnNext}
            </button>
          </div>
        )}
      </div>

      {/* 1. Modal Xem Chi Tiết */}
      {detailCard && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-zinc-100 relative animate-in fade-in zoom-in-95 duration-250">
            <button
              onClick={() => setDetailCard(null)}
              className="absolute top-4 right-4 p-1.5 hover:bg-zinc-100 rounded-full text-zinc-400 hover:text-black transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-xl font-bold text-zinc-955 mb-4">{t.modalDetailTitle}</h3>

            {detailLoading ? (
              <div className="flex flex-col items-center justify-center py-10 gap-2">
                <Loader2 className="w-8 h-8 animate-spin text-zinc-500" />
                <span className="text-sm text-zinc-400">{t.modalDetailDecrypting}</span>
              </div>
            ) : (
              <div className="space-y-4 text-zinc-900">
                <div className="bg-zinc-50 p-4 rounded-2xl border border-zinc-100 space-y-3 font-mono">
                  <div>
                    <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest block">
                      {t.modalDetailLabelNumber}
                    </span>
                    <span className="text-base font-bold text-zinc-900 select-all tracking-wider">
                      {detailCard.card_number}
                    </span>
                  </div>
                  <div className="h-px bg-zinc-200/50" />
                  <div>
                    <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest block">
                      {t.modalDetailLabelPin}
                    </span>
                    <span className="text-base font-bold text-zinc-900 select-all tracking-widest">
                      {detailCard.pin}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 text-sm font-medium">
                  <div>
                    <span className="text-[10px] font-bold text-zinc-400 uppercase block">
                      {t.modalDetailLabelCurrent}
                    </span>
                    <span className="text-zinc-900 font-bold">
                      {formatCurrency(detailCard.current_balance)}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-zinc-400 uppercase block">
                      {t.modalDetailLabelOriginal}
                    </span>
                    <span className="text-zinc-500">
                      {formatCurrency(detailCard.initial_balance)}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-zinc-400 uppercase block">
                      {t.modalDetailLabelStatus}
                    </span>
                    <span className="capitalize">{detailCard.status}</span>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-zinc-400 uppercase block">
                      {t.modalDetailLabelExpires}
                    </span>
                    <span>
                      {detailCard.expires_at ? formatDate(detailCard.expires_at) : t.statusForever}
                    </span>
                  </div>
                </div>
              </div>
            )}
            <div className="mt-6 flex justify-end">
              <button
                onClick={() => setDetailCard(null)}
                className="px-5 py-2.5 bg-zinc-900 text-white rounded-xl hover:bg-zinc-800 transition-colors font-bold text-sm"
              >
                {t.btnClose}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2. Modal Lịch Sử Giao Dịch */}
      {historyCard && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-2xl w-full shadow-2xl border border-zinc-100 relative animate-in fade-in zoom-in-95 duration-250 flex flex-col max-h-[85vh]">
            <button
              onClick={() => setHistoryCard(null)}
              className="absolute top-4 right-4 p-1.5 hover:bg-zinc-100 rounded-full text-zinc-400 hover:text-black transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-xl font-bold text-zinc-900 mb-2">{t.modalHistoryTitle}</h3>
            <p className="text-xs text-zinc-400 font-mono mb-4">
              {t.modalHistorySub.replace('{number}', historyCard.card_number)}
            </p>

            <div className="flex-1 overflow-y-auto min-h-[300px]">
              {historyLoading ? (
                <div className="flex items-center justify-center h-60">
                  <Loader2 className="w-8 h-8 animate-spin text-zinc-500" />
                </div>
              ) : historyTxs.length === 0 ? (
                <div className="flex items-center justify-center h-60 text-zinc-400">
                  {t.modalHistoryEmpty}
                </div>
              ) : (
                <table className="min-w-full divide-y divide-zinc-100 text-sm">
                  <thead className="bg-zinc-50">
                    <tr>
                      <th className="px-4 py-2.5 text-left text-xs font-bold text-zinc-500 uppercase">
                        {t.colHistoryTime}
                      </th>
                      <th className="px-4 py-2.5 text-left text-xs font-bold text-zinc-500 uppercase">
                        {t.colHistoryType}
                      </th>
                      <th className="px-4 py-2.5 text-right text-xs font-bold text-zinc-500 uppercase">
                        {t.colHistoryDelta}
                      </th>
                      <th className="px-4 py-2.5 text-right text-xs font-bold text-zinc-500 uppercase">
                        {t.colHistoryBalance}
                      </th>
                      <th className="px-4 py-2.5 text-left text-xs font-bold text-zinc-500 uppercase">
                        {t.colHistoryDesc}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100 bg-white">
                    {historyTxs.map((tx) => {
                      const isNegative = tx.transaction_type === 'redeem';
                      return (
                        <tr key={tx.id} className="hover:bg-zinc-50/50">
                          <td className="px-4 py-3 text-xs text-zinc-500 whitespace-nowrap">
                            {formatDateTime(tx.created_at)}
                          </td>
                          <td className="px-4 py-3 capitalize font-medium text-zinc-700">
                            {tx.transaction_type}
                          </td>
                          <td
                            className={`px-4 py-3 text-right font-bold ${isNegative ? 'text-red-600' : 'text-emerald-600'}`}
                          >
                            {isNegative ? '-' : '+'}
                            {formatCurrency(tx.amount)}
                          </td>
                          <td className="px-4 py-3 text-right font-semibold text-zinc-900">
                            {formatCurrency(tx.balance_after)}
                          </td>
                          <td className="px-4 py-3 text-xs text-zinc-500">
                            {tx.description || '-'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>

            <div className="mt-6 flex justify-end shrink-0">
              <button
                onClick={() => setHistoryCard(null)}
                className="px-5 py-2.5 bg-zinc-900 text-white rounded-xl hover:bg-zinc-800 transition-colors font-bold text-sm"
              >
                {t.btnClose}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3. Modal Điều Chỉnh Số Dư */}
      {adjustCard && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-zinc-100 relative animate-in fade-in zoom-in-95 duration-250">
            <button
              onClick={() => setAdjustCard(null)}
              className="absolute top-4 right-4 p-1.5 hover:bg-zinc-100 rounded-full text-zinc-400 hover:text-black transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-xl font-bold text-zinc-900 mb-2 font-helvetica">
              {t.modalAdjustTitle}
            </h3>
            <p className="text-xs text-zinc-400 font-mono mb-4">
              {t.modalAdjustSub
                .replace('{number}', adjustCard.card_number)
                .replace('{balance}', formatCurrency(adjustCard.current_balance))}
            </p>

            <form onSubmit={handleAdjustBalanceSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-2 p-1 bg-zinc-100 rounded-xl">
                <button
                  type="button"
                  onClick={() => setAdjustType('add')}
                  className={`py-2 text-xs font-bold rounded-lg transition-all ${
                    adjustType === 'add'
                      ? 'bg-white text-emerald-600 shadow-sm'
                      : 'text-zinc-500 hover:text-zinc-900'
                  }`}
                >
                  {t.btnAdjustAdd}
                </button>
                <button
                  type="button"
                  onClick={() => setAdjustType('subtract')}
                  className={`py-2 text-xs font-bold rounded-lg transition-all ${
                    adjustType === 'subtract'
                      ? 'bg-white text-red-600 shadow-sm'
                      : 'text-zinc-500 hover:text-zinc-900'
                  }`}
                >
                  {t.btnAdjustSubtract}
                </button>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">
                  {t.labelAdjustAmount}
                </label>
                <input
                  type="number"
                  placeholder={t.placeholderAdjustAmount}
                  required
                  value={adjustAmount}
                  onChange={(e) => setAdjustAmount(e.target.value)}
                  className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-2xl focus:ring-2 focus:ring-black outline-none font-bold text-lg"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">
                  {t.labelAdjustReason}
                </label>
                <textarea
                  placeholder={t.placeholderAdjustReason}
                  required
                  value={adjustReason}
                  onChange={(e) => setAdjustReason(e.target.value)}
                  rows={3}
                  className="w-full px-4 py-2.5 bg-zinc-50 border border-zinc-200 rounded-2xl focus:ring-2 focus:ring-black outline-none font-medium text-sm"
                />
              </div>

              <div className="mt-6 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setAdjustCard(null)}
                  className="px-5 py-2.5 border rounded-xl hover:bg-zinc-50 transition-colors font-bold text-sm text-zinc-600"
                >
                  {t.btnCancel}
                </button>
                <button
                  type="submit"
                  disabled={adjustSaving || !adjustAmount}
                  className="px-5 py-2.5 bg-black text-white rounded-xl hover:bg-gray-800 transition-colors font-bold text-sm disabled:opacity-50 flex items-center gap-2"
                >
                  {adjustSaving && <Loader2 className="w-4 h-4 animate-spin" />}
                  {t.btnConfirm}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Audit Log Modal */}
      <AuditLogModal
        isOpen={auditOpen}
        onClose={() => setAuditOpen(false)}
        entityType="gift_cards"
        entityId={auditTarget.id}
        title={t.title + ': ' + auditTarget.name}
      />
    </AdminLayout>
  );
}
