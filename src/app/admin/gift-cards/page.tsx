'use client';

import { useEffect, useState, useMemo } from 'react';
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
  CreditCard,
  RefreshCw,
  Search,
  CheckCircle,
  AlertOctagon,
  DollarSign,
  Copy,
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
  const { language } = useLanguage();
  const isEn = language === 'en';

  const [giftCards, setGiftCards] = useState<GiftCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'used' | 'locked'>('all');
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
  }, [page, search]);

  const fetchGiftCards = async () => {
    setLoading(true);
    setRefreshing(true);
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '20',
        t: Date.now().toString(),
      });
      if (search) params.append('search', search);

      const response = await fetch(`/api/admin/gift-cards?${params}`, {
        cache: 'no-store',
      });
      const data = await response.json();

      if (data.success) {
        setGiftCards(data.data || []);
        setTotalPages(data.pagination?.totalPages || 1);
        setTotal(data.pagination?.total || 0);
      }
    } catch (error) {
      console.error('Error fetching gift cards:', error);
      toast.error(isEn ? 'Error loading gift cards' : 'Lỗi khi tải danh sách thẻ quà tặng');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const copyToClipboard = (text: string, label: string = 'mã') => {
    navigator.clipboard.writeText(text);
    toast.success(`Đã sao chép ${label} vào bộ nhớ tạm!`);
  };

  const handleDelete = async (id: number) => {
    if (
      !confirm(
        isEn
          ? 'Are you sure you want to delete this gift card?'
          : 'Bạn có chắc chắn muốn xóa thẻ quà tặng này không?'
      )
    )
      return;

    try {
      const response = await fetch(`/api/admin/gift-cards/${id}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        toast.success(isEn ? 'Gift card deleted' : 'Đã xóa thẻ quà tặng thành công');
        fetchGiftCards();
      } else {
        toast.error(isEn ? 'Failed to delete gift card' : 'Xóa thẻ thất bại');
      }
    } catch (error) {
      console.error('Error deleting gift card:', error);
      toast.error(isEn ? 'Connection error' : 'Lỗi kết nối server');
    }
  };

  const handleUnlock = async (id: number) => {
    if (!confirm(isEn ? 'Unlock this gift card?' : 'Xác nhận mở khóa thẻ quà tặng này?')) return;

    try {
      const response = await fetch(`/api/admin/gift-cards/${id}/unlock`, {
        method: 'PATCH',
      });

      if (response.ok) {
        toast.success(isEn ? 'Gift card unlocked' : 'Đã mở khóa thẻ thành công');
        fetchGiftCards();
      } else {
        const data = await response.json();
        toast.error(data.message || (isEn ? 'Failed to unlock' : 'Mở khóa thất bại'));
      }
    } catch (error) {
      console.error('Error unlocking gift card:', error);
      toast.error(isEn ? 'Connection error' : 'Lỗi kết nối');
    }
  };

  const handleLock = async (id: number) => {
    if (!confirm(isEn ? 'Lock this gift card?' : 'Xác nhận khóa thẻ quà tặng này?')) return;

    try {
      const response = await fetch(`/api/admin/gift-cards/${id}/lock`, {
        method: 'PATCH',
      });

      if (response.ok) {
        toast.success(isEn ? 'Gift card locked' : 'Đã khóa thẻ thành công');
        fetchGiftCards();
      } else {
        const data = await response.json();
        toast.error(data.message || (isEn ? 'Failed to lock' : 'Khóa thẻ thất bại'));
      }
    } catch (error) {
      console.error('Error locking gift card:', error);
      toast.error(isEn ? 'Connection error' : 'Lỗi kết nối');
    }
  };

  // 1. Xem chi tiết thẻ quà tặng (Giải mã số thẻ và PIN)
  const openDetailModal = async (card: GiftCard) => {
    setDetailLoading(true);
    setDetailCard({
      id: card.id,
      card_number: isEn ? 'Decrypting...' : 'Đang giải mã...',
      pin: isEn ? 'Decrypting...' : 'Đang giải mã...',
    });
    try {
      const response = await fetch(`/api/admin/gift-cards/${card.id}`);
      const data = await response.json();
      if (data.success && data.data) {
        setDetailCard(data.data);
      } else {
        toast.error(data.message || (isEn ? 'Failed to load details' : 'Lỗi tải chi tiết'));
        setDetailCard(null);
      }
    } catch (err) {
      console.error(err);
      toast.error(isEn ? 'Failed to load details' : 'Lỗi tải chi tiết thẻ');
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
        toast.error(isEn ? 'Failed to load transactions' : 'Lỗi tải lịch sử giao dịch');
      }
    } catch (err) {
      console.error(err);
      toast.error(isEn ? 'Connection error' : 'Lỗi kết nối');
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
      toast.error(isEn ? 'Invalid amount' : 'Số tiền không hợp lệ');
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
        toast.success(
          isEn ? 'Balance adjusted successfully' : 'Đã điều chỉnh số dư thẻ thành công'
        );
        setAdjustCard(null);
        setAdjustAmount('');
        setAdjustReason('');
        fetchGiftCards();
      } else {
        toast.error(data.message || (isEn ? 'Adjustment failed' : 'Điều chỉnh thất bại'));
      }
    } catch (err) {
      console.error(err);
      toast.error(isEn ? 'Connection error' : 'Lỗi kết nối');
    } finally {
      setAdjustSaving(false);
    }
  };

  // KPI Calculations
  const stats = useMemo(() => {
    let activeCount = 0;
    let lockedCount = 0;
    let totalValue = 0;

    giftCards.forEach((c) => {
      if (c.status === 'active') activeCount++;
      else if (c.status === 'locked') lockedCount++;
      totalValue += Number(c.current_balance || 0);
    });

    return {
      total: giftCards.length,
      active: activeCount,
      locked: lockedCount,
      totalValue,
    };
  }, [giftCards]);

  // Filtered Cards
  const filteredCards = useMemo(() => {
    return giftCards.filter((card) => {
      let matchesStatus = true;
      if (statusFilter === 'active') matchesStatus = card.status === 'active';
      else if (statusFilter === 'used') matchesStatus = card.status === 'used';
      else if (statusFilter === 'locked') matchesStatus = card.status === 'locked';

      return matchesStatus;
    });
  }, [giftCards, statusFilter]);

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold text-zinc-900 flex items-center gap-2">
              <CreditCard className="w-6 h-6 text-indigo-600" />
              {isEn ? 'Gift Cards Management' : 'Quản lý Thẻ Quà Tặng'}
            </h1>
            <p className="mt-1 text-sm text-zinc-500">
              {isEn
                ? 'Issue, track balances, lock/unlock & audit gift cards'
                : 'Phát hành, quản lý số dư, khóa/mở khóa & tra cứu lịch sử thẻ quà tặng'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={fetchGiftCards}
              disabled={refreshing}
              className="px-4 py-2.5 bg-white text-zinc-700 border border-zinc-200 rounded-xl hover:bg-zinc-50 transition-all font-semibold text-sm flex items-center gap-2 shadow-sm disabled:opacity-50"
              title={isEn ? 'Refresh Live Data' : 'Làm mới dữ liệu'}
            >
              <RefreshCw className={`w-4 h-4 text-zinc-500 ${refreshing ? 'animate-spin' : ''}`} />
              {isEn ? 'Refresh' : 'Làm mới'}
            </button>
            <Link
              href="/admin/gift-cards/new"
              className="px-5 py-2.5 bg-black text-white rounded-xl hover:bg-zinc-800 transition-all font-bold text-sm shadow-md flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              {isEn ? 'Issue New Card' : 'Phát hành thẻ mới'}
            </Link>
          </div>
        </div>

        {/* KPI Stats Header */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-2xl border border-zinc-100 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">
                {isEn ? 'Total Cards' : 'Tổng số thẻ'}
              </p>
              <p className="text-2xl font-bold text-zinc-900 mt-1">{total}</p>
            </div>
            <div className="p-3 bg-zinc-50 text-zinc-600 rounded-xl">
              <CreditCard size={20} />
            </div>
          </div>
          <div className="bg-white p-5 rounded-2xl border border-zinc-100 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-emerald-600 uppercase tracking-wider">
                {isEn ? 'Active Cards' : 'Đang hoạt động'}
              </p>
              <p className="text-2xl font-bold text-emerald-600 mt-1">{stats.active}</p>
            </div>
            <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
              <CheckCircle size={20} />
            </div>
          </div>
          <div className="bg-white p-5 rounded-2xl border border-zinc-100 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-indigo-600 uppercase tracking-wider">
                {isEn ? 'Active Balance Value' : 'Tổng số dư khả dụng'}
              </p>
              <p className="text-lg font-bold text-indigo-600 mt-1">
                {formatCurrency(stats.totalValue)}
              </p>
            </div>
            <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl">
              <DollarSign size={20} />
            </div>
          </div>
          <div className="bg-white p-5 rounded-2xl border border-zinc-100 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-rose-600 uppercase tracking-wider">
                {isEn ? 'Locked Cards' : 'Đang bị khóa'}
              </p>
              <p className="text-2xl font-bold text-rose-600 mt-1">{stats.locked}</p>
            </div>
            <div className="p-3 bg-rose-50 text-rose-600 rounded-xl">
              <AlertOctagon size={20} />
            </div>
          </div>
        </div>

        {/* Filter & Search Bar */}
        <div className="bg-white p-4 rounded-2xl border border-zinc-100 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              placeholder={isEn ? 'Search by last 4 digits...' : 'Tìm kiếm theo 4 số cuối...'}
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="w-full pl-9 pr-4 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-xs outline-none focus:border-black transition-colors"
            />
          </div>

          <div className="flex items-center gap-1 bg-zinc-100 p-1 rounded-xl w-full sm:w-auto text-xs font-bold">
            <button
              onClick={() => setStatusFilter('all')}
              className={`flex-1 sm:flex-none px-3 py-1.5 rounded-lg transition-all ${
                statusFilter === 'all'
                  ? 'bg-white text-black shadow-sm'
                  : 'text-zinc-500 hover:text-black'
              }`}
            >
              {isEn ? 'All' : 'Tất cả'} ({giftCards.length})
            </button>
            <button
              onClick={() => setStatusFilter('active')}
              className={`flex-1 sm:flex-none px-3 py-1.5 rounded-lg transition-all ${
                statusFilter === 'active'
                  ? 'bg-white text-emerald-700 shadow-sm'
                  : 'text-zinc-500 hover:text-emerald-700'
              }`}
            >
              {isEn ? 'Active' : 'Hoạt động'}
            </button>
            <button
              onClick={() => setStatusFilter('used')}
              className={`flex-1 sm:flex-none px-3 py-1.5 rounded-lg transition-all ${
                statusFilter === 'used'
                  ? 'bg-white text-sky-700 shadow-sm'
                  : 'text-zinc-500 hover:text-sky-700'
              }`}
            >
              {isEn ? 'Used' : 'Đã dùng'}
            </button>
            <button
              onClick={() => setStatusFilter('locked')}
              className={`flex-1 sm:flex-none px-3 py-1.5 rounded-lg transition-all ${
                statusFilter === 'locked'
                  ? 'bg-white text-rose-700 shadow-sm'
                  : 'text-zinc-500 hover:text-rose-700'
              }`}
            >
              {isEn ? 'Locked' : 'Bị khóa'}
            </button>
          </div>
        </div>

        {/* Cards Table */}
        <div className="bg-white rounded-3xl shadow-sm border border-zinc-100 overflow-x-auto">
          {loading ? (
            <div className="flex justify-center p-12">
              <Loader2 className="w-8 h-8 animate-spin text-zinc-400" />
            </div>
          ) : (
            <table className="min-w-full divide-y divide-zinc-100">
              <thead className="bg-zinc-50/50">
                <tr>
                  <th className="px-6 py-3 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                    {isEn ? 'Card Number' : 'Mã số thẻ'}
                  </th>
                  <th className="px-6 py-3 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                    PIN
                  </th>
                  <th className="px-6 py-3 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                    {isEn ? 'Original Value' : 'Mệnh giá ban đầu'}
                  </th>
                  <th className="px-6 py-3 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                    {isEn ? 'Current Balance' : 'Số dư hiện tại'}
                  </th>
                  <th className="px-6 py-3 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                    {isEn ? 'Status' : 'Trạng thái'}
                  </th>
                  <th className="px-6 py-3 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                    {isEn ? 'Expires' : 'Hạn dùng'}
                  </th>
                  <th className="px-6 py-3 text-center text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                    {isEn ? 'Failed Attempts' : 'Thử thất bại'}
                  </th>
                  <th className="px-6 py-3 text-right text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                    {isEn ? 'Actions' : 'Hành động'}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 bg-white">
                {filteredCards.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-6 py-12 text-center text-zinc-400 italic">
                      {isEn ? 'No gift cards found' : 'Chưa tìm thấy thẻ quà tặng nào'}
                    </td>
                  </tr>
                ) : (
                  filteredCards.map((card) => (
                    <tr key={card.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-zinc-900 select-all font-bold">
                        {card.card_number}
                      </td>
                      <td className="px-6 py-4 text-sm font-mono text-gray-400 select-all">••••</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-zinc-900 font-medium">
                        {formatCurrency(card.initial_balance)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-emerald-700 font-bold">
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
                        {card.expires_at
                          ? formatDate(card.expires_at)
                          : isEn
                            ? 'Forever'
                            : 'Vĩnh viễn'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-center text-sm">
                        <span
                          className={`font-semibold ${card.failed_attempts >= 5 ? 'text-red-600' : 'text-zinc-500'}`}
                        >
                          {card.failed_attempts || 0}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {card.status === 'locked' ? (
                            <button
                              onClick={() => handleUnlock(card.id)}
                              className="p-2 bg-emerald-50 text-emerald-600 border border-emerald-100 rounded-xl hover:bg-emerald-100 hover:text-emerald-700 transition-all"
                              title={isEn ? 'Unlock Card' : 'Mở khóa thẻ'}
                            >
                              <Unlock className="w-4 h-4" />
                            </button>
                          ) : card.status === 'active' || card.status === 'inactive' ? (
                            <button
                              onClick={() => handleLock(card.id)}
                              className="p-2 bg-amber-50 text-amber-600 border border-amber-100 rounded-xl hover:bg-amber-100 hover:text-amber-700 transition-all"
                              title={isEn ? 'Lock Card' : 'Khóa thẻ'}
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
                            title={isEn ? 'Transaction History' : 'Lịch sử giao dịch'}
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
                            title={isEn ? 'Adjust Balance' : 'Điều chỉnh số dư'}
                          >
                            <SlidersHorizontal className="w-4 h-4" />
                          </button>

                          <button
                            onClick={() => openDetailModal(card)}
                            className="p-2 bg-sky-50 text-sky-600 border border-sky-100 rounded-xl hover:bg-sky-100 hover:text-sky-700 transition-all"
                            title={isEn ? 'View Credentials' : 'Xem thông tin chi tiết'}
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
                            title={isEn ? 'Audit Logs' : 'Nhật ký Action'}
                          >
                            <ClipboardList className="w-4 h-4" />
                          </button>

                          <button
                            onClick={() => handleDelete(card.id)}
                            className="p-2 bg-red-50 text-red-600 border border-red-100 rounded-xl hover:bg-red-100 hover:text-red-700 transition-all"
                            title={isEn ? 'Delete' : 'Xóa'}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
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
              {isEn ? 'Previous' : 'Trang trước'}
            </button>
            <span className="px-4 py-2 text-sm text-zinc-600 font-bold">
              {page} / {totalPages}
            </span>
            <button
              onClick={() => setPage(Math.min(totalPages, page + 1))}
              disabled={page === totalPages}
              className="px-4 py-2 bg-zinc-50 text-zinc-700 border border-zinc-200 rounded-xl hover:bg-zinc-100 transition-all font-bold disabled:opacity-50 disabled:hover:bg-zinc-50 text-sm"
            >
              {isEn ? 'Next' : 'Trang sau'}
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

            <h3 className="text-xl font-bold text-zinc-950 mb-4">
              {isEn ? 'Gift Card Credentials' : 'Chi Tiết Thẻ Quà Tặng'}
            </h3>

            {detailLoading ? (
              <div className="flex flex-col items-center justify-center py-10 gap-2">
                <Loader2 className="w-8 h-8 animate-spin text-zinc-500" />
                <span className="text-sm text-zinc-400">
                  {isEn ? 'Decrypting credentials...' : 'Đang giải mã số thẻ & PIN...'}
                </span>
              </div>
            ) : (
              <div className="space-y-4 text-zinc-900">
                <div className="bg-zinc-50 p-4 rounded-2xl border border-zinc-100 space-y-3 font-mono">
                  <div>
                    <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest block">
                      {isEn ? 'Card Number' : 'Mã số thẻ (16 số)'}
                    </span>
                    <div className="flex items-center justify-between mt-1">
                      <span className="text-base font-bold text-zinc-900 select-all tracking-wider">
                        {detailCard.card_number}
                      </span>
                      <button
                        type="button"
                        onClick={() => copyToClipboard(detailCard.card_number, 'mã số thẻ')}
                        className="text-xs bg-white px-2.5 py-1 rounded-md border border-zinc-200 hover:bg-zinc-100 font-sans font-semibold text-zinc-700 transition-colors inline-flex items-center gap-1.5"
                      >
                        <Copy className="w-3.5 h-3.5 text-zinc-500" />
                        Copy Số thẻ
                      </button>
                    </div>
                  </div>
                  <div className="h-px bg-zinc-200/50" />
                  <div>
                    <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest block">
                      PIN
                    </span>
                    <div className="flex items-center justify-between mt-1">
                      <span className="text-base font-bold text-zinc-900 select-all tracking-widest">
                        {detailCard.pin}
                      </span>
                      <button
                        type="button"
                        onClick={() => copyToClipboard(detailCard.pin, 'mã PIN')}
                        className="text-xs bg-white px-2.5 py-1 rounded-md border border-zinc-200 hover:bg-zinc-100 font-sans font-semibold text-zinc-700 transition-colors inline-flex items-center gap-1.5"
                      >
                        <Copy className="w-3.5 h-3.5 text-zinc-500" />
                        Copy PIN
                      </button>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 text-sm font-medium">
                  <div>
                    <span className="text-[10px] font-bold text-zinc-400 uppercase block">
                      {isEn ? 'Current Balance' : 'Số dư hiện tại'}
                    </span>
                    <span className="text-emerald-600 font-bold">
                      {formatCurrency(detailCard.current_balance)}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-zinc-400 uppercase block">
                      {isEn ? 'Original Value' : 'Mệnh giá ban đầu'}
                    </span>
                    <span className="text-zinc-500">
                      {formatCurrency(detailCard.initial_balance)}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-zinc-400 uppercase block">
                      {isEn ? 'Status' : 'Trạng thái'}
                    </span>
                    <span className="capitalize font-bold text-zinc-800">{detailCard.status}</span>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-zinc-400 uppercase block">
                      {isEn ? 'Expires' : 'Hạn dùng'}
                    </span>
                    <span>
                      {detailCard.expires_at
                        ? formatDate(detailCard.expires_at)
                        : isEn
                          ? 'Forever'
                          : 'Vĩnh viễn'}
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
                {isEn ? 'Close' : 'Đóng'}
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

            <h3 className="text-xl font-bold text-zinc-900 mb-2">
              {isEn ? 'Transaction History' : 'Lịch Sử Giao Dịch Thẻ'}
            </h3>
            <p className="text-xs text-zinc-400 font-mono mb-4">
              {isEn ? `Card: ${historyCard.card_number}` : `Thẻ: ${historyCard.card_number}`}
            </p>

            <div className="flex-1 overflow-y-auto min-h-[300px]">
              {historyLoading ? (
                <div className="flex items-center justify-center h-60">
                  <Loader2 className="w-8 h-8 animate-spin text-zinc-500" />
                </div>
              ) : historyTxs.length === 0 ? (
                <div className="flex items-center justify-center h-60 text-zinc-400">
                  {isEn ? 'No transaction logs found' : 'Chưa có lịch sử giao dịch nào'}
                </div>
              ) : (
                <table className="min-w-full divide-y divide-zinc-100 text-sm">
                  <thead className="bg-zinc-50">
                    <tr>
                      <th className="px-4 py-2.5 text-left text-xs font-bold text-zinc-500 uppercase">
                        {isEn ? 'Time' : 'Thời gian'}
                      </th>
                      <th className="px-4 py-2.5 text-left text-xs font-bold text-zinc-500 uppercase">
                        {isEn ? 'Type' : 'Loại'}
                      </th>
                      <th className="px-4 py-2.5 text-right text-xs font-bold text-zinc-500 uppercase">
                        {isEn ? 'Amount' : 'Số tiền'}
                      </th>
                      <th className="px-4 py-2.5 text-right text-xs font-bold text-zinc-500 uppercase">
                        {isEn ? 'Balance After' : 'Số dư sau GD'}
                      </th>
                      <th className="px-4 py-2.5 text-left text-xs font-bold text-zinc-500 uppercase">
                        {isEn ? 'Note' : 'Ghi chú'}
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
                {isEn ? 'Close' : 'Đóng'}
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

            <h3 className="text-xl font-bold text-zinc-900 mb-2">
              {isEn ? 'Adjust Card Balance' : 'Điều Chỉnh Số Dư Thẻ'}
            </h3>
            <p className="text-xs text-zinc-400 font-mono mb-4">
              {isEn
                ? `Card: ${adjustCard.card_number} | Balance: ${formatCurrency(adjustCard.current_balance)}`
                : `Thẻ: ${adjustCard.card_number} | Số dư: ${formatCurrency(adjustCard.current_balance)}`}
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
                  {isEn ? '+ Add Funds' : '+ Cộng thêm tiền'}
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
                  {isEn ? '- Subtract Funds' : '- Trừ bớt tiền'}
                </button>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">
                  {isEn ? 'Adjustment Amount (VND)' : 'Số tiền điều chỉnh (VND)'}
                </label>
                <input
                  type="number"
                  placeholder="VD: 500000"
                  required
                  value={adjustAmount}
                  onChange={(e) => setAdjustAmount(e.target.value)}
                  className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-2xl focus:ring-2 focus:ring-black outline-none font-bold text-lg"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">
                  {isEn ? 'Reason / Notes' : 'Lý do điều chỉnh'}
                </label>
                <textarea
                  placeholder={
                    isEn
                      ? 'e.g. Compensation / Order refund'
                      : 'VD: Đổi trả đơn hàng / Đền bù sự cố'
                  }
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
                  {isEn ? 'Cancel' : 'Hủy bỏ'}
                </button>
                <button
                  type="submit"
                  disabled={adjustSaving || !adjustAmount}
                  className="px-5 py-2.5 bg-black text-white rounded-xl hover:bg-gray-800 transition-colors font-bold text-sm disabled:opacity-50 flex items-center gap-2"
                >
                  {adjustSaving && <Loader2 className="w-4 h-4 animate-spin" />}
                  {isEn ? 'Confirm' : 'Xác nhận'}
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
        title={(isEn ? 'Gift Card Log: ' : 'Nhật ký thẻ: ') + auditTarget.name}
      />
    </AdminLayout>
  );
}
