'use client';

import { useEffect, useState } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import {
  Gift,
  Plus,
  Search,
  RefreshCw,
  CheckCircle2,
  Clock,
  XCircle,
  ToggleLeft,
  ToggleRight,
  Trash2,
  Edit2,
  Users,
  Coins,
  Sparkles,
  ExternalLink,
  Filter,
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useLanguage } from '@/contexts/LanguageContext';

interface ReferralCodeItem {
  id: number;
  userId: number;
  code: string;
  rewardType: 'points' | 'voucher' | 'fixed_amount';
  referrerRewardValue: string;
  referredRewardValue: string;
  maxUses: number | null;
  useCount: number;
  isActive: number;
  expiresAt: string | null;
  createdAt: string;
  ownerName?: string;
  ownerEmail?: string;
}

interface ReferralLogItem {
  id: number;
  referralCodeId: number;
  referrerUserId: number;
  referredUserId: number;
  status: 'pending' | 'qualified' | 'rewarded' | 'cancelled';
  qualifyingOrderId: number | null;
  referrerRewardedAt: string | null;
  referredRewardedAt: string | null;
  createdAt: string;
  code: string;
  rewardType: string;
  referrerRewardValue: string;
  referredRewardValue: string;
  orderTotal?: string;
  orderStatus?: string;
}

