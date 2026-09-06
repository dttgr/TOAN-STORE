'use client';

import { useEffect, useState } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import AuditLogModal from '@/components/admin/AuditLogModal';
import {
  Award,
  Plus,
  Coins,
  UserCheck,
  ArrowUpRight,
  ArrowDownRight,
  RefreshCw,
  Crown,
  Edit2,
  Percent,
  TrendingUp,
  Truck,
  Sparkles,
  ShieldCheck,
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

interface LoyaltyTier {
  id: number;
  code: 'bronze' | 'silver' | 'gold' | 'platinum';
  name: string;
  minLifetimePoints: number;
  discountPercent: string;
  pointsMultiplier: string;
  freeShippingThreshold: string | null;
  benefitsJson: any;
  position: number;
  isActive: number;
  updatedAt: string;
}

export default function LoyaltyPage() {
  const { language } = useLanguage();
  const isEn = language === 'en';

  const [activeTab, setActiveTab] = useState<'transactions' | 'tiers'>('transactions');

  // Transactions State
  const [list, setList] = useState<PointTx[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showModal, setShowModal] = useState(false);

  // Tiers State
  const [tiers, setTiers] = useState<LoyaltyTier[]>([]);
  const [loadingTiers, setLoadingTiers] = useState(false);
  const [editTierModal, setEditTierModal] = useState<LoyaltyTier | null>(null);
  const [savingTier, setSavingTier] = useState(false);

  // Autocomplete customer search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [selectedCust, setSelectedCust] = useState<any | null>(null);
  const [showDropdown, setShowDropdown] = useState(false);

  // Audit Log state
  const [auditOpen, setAuditOpen] = useState(false);
  const [auditTarget, setAuditTarget] = useState<{ id: number; name: string }>({ id: 0, name: '' });

  // Form Adjust Points
  const [userId, setUserId] = useState('');
  const [points, setPoints] = useState(100);
  const [type, setType] = useState<'bonus' | 'adjust'>('bonus');
  const [description, setDescription] = useState(
    isEn ? 'Customer loyalty appreciation reward' : 'Thưởng điểm tri ân khách hàng'
  );

  useEffect(() => {
    fetchList();
    fetchTiers();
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
    setDescription(isEn ? 'Customer loyalty appreciation reward' : 'Thưởng điểm tri ân khách hàng');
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
    } catch {
      toast.error(isEn ? 'Failed to fetch point history' : 'Không thể tải lịch sử điểm');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const fetchTiers = async () => {
    setLoadingTiers(true);
    try {
      const res = await fetch('/api/admin/loyalty/tiers', { cache: 'no-store' });
      const data = await res.json();
      if (data.success) setTiers(data.data || []);
    } catch {
      toast.error(
        isEn ? 'Failed to load membership tiers' : 'Không thể tải danh sách hạng thành viên'
      );
    } finally {
      setLoadingTiers(false);
    }
  };

  const handleSavePoints = async () => {
    if (!userId || !points) {
      toast.error(
        isEn
          ? 'Please select a customer and enter points'
          : 'Vui lòng chọn khách hàng và nhập số điểm'
      );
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
        toast.success(isEn ? 'Points adjusted successfully' : 'Điều chỉnh điểm thành công');
        setShowModal(false);
        fetchList();
      } else {
        toast.error(
          data.message || (isEn ? 'Failed to adjust points' : 'Điều chỉnh điểm thất bại')
        );
      }
    } catch {
      toast.error(isEn ? 'Server connection error' : 'Lỗi kết nối máy chủ');
    }
  };

  const handleSaveTier = async () => {
    if (!editTierModal) return;
    setSavingTier(true);
    try {
      const res = await fetch('/api/admin/loyalty/tiers', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editTierModal),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toast.success(
          isEn ? 'Tier settings updated successfully' : 'Cập nhật quyền lợi hạng thành công'
        );
        setEditTierModal(null);
        fetchTiers();
      } else {
        toast.error(data.message || (isEn ? 'Failed to update tier' : 'Cập nhật thất bại'));
      }
    } catch {
      toast.error(isEn ? 'Server connection error' : 'Lỗi kết nối máy chủ');
    } finally {
      setSavingTier(false);
    }
  };

  const getTierTheme = (code: string) => {
    switch (code) {
      case 'platinum':
        return {
          bg: 'bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white',
          badge: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30',
          accent: 'text-indigo-400',
          iconBg: 'bg-indigo-500/20 text-indigo-300',
        };
      case 'gold':
        return {
          bg: 'bg-gradient-to-br from-amber-500/10 via-yellow-500/10 to-amber-600/10 text-zinc-900 border-amber-300',
          badge: 'bg-amber-100 text-amber-800 border-amber-200',
          accent: 'text-amber-600',
          iconBg: 'bg-amber-500 text-white',
        };
      case 'silver':
        return {
          bg: 'bg-gradient-to-br from-zinc-100 to-slate-100 text-zinc-900 border-zinc-200',
          badge: 'bg-slate-200 text-slate-700 border-slate-300',
          accent: 'text-slate-600',
          iconBg: 'bg-slate-400 text-white',
        };
      default: // bronze
        return {
          bg: 'bg-gradient-to-br from-orange-50 to-amber-50 text-zinc-900 border-orange-200',
          badge: 'bg-orange-100 text-orange-800 border-orange-200',
          accent: 'text-orange-600',
          iconBg: 'bg-orange-400 text-white',
        };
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
              <h1 className="text-xl font-bold text-zinc-900">
                {isEn ? 'Loyalty & Membership System' : 'Hệ thống Tích điểm & Hạng Hội viên'}
              </h1>
              <p className="text-xs text-zinc-500 mt-0.5">
                {isEn
                  ? 'Manage point transactions, customer tiers and reward policies'
                  : 'Quản lý lịch sử tích/đổi điểm, hạng thành viên và chính sách ưu đãi'}
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => {
                fetchList();
                fetchTiers();
              }}
              disabled={refreshing}
              className="flex items-center gap-2 px-4 py-2 bg-zinc-100 hover:bg-zinc-200 text-zinc-800 rounded-xl transition-all font-semibold text-sm disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
              {isEn ? 'Refresh' : 'Làm mới'}
            </button>
            <button
              onClick={openAdjustModal}
              className="flex items-center justify-center gap-2 px-4 py-2.5 bg-black text-white rounded-xl hover:bg-zinc-800 transition-all font-medium text-sm shadow-sm"
            >
              <Plus className="w-4 h-4" /> {isEn ? 'Adjust Points' : 'Thưởng / Trừ Điểm'}
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-zinc-200 gap-2">
          <button
            onClick={() => setActiveTab('transactions')}
            className={`flex items-center gap-2 px-5 py-3 text-sm font-bold transition-all border-b-2 -mb-px ${
              activeTab === 'transactions'
                ? 'border-black text-black'
                : 'border-transparent text-zinc-500 hover:text-zinc-800'
            }`}
          >
            <Coins className="w-4 h-4" />
            {isEn ? 'Point Transactions History' : 'Lịch sử Giao dịch Điểm'}
          </button>
          <button
            onClick={() => setActiveTab('tiers')}
            className={`flex items-center gap-2 px-5 py-3 text-sm font-bold transition-all border-b-2 -mb-px ${
              activeTab === 'tiers'
                ? 'border-black text-black'
                : 'border-transparent text-zinc-500 hover:text-zinc-800'
            }`}
          >
            <Crown className="w-4 h-4" />
            {isEn ? 'Membership Tiers Policy' : 'Cấu hình Quyền lợi Hạng Hội viên'}
          </button>
        </div>

        {/* TAB 1: POINT TRANSACTIONS */}
        {activeTab === 'transactions' && (
          <div className="space-y-6">
            {/* Overview Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-white p-5 rounded-2xl border border-zinc-100 shadow-sm flex items-center gap-4">
                <div className="p-3 bg-amber-50 text-amber-600 rounded-xl">
                  <Coins className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-xs text-zinc-400 font-bold uppercase">
                    {isEn ? 'Point Earning Rule' : 'Quy tắc Tích điểm'}
                  </p>
                  <h3 className="text-lg font-black text-zinc-900 mt-0.5">
                    {isEn ? '10,000 VND = 1 Point' : '10.000đ = 1 Điểm'}
                  </h3>
                </div>
              </div>
              <div className="bg-white p-5 rounded-2xl border border-zinc-100 shadow-sm flex items-center gap-4">
                <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
                  <UserCheck className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-xs text-zinc-400 font-bold uppercase">
                    {isEn ? 'Point Redemption' : 'Quy tắc Đổi điểm'}
                  </p>
                  <h3 className="text-lg font-black text-zinc-900 mt-0.5">
                    {isEn ? '1 Point = 100 VND' : '1 Điểm = 100đ giảm giá'}
                  </h3>
                </div>
              </div>
              <div className="bg-white p-5 rounded-2xl border border-zinc-100 shadow-sm flex items-center gap-4">
                <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl">
                  <Crown className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-xs text-zinc-400 font-bold uppercase">
                    {isEn ? 'Available Tiers' : 'Hạng Hội viên'}
                  </p>
                  <h3 className="text-sm font-bold text-zinc-800 mt-0.5">
                    Bronze • Silver • Gold • Platinum
                  </h3>
                </div>
              </div>
            </div>

            {/* Transactions Table */}
            <div className="bg-white rounded-2xl border border-zinc-100 shadow-sm overflow-hidden">
              <div className="p-4 border-b border-zinc-100 bg-zinc-50/50 flex justify-between items-center">
                <h3 className="font-bold text-zinc-800 text-sm">
                  {isEn ? 'Recent Point Activity' : 'Nhật ký biến động điểm gần đây'}
                </h3>
                <button
                  onClick={fetchList}
                  className="text-xs text-zinc-500 hover:text-black flex items-center gap-1"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> {isEn ? 'Reload' : 'Tải lại'}
                </button>
              </div>

              {loading ? (
                <div className="flex justify-center items-center h-48">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-black" />
                </div>
              ) : list.length === 0 ? (
                <div className="text-center py-16 text-zinc-400 italic text-sm">
                  {isEn ? 'No transaction records found' : 'Chưa có giao dịch điểm nào'}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-zinc-50 border-b border-zinc-100 text-xs font-bold text-zinc-500 uppercase tracking-wider">
                      <tr>
                        <th className="p-4">{isEn ? 'Customer' : 'Khách hàng'}</th>
                        <th className="p-4">{isEn ? 'Action Type' : 'Loại giao dịch'}</th>
                        <th className="p-4">{isEn ? 'Points Change' : 'Biến động'}</th>
                        <th className="p-4">{isEn ? 'Reason / Notes' : 'Lý do / Ghi chú'}</th>
                        <th className="p-4 text-right">{isEn ? 'Timestamp' : 'Thời gian'}</th>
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
                                ? isEn
                                  ? 'Earned'
                                  : 'Tích điểm'
                                : item.type === 'bonus'
                                  ? isEn
                                    ? 'Bonus'
                                    : 'Thưởng điểm'
                                  : item.type === 'redeem'
                                    ? isEn
                                      ? 'Redeemed'
                                      : 'Tiêu điểm'
                                    : isEn
                                      ? 'Adjusted'
                                      : 'Điều chỉnh'}
                            </span>
                          </td>
                          <td
                            className={`p-4 font-black text-base ${
                              item.points > 0 ? 'text-emerald-600' : 'text-rose-600'
                            }`}
                          >
                            {item.points > 0 ? `+${item.points}` : item.points} pts
                          </td>
                          <td className="p-4 text-xs text-zinc-600 font-medium">
                            {item.description || '—'}{' '}
                            {item.orderId && (
                              <span className="text-zinc-400 font-mono">(Đơn #{item.orderId})</span>
                            )}
                          </td>
                          <td className="p-4 text-right text-xs text-zinc-400 font-mono">
                            {new Date(item.createdAt).toLocaleString(isEn ? 'en-US' : 'vi-VN')}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: MEMBERSHIP TIERS SETTINGS */}
        {activeTab === 'tiers' && (
          <div className="space-y-6">
            <div className="bg-amber-50 border border-amber-200/80 p-4 rounded-2xl text-xs text-amber-900 flex items-start gap-3">
              <Sparkles className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold">
                  {isEn ? 'Dynamic Policy Note: ' : 'Lưu ý Chính sách Động: '}
                </span>
                {isEn
                  ? 'Changes made to tier discount percentages, point multipliers, and free shipping thresholds apply immediately across the entire store without redeploying code.'
                  : 'Mọi thay đổi về % giảm giá, hệ số nhân điểm và ngưỡng miễn phí vận chuyển sẽ có hiệu lực ngay lập tức trên toàn hệ thống mà không cần build lại ứng dụng.'}
              </div>
            </div>

            {loadingTiers ? (
              <div className="flex justify-center items-center h-48">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-black" />
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {tiers.map((tier) => {
                  const theme = getTierTheme(tier.code);
                  return (
                    <div
                      key={tier.id}
                      className={`p-6 rounded-3xl border shadow-sm transition-all flex flex-col justify-between ${theme.bg}`}
                    >
                      <div className="space-y-4">
                        {/* Header */}
                        <div className="flex items-center justify-between">
                          <div className={`p-3 rounded-2xl shadow-xs ${theme.iconBg}`}>
                            <Crown className="w-6 h-6" />
                          </div>
                          <span
                            className={`text-xs font-black uppercase tracking-wider px-3 py-1 rounded-full border ${theme.badge}`}
                          >
                            {tier.code}
                          </span>
                        </div>

                        {/* Title */}
                        <div>
                          <h3 className="text-xl font-black">{tier.name}</h3>
                          <p className="text-xs opacity-75 font-medium mt-0.5">
                            {isEn ? 'Min. Lifetime Points:' : 'Ngưỡng điểm tích lũy:'}{' '}
                            <span className="font-bold">
                              {Number(tier.minLifetimePoints).toLocaleString()} pts
                            </span>
                          </p>
                        </div>

                        {/* Benefits list */}
                        <div className="space-y-2.5 pt-2 border-t border-black/10 text-xs">
                          <div className="flex items-center justify-between">
                            <span className="flex items-center gap-1.5 opacity-80">
                              <Percent className="w-4 h-4" />{' '}
                              {isEn ? 'Store Discount:' : 'Giảm giá thành viên:'}
                            </span>
                            <span className="font-black text-sm">
                              {Number(tier.discountPercent)}%
                            </span>
                          </div>

                          <div className="flex items-center justify-between">
                            <span className="flex items-center gap-1.5 opacity-80">
                              <TrendingUp className="w-4 h-4" />{' '}
                              {isEn ? 'Points Multiplier:' : 'Hệ số tích điểm:'}
                            </span>
                            <span className="font-black text-sm">
                              x{Number(tier.pointsMultiplier).toFixed(2)}
                            </span>
                          </div>

                          <div className="flex items-center justify-between">
                            <span className="flex items-center gap-1.5 opacity-80">
                              <Truck className="w-4 h-4" />{' '}
                              {isEn ? 'Free Shipping:' : 'Freeship từ:'}
                            </span>
                            <span className="font-bold text-xs">
                              {tier.freeShippingThreshold
                                ? Number(tier.freeShippingThreshold) === 0
                                  ? isEn
                                    ? 'All Orders'
                                    : 'Mọi đơn'
                                  : `${Number(tier.freeShippingThreshold).toLocaleString()}đ`
                                : isEn
                                  ? 'Standard'
                                  : 'Theo chuẩn'}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Action Button */}
                      <button
                        onClick={() => setEditTierModal({ ...tier })}
                        className="mt-6 w-full flex items-center justify-center gap-2 py-2.5 bg-black/90 hover:bg-black text-white rounded-xl text-xs font-bold transition-all shadow-xs"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                        {isEn ? 'Edit Tier Policy' : 'Cấu hình Quyền lợi'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Modal Edit Tier Policy */}
        {editTierModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
            <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full p-6 space-y-5">
              <div className="flex items-center justify-between border-b pb-4">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-amber-500 text-white rounded-xl">
                    <Crown className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-lg font-black text-zinc-900">
                      {isEn
                        ? `Edit Tier: ${editTierModal.name}`
                        : `Cấu hình Hạng: ${editTierModal.name}`}
                    </h2>
                    <p className="text-xs text-zinc-500 font-mono uppercase">
                      {editTierModal.code}
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-4 text-sm">
                <div>
                  <label className="block text-xs font-bold uppercase text-zinc-600 mb-1">
                    {isEn ? 'Display Name' : 'Tên hiển thị'}
                  </label>
                  <input
                    type="text"
                    value={editTierModal.name}
                    onChange={(e) => setEditTierModal({ ...editTierModal, name: e.target.value })}
                    className="w-full text-sm border border-zinc-200 rounded-xl px-3.5 py-2.5 font-bold text-zinc-900 focus:outline-none focus:ring-2 focus:ring-black/10"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase text-zinc-600 mb-1">
                      {isEn ? 'Min. Lifetime Points' : 'Điểm tích lũy tối thiểu'}
                    </label>
                    <input
                      type="number"
                      value={editTierModal.minLifetimePoints}
                      onChange={(e) =>
                        setEditTierModal({
                          ...editTierModal,
                          minLifetimePoints: Number(e.target.value),
                        })
                      }
                      className="w-full text-sm border border-zinc-200 rounded-xl px-3.5 py-2.5 font-bold text-zinc-900 focus:outline-none focus:ring-2 focus:ring-black/10"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase text-zinc-600 mb-1">
                      {isEn ? 'Discount Percentage (%)' : '% Giảm giá thành viên'}
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      max="100"
                      value={editTierModal.discountPercent}
                      onChange={(e) =>
                        setEditTierModal({ ...editTierModal, discountPercent: e.target.value })
                      }
                      className="w-full text-sm border border-zinc-200 rounded-xl px-3.5 py-2.5 font-bold text-emerald-600 focus:outline-none focus:ring-2 focus:ring-black/10"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase text-zinc-600 mb-1">
                      {isEn ? 'Points Multiplier' : 'Hệ số nhân điểm'}
                    </label>
                    <input
                      type="number"
                      step="0.05"
                      min="1"
                      value={editTierModal.pointsMultiplier}
                      onChange={(e) =>
                        setEditTierModal({ ...editTierModal, pointsMultiplier: e.target.value })
                      }
                      className="w-full text-sm border border-zinc-200 rounded-xl px-3.5 py-2.5 font-bold text-indigo-600 focus:outline-none focus:ring-2 focus:ring-black/10"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase text-zinc-600 mb-1">
                      {isEn ? 'Free Shipping Threshold (VND)' : 'Ngưỡng Freeship (VNĐ)'}
                    </label>
                    <input
                      type="number"
                      value={editTierModal.freeShippingThreshold || ''}
                      placeholder={
                        isEn ? 'Leave empty for standard' : 'Để trống nếu không freeship'
                      }
                      onChange={(e) =>
                        setEditTierModal({
                          ...editTierModal,
                          freeShippingThreshold: e.target.value ? e.target.value : null,
                        })
                      }
                      className="w-full text-sm border border-zinc-200 rounded-xl px-3.5 py-2.5 font-bold text-zinc-900 focus:outline-none focus:ring-2 focus:ring-black/10"
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t">
                <button
                  type="button"
                  onClick={() => setEditTierModal(null)}
                  className="px-5 py-2.5 border border-zinc-200 rounded-xl text-xs font-bold hover:bg-zinc-50"
                >
                  {isEn ? 'Cancel' : 'Hủy bỏ'}
                </button>
                <button
                  type="button"
                  disabled={savingTier}
                  onClick={handleSaveTier}
                  className="px-6 py-2.5 bg-black text-white rounded-xl text-xs font-black hover:bg-zinc-800 disabled:opacity-50 flex items-center gap-2"
                >
                  {savingTier && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                  {isEn ? 'Save Changes' : 'Lưu Cấu hình'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Modal Adjust Points */}
        {showModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
            <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 space-y-4">
              <h2 className="text-lg font-bold text-zinc-900 border-b pb-3">
                {isEn ? 'Adjust Customer Points' : 'Điều chỉnh điểm khách hàng'}
              </h2>
              <div className="relative">
                <label className="block text-xs font-bold uppercase text-zinc-600 mb-1">
                  {isEn ? 'Select Customer' : 'Chọn khách hàng'}
                </label>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => handleSearchCustomer(e.target.value)}
                  onFocus={() => {
                    if (searchResults.length > 0) setShowDropdown(true);
                  }}
                  placeholder={
                    isEn ? 'Search by email or name...' : 'Nhập email hoặc tên khách hàng...'
                  }
                  className="w-full text-sm border border-zinc-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-black/10 font-medium"
                />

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

                {selectedCust && (
                  <div className="mt-3 bg-zinc-50 border border-zinc-200/60 p-3 rounded-xl space-y-1 text-xs">
                    <div className="flex justify-between">
                      <span className="text-zinc-500 font-medium">
                        {isEn ? 'Customer:' : 'Khách hàng:'}
                      </span>
                      <span className="font-bold text-zinc-800">
                        #{selectedCust.id} - {selectedCust.fullName}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-zinc-500 font-medium">Email:</span>
                      <span className="font-mono text-zinc-600">{selectedCust.email || '—'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-zinc-500 font-medium">
                        {isEn ? 'Current Points:' : 'Điểm hiện tại:'}
                      </span>
                      <span className="font-black text-amber-600">
                        {selectedCust.availablePoints || 0} pts
                      </span>
                    </div>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-zinc-600 mb-1">
                    {isEn ? 'Points Amount' : 'Số điểm'}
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
                    {isEn ? 'Type' : 'Phân loại'}
                  </label>
                  <select
                    value={type}
                    onChange={(e: any) => setType(e.target.value)}
                    className="w-full text-sm border border-zinc-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-black/10 font-bold"
                  >
                    <option value="bonus">{isEn ? 'Reward Bonus (+)' : 'Thưởng điểm (+)'}</option>
                    <option value="adjust">{isEn ? 'Manual Adjust' : 'Điều chỉnh thủ công'}</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-zinc-600 mb-1">
                  {isEn ? 'Reason / Notes' : 'Lý do / Diễn giải'}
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
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 border border-zinc-200 rounded-xl text-xs font-medium hover:bg-zinc-50"
                >
                  {isEn ? 'Cancel' : 'Hủy bỏ'}
                </button>
                <button
                  type="button"
                  onClick={handleSavePoints}
                  className="px-5 py-2 bg-black text-white rounded-xl text-xs font-bold hover:bg-zinc-800"
                >
                  {isEn ? 'Confirm' : 'Xác nhận'}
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