export default function AdminReferralsPage() {
  const { language } = useLanguage();
  const isEn = language === 'en';

  const [activeTab, setActiveTab] = useState<'codes' | 'logs'>('codes');

  // Stats
  const [stats, setStats] = useState({
    totalCodes: 0,
    totalReferrals: 0,
    totalRewarded: 0,
    totalPending: 0,
  });

  // Codes Tab State
  const [codes, setCodes] = useState<ReferralCodeItem[]>([]);
  const [loadingCodes, setLoadingCodes] = useState(true);
  const [searchCode, setSearchCode] = useState('');

  // Logs Tab State
  const [logs, setLogs] = useState<ReferralLogItem[]>([]);
  const [loadingLogs, setLoadingLogs] = useState(false);

  const [refreshing, setRefreshing] = useState(false);

  // Create Code Modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [userSearchQuery, setUserSearchQuery] = useState('');
  const [userSearchResults, setUserSearchResults] = useState<any[]>([]);
  const [selectedUser, setSelectedUser] = useState<any | null>(null);
  const [showUserDropdown, setShowUserDropdown] = useState(false);

  const [newCodeForm, setNewCodeForm] = useState({
    code: '',
    rewardType: 'points',
    referrerRewardValue: '500',
    referredRewardValue: '200',
    maxUses: '',
    expiresAt: '',
  });
  const [creatingCode, setCreatingCode] = useState(false);

  // Edit Code Modal
  const [editCodeModal, setEditCodeModal] = useState<ReferralCodeItem | null>(null);
  const [savingEditCode, setSavingEditCode] = useState(false);

  useEffect(() => {
    fetchCodes();
    fetchLogs();
  }, []);

  const fetchCodes = async () => {
    setLoadingCodes(true);
    setRefreshing(true);
    try {
      const res = await fetch(
        `/api/admin/referrals?mode=codes&search=${encodeURIComponent(searchCode)}`,
        {
          cache: 'no-store',
        }
      );
      const data = await res.json();
      if (data.success) {
        setCodes(data.data.data || []);
        if (data.data.stats) setStats(data.data.stats);
      }
    } catch {
      toast.error(
        isEn ? 'Failed to fetch referral codes' : 'Không thể tải danh sách mã giới thiệu'
      );
    } finally {
      setLoadingCodes(false);
      setRefreshing(false);
    }
  };

  const fetchLogs = async () => {
    setLoadingLogs(true);
    try {
      const res = await fetch('/api/admin/referrals?mode=referrals', { cache: 'no-store' });
      const data = await res.json();
      if (data.success) {
        setLogs(data.data.data || []);
        if (data.data.stats) setStats(data.data.stats);
      }
    } catch {
      toast.error(isEn ? 'Failed to fetch referral logs' : 'Không thể tải nhật ký giới thiệu');
    } finally {
      setLoadingLogs(false);
    }
  };

  const handleSearchUser = async (query: string) => {
    setUserSearchQuery(query);
    if (!query.trim()) {
      setUserSearchResults([]);
      setShowUserDropdown(false);
      return;
    }
    try {
      const res = await fetch(`/api/admin/loyalty?mode=users&search=${encodeURIComponent(query)}`);
      const data = await res.json();
      if (data.success) {
        setUserSearchResults(data.data || []);
        setShowUserDropdown(true);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleCreateCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser) {
      toast.error(
        isEn
          ? 'Please select a user to own this referral code'
          : 'Vui lòng chọn khách hàng sở hữu mã'
      );
      return;
    }
    if (!newCodeForm.code.trim()) {
      toast.error(isEn ? 'Please enter a referral code' : 'Vui lòng nhập mã giới thiệu');
      return;
    }

    setCreatingCode(true);
    try {
      const res = await fetch('/api/admin/referrals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: selectedUser.id,
          code: newCodeForm.code,
          rewardType: newCodeForm.rewardType,
          referrerRewardValue: newCodeForm.referrerRewardValue,
          referredRewardValue: newCodeForm.referredRewardValue,
          maxUses: newCodeForm.maxUses ? Number(newCodeForm.maxUses) : null,
          expiresAt: newCodeForm.expiresAt || null,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toast.success(isEn ? 'Referral code created' : 'Đã tạo mã giới thiệu thành công');
        setShowCreateModal(false);
        setSelectedUser(null);
        setUserSearchQuery('');
        setNewCodeForm({
          code: '',
          rewardType: 'points',
          referrerRewardValue: '500',
          referredRewardValue: '200',
          maxUses: '',
          expiresAt: '',
        });
        fetchCodes();
      } else {
        toast.error(data.message || (isEn ? 'Failed to create code' : 'Tạo mã thất bại'));
      }
    } catch {
      toast.error(isEn ? 'Server connection error' : 'Lỗi kết nối máy chủ');
    } finally {
      setCreatingCode(false);
    }
  };

  const handleToggleCodeActive = async (codeItem: ReferralCodeItem) => {
    try {
      const res = await fetch('/api/admin/referrals', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: codeItem.id,
          isActive: codeItem.isActive === 1 ? 0 : 1,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toast.success(
          codeItem.isActive === 1
            ? isEn
              ? 'Code disabled'
              : 'Đã tắt mã giới thiệu'
            : isEn
              ? 'Code enabled'
              : 'Đã kích hoạt mã giới thiệu'
        );
        fetchCodes();
      } else {
        toast.error(data.message || (isEn ? 'Failed to update' : 'Cập nhật thất bại'));
      }
    } catch {
      toast.error(isEn ? 'Server connection error' : 'Lỗi kết nối');
    }
  };

  const handleSaveEditCode = async () => {
    if (!editCodeModal) return;
    setSavingEditCode(true);
    try {
      const res = await fetch('/api/admin/referrals', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editCodeModal.id,
          referrerRewardValue: editCodeModal.referrerRewardValue,
          referredRewardValue: editCodeModal.referredRewardValue,
          maxUses: editCodeModal.maxUses,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toast.success(isEn ? 'Code updated' : 'Đã cập nhật mã thành công');
        setEditCodeModal(null);
        fetchCodes();
      } else {
        toast.error(data.message || (isEn ? 'Failed to update' : 'Cập nhật thất bại'));
      }
    } catch {
      toast.error(isEn ? 'Server connection error' : 'Lỗi kết nối máy chủ');
    } finally {
      setSavingEditCode(false);
    }
  };

  const handleDeleteCode = async (id: number) => {
    if (
      !confirm(
        isEn
          ? 'Are you sure you want to delete this referral code?'
          : 'Bạn có chắc chắn muốn xóa mã giới thiệu này?'
      )
    ) {
      return;
    }
    try {
      const res = await fetch(`/api/admin/referrals?id=${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (res.ok && data.success) {
        toast.success(isEn ? 'Referral code deleted' : 'Đã xóa mã giới thiệu');
        fetchCodes();
      } else {
        toast.error(data.message || (isEn ? 'Failed to delete' : 'Xóa thất bại'));
      }
    } catch {
      toast.error(isEn ? 'Server error' : 'Lỗi máy chủ');
    }
  };

  const handleUpdateReferralStatus = async (
    referralId: number,
    newStatus: 'qualified' | 'rewarded' | 'cancelled'
  ) => {
    try {
      const res = await fetch('/api/admin/referrals', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update_referral_status',
          id: referralId,
          status: newStatus,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toast.success(isEn ? 'Referral status updated' : 'Đã cập nhật trạng thái duyệt thưởng');
        fetchLogs();
      } else {
        toast.error(data.message || (isEn ? 'Failed to update' : 'Cập nhật thất bại'));
      }
    } catch {
      toast.error(isEn ? 'Server error' : 'Lỗi máy chủ');
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'rewarded':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200">
            <CheckCircle2 className="w-3.5 h-3.5" />
            {isEn ? 'Rewarded' : 'Đã trả thưởng'}
          </span>
        );
      case 'qualified':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-blue-50 text-blue-700 border border-blue-200">
            <Sparkles className="w-3.5 h-3.5" />
            {isEn ? 'Qualified' : 'Đủ điều kiện'}
          </span>
        );
      case 'cancelled':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-rose-50 text-rose-700 border border-rose-200">
            <XCircle className="w-3.5 h-3.5" />
            {isEn ? 'Cancelled' : 'Đã hủy'}
          </span>
        );
      default: // pending
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-amber-50 text-amber-700 border border-amber-200">
            <Clock className="w-3.5 h-3.5" />
            {isEn ? 'Pending' : 'Chờ đơn hàng'}
          </span>
        );
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-zinc-100 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="p-3.5 bg-black text-white rounded-2xl shadow-md shadow-black/10">
              <Gift className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-black text-zinc-900">
                {isEn
                  ? 'Referral & Viral Growth Program'
                  : 'Chương trình Giới thiệu Bạn bè & Thưởng (Referral)'}
              </h1>
              <p className="text-xs text-zinc-500 font-medium mt-0.5">
                {isEn
                  ? 'Manage customer referral codes, track invites, and distribute loyalty rewards'
                  : 'Quản lý mã giới thiệu của người dùng, theo dõi đơn hàng hợp lệ và tự động phát thưởng'}
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => {
                fetchCodes();
                fetchLogs();
              }}
              disabled={refreshing}
              className="flex items-center gap-2 px-4 py-2 bg-zinc-100 hover:bg-zinc-200 text-zinc-800 rounded-xl transition-all font-bold text-xs disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              {isEn ? 'Refresh' : 'Làm mới'}
            </button>
            <button
              onClick={() => setShowCreateModal(true)}
              className="flex items-center justify-center gap-2 px-5 py-2.5 bg-black text-white rounded-xl hover:bg-zinc-800 transition-all font-bold text-xs shadow-xs"
            >
              <Plus className="w-4 h-4" /> {isEn ? 'Create Code' : 'Tạo Mã Giới Thiệu'}
            </button>
          </div>
        </div>

        {/* KPI Stats Overview */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="bg-white p-5 rounded-2xl border border-zinc-100 shadow-xs flex items-center gap-4">
            <div className="p-3 bg-zinc-100 text-zinc-800 rounded-xl">
              <Gift className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs text-zinc-400 font-bold uppercase">
                {isEn ? 'Total Codes' : 'Tổng số Mã'}
              </p>
              <h3 className="text-xl font-black text-zinc-900 mt-0.5">{stats.totalCodes}</h3>
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-zinc-100 shadow-xs flex items-center gap-4">
            <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs text-zinc-400 font-bold uppercase">
                {isEn ? 'Total Referrals' : 'Lượt Giới Thiệu'}
              </p>
              <h3 className="text-xl font-black text-zinc-900 mt-0.5">{stats.totalReferrals}</h3>
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-zinc-100 shadow-xs flex items-center gap-4">
            <div className="p-3 bg-amber-50 text-amber-600 rounded-xl">
              <Clock className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs text-zinc-400 font-bold uppercase">
                {isEn ? 'Pending / Qualifying' : 'Đang chờ duyệt'}
              </p>
              <h3 className="text-xl font-black text-amber-600 mt-0.5">{stats.totalPending}</h3>
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-zinc-100 shadow-xs flex items-center gap-4">
            <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
              <Coins className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs text-zinc-400 font-bold uppercase">
                {isEn ? 'Rewarded Successfully' : 'Đã Trả Thưởng'}
              </p>
              <h3 className="text-xl font-black text-emerald-600 mt-0.5">{stats.totalRewarded}</h3>
            </div>
          </div>
        </div>

        {/* Tab Header */}
        <div className="flex border-b border-zinc-200 gap-2">
          <button
            onClick={() => setActiveTab('codes')}
            className={`flex items-center gap-2 px-5 py-3 text-sm font-bold transition-all border-b-2 -mb-px ${
              activeTab === 'codes'
                ? 'border-black text-black'
                : 'border-transparent text-zinc-500 hover:text-zinc-800'
            }`}
          >
            <Gift className="w-4 h-4" />
            {isEn ? 'Referral Codes List' : 'Danh sách Mã Giới Thiệu'}
          </button>
          <button
            onClick={() => setActiveTab('logs')}
            className={`flex items-center gap-2 px-5 py-3 text-sm font-bold transition-all border-b-2 -mb-px ${
              activeTab === 'logs'
                ? 'border-black text-black'
                : 'border-transparent text-zinc-500 hover:text-zinc-800'
            }`}
          >
            <Users className="w-4 h-4" />
            {isEn ? 'Referral History & Rewards' : 'Nhật ký Lượt Mời & Trả Thưởng'}
          </button>
        </div>

        {/* TAB 1: REFERRAL CODES */}
        {activeTab === 'codes' && (
          <div className="space-y-4">
            {/* Search Filter */}
            <div className="flex items-center gap-3 bg-white p-3 rounded-2xl border border-zinc-100 shadow-xs">
              <Search className="w-4 h-4 text-zinc-400 ml-2" />
              <input
                type="text"
                value={searchCode}
                onChange={(e) => setSearchCode(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && fetchCodes()}
                placeholder={
                  isEn
                    ? 'Search by code, customer name or email...'
                    : 'Tìm kiếm theo mã, tên khách hàng hoặc email...'
                }
                className="flex-1 text-xs border-none outline-none font-medium"
              />
              <button
                onClick={fetchCodes}
                className="px-4 py-2 bg-zinc-900 text-white rounded-xl text-xs font-bold hover:bg-zinc-800"
              >
                {isEn ? 'Search' : 'Tìm kiếm'}
              </button>
            </div>

            {/* Table */}
            <div className="bg-white rounded-3xl border border-zinc-100 shadow-xs overflow-hidden">
              {loadingCodes ? (
                <div className="flex justify-center items-center h-48">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-black" />
                </div>
              ) : codes.length === 0 ? (
                <div className="text-center py-16 text-zinc-400 italic text-xs">
                  {isEn ? 'No referral codes found' : 'Chưa có mã giới thiệu nào'}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-zinc-50 border-b border-zinc-100 font-bold text-zinc-500 uppercase tracking-wider">
                      <tr>
                        <th className="p-4">{isEn ? 'Code' : 'Mã Giới Thiệu'}</th>
                        <th className="p-4">{isEn ? 'Owner' : 'Chủ sở hữu'}</th>
                        <th className="p-4">
                          {isEn ? 'Reward Scheme' : 'Mức thưởng (Người mời / Người được mời)'}
                        </th>
                        <th className="p-4 text-center">{isEn ? 'Usage Count' : 'Lượt đã dùng'}</th>
                        <th className="p-4">{isEn ? 'Status' : 'Trạng thái'}</th>
                        <th className="p-4 text-right">{isEn ? 'Actions' : 'Thao tác'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100">
                      {codes.map((item) => (
                        <tr key={item.id} className="hover:bg-zinc-50/60 transition-colors">
                          <td className="p-4">
                            <span className="font-mono font-black text-sm text-zinc-900 bg-zinc-100 px-2.5 py-1 rounded-lg border">
                              {item.code}
                            </span>
                          </td>
                          <td className="p-4">
                            <h4 className="font-bold text-zinc-900">
                              {item.ownerName || `User #${item.userId}`}
                            </h4>
                            <p className="text-[11px] text-zinc-400 font-mono">
                              {item.ownerEmail || '—'}
                            </p>
                          </td>
                          <td className="p-4">
                            <div className="space-y-0.5">
                              <p className="font-bold text-emerald-600">
                                🎁 {isEn ? 'Referrer:' : 'Người mời:'} +
                                {Number(item.referrerRewardValue).toLocaleString()}{' '}
                                {item.rewardType === 'points' ? 'pts' : 'đ'}
                              </p>
                              <p className="text-zinc-500">
                                ✨ {isEn ? 'Friend:' : 'Bạn mới:'} +
                                {Number(item.referredRewardValue).toLocaleString()}{' '}
                                {item.rewardType === 'points' ? 'pts' : 'đ'}
                              </p>
                            </div>
                          </td>
                          <td className="p-4 text-center">
                            <span className="font-black text-sm text-zinc-900">
                              {item.useCount}
                            </span>
                            {item.maxUses && (
                              <span className="text-zinc-400 font-medium"> / {item.maxUses}</span>
                            )}
                          </td>
                          <td className="p-4">
                            <button
                              onClick={() => handleToggleCodeActive(item)}
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-black uppercase ${
                                item.isActive === 1
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : 'bg-zinc-100 text-zinc-500 border border-zinc-200'
                              }`}
                            >
                              {item.isActive === 1
                                ? isEn
                                  ? 'Active'
                                  : 'Đang bật'
                                : isEn
                                  ? 'Disabled'
                                  : 'Đã tắt'}
                            </button>
                          </td>
                          <td className="p-4 text-right">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                onClick={() => setEditCodeModal({ ...item })}
                                className="p-2 text-zinc-500 hover:text-black hover:bg-zinc-100 rounded-xl transition-all"
                                title={isEn ? 'Edit Code' : 'Chỉnh sửa'}
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleDeleteCode(item.id)}
                                className="p-2 text-zinc-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-all"
                                title={isEn ? 'Delete Code' : 'Xóa mã'}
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
          </div>
        )}

        {/* TAB 2: REFERRAL LOGS */}
        {activeTab === 'logs' && (
          <div className="bg-white rounded-3xl border border-zinc-100 shadow-xs overflow-hidden">
            {loadingLogs ? (
              <div className="flex justify-center items-center h-48">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-black" />
              </div>
            ) : logs.length === 0 ? (
              <div className="text-center py-16 text-zinc-400 italic text-xs">
                {isEn ? 'No referral activity recorded yet' : 'Chưa có lượt giới thiệu bạn bè nào'}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-zinc-50 border-b border-zinc-100 font-bold text-zinc-500 uppercase tracking-wider">
                    <tr>
                      <th className="p-4">{isEn ? 'Referral Details' : 'Thông tin Giới thiệu'}</th>
                      <th className="p-4">{isEn ? 'Code Used' : 'Mã đã nhập'}</th>
                      <th className="p-4">{isEn ? 'Qualifying Order' : 'Đơn hàng kích hoạt'}</th>
                      <th className="p-4">{isEn ? 'Status' : 'Trạng thái'}</th>
                      <th className="p-4 text-right">{isEn ? 'Actions' : 'Thao tác Duyệt'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100">
                    {logs.map((log) => (
                      <tr key={log.id} className="hover:bg-zinc-50/60 transition-colors">
                        <td className="p-4">
                          <div className="space-y-1">
                            <p className="font-bold text-zinc-900">
                              👤 {isEn ? 'Referrer:' : 'Người mời:'}{' '}
                              <span className="font-mono text-zinc-600">
                                User #{log.referrerUserId}
                              </span>
                            </p>
                            <p className="font-bold text-zinc-900">
                              🎉 {isEn ? 'Referred Friend:' : 'Người được mời:'}{' '}
                              <span className="font-mono text-zinc-600">
                                User #{log.referredUserId}
                              </span>
                            </p>
                            <p className="text-[11px] text-zinc-400 font-mono">
                              {new Date(log.createdAt).toLocaleString(isEn ? 'en-US' : 'vi-VN')}
                            </p>
                          </div>
                        </td>
                        <td className="p-4">
                          <span className="font-mono font-black text-xs bg-zinc-100 px-2.5 py-1 rounded-lg border">
                            {log.code}
                          </span>
                        </td>
                        <td className="p-4">
                          {log.qualifyingOrderId ? (
                            <div>
                              <span className="font-bold font-mono text-blue-600">
                                #{log.qualifyingOrderId}
                              </span>
                              {log.orderTotal && (
                                <p className="text-[11px] text-zinc-500 font-medium">
                                  {Number(log.orderTotal).toLocaleString()}đ
                                </p>
                              )}
                            </div>
                          ) : (
                            <span className="text-zinc-400 italic">
                              {isEn ? 'No order yet' : 'Chưa đặt hàng'}
                            </span>
                          )}
                        </td>
                        <td className="p-4">{getStatusBadge(log.status)}</td>
                        <td className="p-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {log.status !== 'rewarded' && (
                              <button
                                onClick={() => handleUpdateReferralStatus(log.id, 'rewarded')}
                                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-[11px] shadow-xs"
                              >
                                {isEn ? 'Approve Reward' : 'Duyệt Thưởng'}
                              </button>
                            )}
                            {log.status !== 'cancelled' && log.status !== 'rewarded' && (
                              <button
                                onClick={() => handleUpdateReferralStatus(log.id, 'cancelled')}
                                className="px-3 py-1.5 bg-zinc-100 hover:bg-rose-50 hover:text-rose-600 text-zinc-600 rounded-xl font-bold text-[11px]"
                              >
                                {isEn ? 'Cancel' : 'Hủy'}
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Modal Tạo Mã Giới Thiệu */}
        {showCreateModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
            <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-6 space-y-4">
              <h2 className="text-lg font-black text-zinc-900 border-b pb-3">
                {isEn ? 'Create Custom Referral Code' : 'Tạo Mã Giới Thiệu Khách Hàng'}
              </h2>

              <form onSubmit={handleCreateCode} className="space-y-3.5 text-xs">
                {/* Chọn khách hàng sở hữu */}
                <div className="relative">
                  <label className="block font-bold uppercase text-zinc-600 mb-1">
                    {isEn ? 'Code Owner (User) *' : 'Khách hàng sở hữu mã *'}
                  </label>
                  <input
                    type="text"
                    value={userSearchQuery}
                    onChange={(e) => handleSearchUser(e.target.value)}
                    onFocus={() => {
                      if (userSearchResults.length > 0) setShowUserDropdown(true);
                    }}
                    placeholder={
                      isEn
                        ? 'Search customer email or name...'
                        : 'Nhập tên hoặc email khách hàng...'
                    }
                    className="w-full text-xs border border-zinc-200 rounded-xl p-2.5 focus:outline-none focus:ring-2 focus:ring-black/10 font-medium"
                  />

                  {showUserDropdown && userSearchResults.length > 0 && (
                    <div className="absolute z-50 left-0 right-0 mt-1 bg-white border border-zinc-200 rounded-xl shadow-xl max-h-40 overflow-y-auto divide-y divide-zinc-100">
                      {userSearchResults.map((u) => (
                        <button
                          key={u.id}
                          type="button"
                          onClick={() => {
                            setSelectedUser(u);
                            setUserSearchQuery(`${u.fullName} (${u.email || 'No Email'})`);
                            setShowUserDropdown(false);
                          }}
                          className="w-full text-left p-2.5 hover:bg-zinc-50 text-xs flex flex-col"
                        >
                          <span className="font-bold text-zinc-900">{u.fullName}</span>
                          <span className="text-zinc-400 font-mono">{u.email || u.phone}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Mã giới thiệu */}
                <div>
                  <label className="block font-bold uppercase text-zinc-600 mb-1">
                    {isEn ? 'Referral Code *' : 'Mã giới thiệu (Viết liền hoa) *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={newCodeForm.code}
                    onChange={(e) =>
                      setNewCodeForm({ ...newCodeForm, code: e.target.value.toUpperCase() })
                    }
                    placeholder="VD: TOANFRIEND2026"
                    className="w-full text-xs font-mono font-bold border border-zinc-200 rounded-xl p-2.5 focus:outline-none focus:ring-2 focus:ring-black/10 uppercase"
                  />
                </div>

                {/* Loại thưởng & Số tiền */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold uppercase text-zinc-600 mb-1">
                      {isEn ? 'Reward Type' : 'Loại thưởng'}
                    </label>
                    <select
                      value={newCodeForm.rewardType}
                      onChange={(e) =>
                        setNewCodeForm({ ...newCodeForm, rewardType: e.target.value })
                      }
                      className="w-full text-xs border border-zinc-200 rounded-xl p-2.5 focus:outline-none focus:ring-2 focus:ring-black/10 font-bold bg-white"
                    >
                      <option value="points">{isEn ? 'Points' : 'Điểm thưởng (Points)'}</option>
                      <option value="fixed_amount">{isEn ? 'Cash / VND' : 'Tiền mặt (VNĐ)'}</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold uppercase text-zinc-600 mb-1">
                      {isEn ? 'Max Uses' : 'Giới hạn lượt dùng'}
                    </label>
                    <input
                      type="number"
                      placeholder={isEn ? 'Unlimited' : 'Không giới hạn'}
                      value={newCodeForm.maxUses}
                      onChange={(e) => setNewCodeForm({ ...newCodeForm, maxUses: e.target.value })}
                      className="w-full text-xs border border-zinc-200 rounded-xl p-2.5 focus:outline-none focus:ring-2 focus:ring-black/10 font-bold"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold uppercase text-zinc-600 mb-1">
                      {isEn ? 'Referrer Reward' : 'Thưởng người mời'}
                    </label>
                    <input
                      type="number"
                      value={newCodeForm.referrerRewardValue}
                      onChange={(e) =>
                        setNewCodeForm({ ...newCodeForm, referrerRewardValue: e.target.value })
                      }
                      className="w-full text-xs border border-zinc-200 rounded-xl p-2.5 font-bold text-emerald-600 focus:outline-none focus:ring-2 focus:ring-black/10"
                    />
                  </div>
                  <div>
                    <label className="block font-bold uppercase text-zinc-600 mb-1">
                      {isEn ? 'Friend Reward' : 'Thưởng bạn mới'}
                    </label>
                    <input
                      type="number"
                      value={newCodeForm.referredRewardValue}
                      onChange={(e) =>
                        setNewCodeForm({ ...newCodeForm, referredRewardValue: e.target.value })
                      }
                      className="w-full text-xs border border-zinc-200 rounded-xl p-2.5 font-bold text-indigo-600 focus:outline-none focus:ring-2 focus:ring-black/10"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2.5 pt-4 border-t">
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(false)}
                    className="px-4 py-2 border border-zinc-200 rounded-xl text-xs font-bold hover:bg-zinc-50"
                  >
                    {isEn ? 'Cancel' : 'Hủy'}
                  </button>
                  <button
                    type="submit"
                    disabled={creatingCode}
                    className="px-5 py-2 bg-black text-white rounded-xl text-xs font-black hover:bg-zinc-800 disabled:opacity-50"
                  >
                    {creatingCode
                      ? isEn
                        ? 'Creating...'
                        : 'Đang tạo...'
                      : isEn
                        ? 'Create Code'
                        : 'Tạo mã'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal Chỉnh Sửa Mã */}
        {editCodeModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
            <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-6 space-y-4">
              <h2 className="text-lg font-black text-zinc-900 border-b pb-3">
                {isEn
                  ? `Edit Referral Code: ${editCodeModal.code}`
                  : `Chỉnh sửa Mã: ${editCodeModal.code}`}
              </h2>

              <div className="space-y-3.5 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold uppercase text-zinc-600 mb-1">
                      {isEn ? 'Referrer Reward' : 'Thưởng người mời'}
                    </label>
                    <input
                      type="number"
                      value={editCodeModal.referrerRewardValue}
                      onChange={(e) =>
                        setEditCodeModal({ ...editCodeModal, referrerRewardValue: e.target.value })
                      }
                      className="w-full text-xs border border-zinc-200 rounded-xl p-2.5 font-bold text-emerald-600 focus:outline-none focus:ring-2 focus:ring-black/10"
                    />
                  </div>
                  <div>
                    <label className="block font-bold uppercase text-zinc-600 mb-1">
                      {isEn ? 'Friend Reward' : 'Thưởng bạn mới'}
                    </label>
                    <input
                      type="number"
                      value={editCodeModal.referredRewardValue}
                      onChange={(e) =>
                        setEditCodeModal({ ...editCodeModal, referredRewardValue: e.target.value })
                      }
                      className="w-full text-xs border border-zinc-200 rounded-xl p-2.5 font-bold text-indigo-600 focus:outline-none focus:ring-2 focus:ring-black/10"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold uppercase text-zinc-600 mb-1">
                    {isEn ? 'Max Usage Limit' : 'Giới hạn số lượt dùng'}
                  </label>
                  <input
                    type="number"
                    placeholder={isEn ? 'Unlimited' : 'Không giới hạn'}
                    value={editCodeModal.maxUses || ''}
                    onChange={(e) =>
                      setEditCodeModal({
                        ...editCodeModal,
                        maxUses: e.target.value ? Number(e.target.value) : null,
                      })
                    }
                    className="w-full text-xs border border-zinc-200 rounded-xl p-2.5 font-bold text-zinc-900 focus:outline-none focus:ring-2 focus:ring-black/10"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2.5 pt-4 border-t">
                <button
                  type="button"
                  onClick={() => setEditCodeModal(null)}
                  className="px-4 py-2 border border-zinc-200 rounded-xl text-xs font-bold hover:bg-zinc-50"
                >
                  {isEn ? 'Cancel' : 'Hủy'}
                </button>
                <button
                  type="button"
                  disabled={savingEditCode}
                  onClick={handleSaveEditCode}
                  className="px-5 py-2 bg-black text-white rounded-xl text-xs font-black hover:bg-zinc-800 disabled:opacity-50"
                >
                  {savingEditCode
                    ? isEn
                      ? 'Saving...'
                      : 'Đang lưu...'
                    : isEn
                      ? 'Save Changes'
                      : 'Lưu'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
