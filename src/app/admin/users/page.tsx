'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import AdminLayout from '@/components/admin/AdminLayout';
import { formatDate } from '@/lib/utils/date-utils';
import { HasPermission } from '@/contexts/AdminAuthContext';
import AuditLogModal from '@/components/admin/AuditLogModal';
import TableSkeleton from '@/components/admin/TableSkeleton';
import {
  History,
  Eye,
  Ban,
  UserCheck,
  Trash2,
  Download,
  CheckSquare,
  Square,
  X,
  ToggleLeft,
  ToggleRight,
  Plus,
  Edit,
  Sparkles,
  Gift,
  Settings2,
  Loader2,
  RefreshCw,
  User as UserIcon,
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useLanguage } from '@/contexts/LanguageContext';

interface User {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  phone: string;
  isActive: number;
  isBanned: number;
  membershipTier: string;
  avatarUrl: string;
  createdAt: string;
}

export default function AdminUsersPage() {
  const { language, t: globalT } = useLanguage();
  const isEn = language === 'en';
  const t = globalT.admin.users;

  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState(search);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  // Edit User Modal State
  const [editModal, setEditModal] = useState<{
    open: boolean;
    user: User | null;
    firstName: string;
    lastName: string;
    phone: string;
    membershipTier: string;
    isBanned: number;
    saving: boolean;
  }>({
    open: false,
    user: null,
    firstName: '',
    lastName: '',
    phone: '',
    membershipTier: 'bronze',
    isBanned: 0,
    saving: false,
  });

  // AI Customer Analysis State
  const [showAnalysisModal, setShowAnalysisModal] = useState(false);
  const [analysisData, setAnalysisData] = useState<any[]>([]);
  const [loadingAnalysis, setLoadingAnalysis] = useState(false);
  const [giftingIds, setGiftingIds] = useState<Record<number, boolean>>({});

  // Gift Code Modal State
  const [giftModal, setGiftModal] = useState<{
    open: boolean;
    item: any | null;
    value: number;
    validDays: number;
    discountType: 'fixed' | 'percent';
    tier: string;
  }>({
    open: false,
    item: null,
    value: 100000,
    validDays: 30,
    discountType: 'fixed',
    tier: 'bronze',
  });

  // Audit Log State
  const [logModal, setLogModal] = useState<{
    isOpen: boolean;
    userId: number | null;
    userName: string;
  }>({
    isOpen: false,
    userId: null,
    userName: '',
  });

  const openLogs = (id: number, name: string) => {
    setLogModal({ isOpen: true, userId: id, userName: name });
  };

  // Debounce search input to prevent firing queries on every keystroke
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    fetchUsers();
  }, [page, debouncedSearch]);

  const fetchUsers = async () => {
    setLoading(true);
    setRefreshing(true);
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '20',
        t: Date.now().toString(),
      });

      if (debouncedSearch.trim()) params.append('search', debouncedSearch.trim());

      const response = await fetch(`/api/admin/users?${params}`, {
        cache: 'no-store',
      });
      const data = await response.json();

      if (data.success) {
        setUsers(data.data || []);
        setTotalPages(Math.max(1, data.pagination?.totalPages || 1));
        setTotal(data.pagination?.total || 0);
      }
    } catch (error) {
      console.error('Error fetching users:', error);
      toast.error(t.toastFetchFail);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const openEditModal = (user: User) => {
    setEditModal({
      open: true,
      user,
      firstName: user.firstName || '',
      lastName: user.lastName || '',
      phone: user.phone || '',
      membershipTier: user.membershipTier || 'bronze',
      isBanned: user.isBanned || 0,
      saving: false,
    });
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editModal.user || editModal.saving) return;

    setEditModal((prev) => ({ ...prev, saving: true }));
    try {
      const response = await fetch(`/api/admin/users/${editModal.user.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          first_name: editModal.firstName.trim(),
          last_name: editModal.lastName.trim(),
          phone: editModal.phone.trim(),
          membership_tier: editModal.membershipTier,
          is_banned: editModal.isBanned,
        }),
      });

      const data = await response.json();
      if (response.ok && data.success) {
        toast.success(
          isEn ? 'User info updated successfully' : 'Đã cập nhật thông tin khách hàng thành công'
        );
        setEditModal((prev) => ({ ...prev, open: false }));
        fetchUsers();
      } else {
        toast.error(
          data.message || (isEn ? 'Failed to update user' : 'Lỗi khi cập nhật thông tin')
        );
      }
    } catch (error) {
      console.error('Error saving user info:', error);
      toast.error(isEn ? 'Connection error' : 'Lỗi kết nối server');
    } finally {
      setEditModal((prev) => ({ ...prev, saving: false }));
    }
  };

  const fetchCustomerAnalysis = async () => {
    setLoadingAnalysis(true);
    try {
      const res = await fetch('/api/admin/ai/customer-analysis');
      const data = await res.json();
      if (data.success) {
        setAnalysisData(data.data);
      } else {
        toast.error(data.message || t.toastAiFetchFail);
      }
    } catch (error) {
      console.error('Customer analysis error:', error);
      toast.error(t.toastAiApiFail);
    } finally {
      setLoadingAnalysis(false);
    }
  };

  const openGiftModal = (item: any) => {
    const defaultValue =
      item.segment === 'VIP'
        ? 200000
        : item.segment === 'Loyal'
          ? 150000
          : item.segment === 'Champion'
            ? 200000
            : 100000;
    const defaultTier =
      item.segment === 'VIP' || item.segment === 'Champion'
        ? 'gold'
        : item.segment === 'Loyal'
          ? 'silver'
          : 'bronze';
    setGiftModal({
      open: true,
      item,
      value: defaultValue,
      validDays: 30,
      discountType: 'fixed',
      tier: defaultTier,
    });
  };

  const handleGiftCode = async () => {
    const { item, value, validDays, discountType, tier } = giftModal;
    if (!item || giftingIds[item.id]) return;

    const randomCode = `RETENTION_${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
    const displayValue = discountType === 'fixed' ? `${(value / 1000).toFixed(0)}k` : `${value}%`;

    try {
      setGiftingIds((prev) => ({ ...prev, [item.id]: true }));
      setGiftModal((prev) => ({ ...prev, open: false }));

      const response = await fetch('/api/admin/vouchers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: randomCode,
          value,
          description: `Voucher tri ân giữ chân khách hàng — ${item.fullName || item.email}`,
          recipient_user_id: item.id,
          discount_type: discountType,
          min_order_value: 0,
          valid_until: new Date(Date.now() + validDays * 24 * 60 * 60 * 1000).toISOString(),
          applicable_tier: tier,
        }),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        toast.success(
          t.toastGiftSuccess
            .replace('{code}', randomCode)
            .replace('{name}', item.fullName || item.email)
        );
        setAnalysisData((prev) =>
          prev.map((i) => {
            if (i.id === item.id) {
              return { ...i, marketingAction: `Đã tặng code ${randomCode} (${displayValue})` };
            }
            return i;
          })
        );
      } else {
        toast.error(data.message || t.toastGiftFail);
      }
    } catch (error) {
      console.error('Error gifting code:', error);
      toast.error(t.toastGiftSysFail);
    } finally {
      setGiftingIds((prev) => ({ ...prev, [item.id]: false }));
    }
  };

  const toggleBanStatus = async (userId: number, currentBanStatus: number) => {
    const action = currentBanStatus === 1 ? 'unban' : 'ban';
    if (!confirm(action === 'ban' ? t.toastConfirmBan : t.toastConfirmUnban)) return;

    try {
      const response = await fetch(`/api/admin/users/${userId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_banned: currentBanStatus === 1 ? 0 : 1 }),
      });

      if (response.ok) {
        toast.success(action === 'ban' ? t.toastBanSuccess : t.toastUnbanSuccess);
        fetchUsers();
      } else {
        toast.error(t.toastActionFail);
      }
    } catch (error) {
      console.error('Error updating user ban status:', error);
      toast.error(t.toastActionFail);
    }
  };

  const handleDeleteUser = async (userId: number) => {
    if (!confirm(t.toastConfirmDelete)) return;

    try {
      const response = await fetch(`/api/admin/users/${userId}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        toast.success(t.toastDeleteSuccess);
        fetchUsers();
      } else {
        toast.error(t.toastDeleteFail);
      }
    } catch (error) {
      console.error('Error deleting user:', error);
      toast.error(t.toastActionFail);
    }
  };

  const updateUserTier = async (userId: number, newTier: string) => {
    const reason = prompt(t.promptTierReason);
    if (!reason || reason.trim().length < 5) {
      toast.error(t.alertReasonInvalid);
      fetchUsers();
      return;
    }

    try {
      const response = await fetch(`/api/admin/users/${userId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ membership_tier: newTier, reason: reason }),
      });

      if (response.ok) {
        toast.success(t.toastTierSuccess);
        fetchUsers();
      } else {
        const data = await response.json();
        toast.error(data.message || t.toastTierFail);
        fetchUsers();
      }
    } catch (error) {
      console.error('Error updating user tier:', error);
    }
  };

  const handleBulkAction = async (action: 'delete' | 'ban', value?: any) => {
    if (
      action === 'delete' &&
      !confirm(t.toastBulkConfirmDelete.replace('{count}', String(selectedIds.length)))
    )
      return;

    try {
      const response = await fetch('/api/admin/users/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: selectedIds, action, value }),
      });
      if (response.ok) {
        toast.success(t.toastBulkSuccess);
        setSelectedIds([]);
        fetchUsers();
      }
    } catch (error) {
      console.error('Error in bulk action:', error);
      toast.error(t.toastBulkFail);
    }
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === users.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(users.map((u) => u.id));
    }
  };

  const toggleSelect = (id: number) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter((i) => i !== id));
    } else {
      setSelectedIds([...selectedIds, id]);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-black text-zinc-900 tracking-tight flex items-center gap-2">
              <UserIcon className="w-8 h-8 text-black" />
              {t.title}
            </h1>
            <p className="mt-1 text-sm font-medium text-zinc-500">{t.subtitle}</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={fetchUsers}
              disabled={refreshing}
              className="px-4 py-2.5 bg-white text-zinc-700 border border-zinc-200 rounded-xl hover:bg-zinc-50 transition-all font-semibold text-sm flex items-center gap-2 shadow-sm disabled:opacity-50"
              title={isEn ? 'Refresh Live Data' : 'Làm mới dữ liệu'}
            >
              <RefreshCw className={`w-4 h-4 text-zinc-500 ${refreshing ? 'animate-spin' : ''}`} />
              {isEn ? 'Refresh' : 'Làm mới'}
            </button>

            <HasPermission do="read:users">
              <button
                onClick={() => {
                  setShowAnalysisModal(true);
                  fetchCustomerAnalysis();
                }}
                className="flex items-center gap-2 px-5 py-2.5 bg-black text-white rounded-xl hover:bg-zinc-800 transition-all font-bold text-sm shadow-md"
              >
                <Sparkles className="w-4 h-4 animate-pulse text-amber-400" />
                <span>{t.btnAiAnalysis}</span>
              </button>
            </HasPermission>
            <button
              onClick={() => (window.location.href = '/api/admin/users/export')}
              className="flex items-center gap-2 px-4 py-2.5 bg-white border border-zinc-200 text-zinc-900 rounded-xl hover:bg-zinc-50 transition-all font-bold text-sm shadow-sm"
              title="Xuất danh sách khách hàng ra CSV"
            >
              <Download className="w-4 h-4" />
              <span>{t.btnExportCsv}</span>
            </button>
            <div className="text-sm font-bold bg-zinc-100 text-zinc-900 px-4 py-2.5 rounded-xl shadow-sm border border-zinc-200">
              {t.totalCustomers}
              <span className="text-lg ml-1">{total}</span>
            </div>
          </div>
        </div>

        {/* Bulk Action Bar */}
        {selectedIds.length > 0 && (
          <div className="sticky top-4 z-40 bg-zinc-900 text-white p-4 rounded-2xl shadow-2xl flex items-center justify-between animate-in fade-in slide-in-from-top-4 duration-300">
            <div className="flex items-center gap-4">
              <span className="bg-zinc-800 px-3 py-1 rounded-lg text-sm font-bold text-zinc-400">
                {t.bulkSelected.replace('{count}', String(selectedIds.length))}
              </span>
              <div className="h-4 w-px bg-zinc-700" />
              <button
                onClick={() => handleBulkAction('ban', true)}
                className="text-sm font-bold hover:text-zinc-400 transition-colors flex items-center gap-2"
              >
                <Ban className="w-4 h-4" /> {t.bulkBan}
              </button>
              <button
                onClick={() => handleBulkAction('ban', false)}
                className="text-sm font-bold hover:text-zinc-400 transition-colors flex items-center gap-2"
              >
                <UserCheck className="w-4 h-4" /> {t.bulkUnban}
              </button>
              <button
                onClick={() => handleBulkAction('delete')}
                className="text-sm font-bold text-red-400 hover:text-red-300 transition-colors flex items-center gap-2"
              >
                <Trash2 className="w-4 h-4" /> {t.bulkDelete}
              </button>
            </div>
            <button
              onClick={() => setSelectedIds([])}
              className="text-zinc-400 hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        )}

        {/* Search */}
        <div className="bg-white rounded-3xl shadow-sm border border-zinc-100 p-6">
          <div className="flex gap-4">
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder={t.searchPlaceholder}
              className="w-full px-5 py-3 bg-zinc-50 border border-zinc-200 rounded-2xl focus:bg-white focus:ring-2 focus:ring-black outline-none transition-all font-medium"
            />
            {search && (
              <button
                onClick={() => {
                  setSearch('');
                  setPage(1);
                }}
                className="px-6 py-3 border border-zinc-200 rounded-2xl hover:bg-zinc-50 transition-all font-bold text-zinc-600 shadow-sm whitespace-nowrap"
              >
                {t.btnClearSearch}
              </button>
            )}
          </div>
        </div>

        {/* Users Table */}
        <div className="bg-white rounded-3xl shadow-sm border border-zinc-100 overflow-x-auto">
          {loading ? (
            <TableSkeleton columns={5} rows={5} />
          ) : (
            <>
              <table className="min-w-full divide-y divide-zinc-100 table-fixed">
                <thead className="bg-zinc-50/50">
                  <tr>
                    <th className="w-12 px-6 py-4">
                      <button
                        onClick={toggleSelectAll}
                        className="text-zinc-400 hover:text-zinc-900 transition-colors"
                      >
                        {selectedIds.length === users.length && users.length > 0 ? (
                          <CheckSquare className="w-5 h-5 text-zinc-600" />
                        ) : (
                          <Square className="w-5 h-5" />
                        )}
                      </button>
                    </th>
                    <th className="px-6 py-4 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest w-[250px]">
                      {t.colUser}
                    </th>
                    <th className="px-6 py-4 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest w-[280px]">
                      {t.colEmail}
                    </th>
                    <th className="px-6 py-4 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest w-[120px]">
                      {t.colTier}
                    </th>
                    <th className="px-6 py-4 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest w-[120px]">
                      {t.colStatus}
                    </th>
                    <th className="px-6 py-4 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest w-[140px]">
                      {t.colJoined}
                    </th>
                    <th className="px-6 py-4 text-right text-[11px] font-bold text-zinc-500 uppercase tracking-widest w-[200px]">
                      {t.colActions}
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-zinc-100">
                  {users.map((user) => (
                    <tr key={user.id} className="hover:bg-zinc-50/50 transition-colors">
                      <td className="px-6 py-4 w-12">
                        <button
                          onClick={() => toggleSelect(user.id)}
                          className="text-zinc-300 hover:text-zinc-900 transition-colors"
                        >
                          {selectedIds.includes(user.id) ? (
                            <CheckSquare className="w-5 h-5 text-zinc-600" />
                          ) : (
                            <Square className="w-5 h-5" />
                          )}
                        </button>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3 max-w-full overflow-hidden">
                          <div className="flex-shrink-0 w-10 h-10 rounded-full bg-zinc-200 flex items-center justify-center overflow-hidden border border-zinc-100 shadow-sm">
                            {user.avatarUrl ? (
                              <img
                                src={user.avatarUrl}
                                alt={user.firstName}
                                className="w-full h-full object-cover"
                                onError={(e) => {
                                  (e.target as HTMLImageElement).style.display = 'none';
                                  (
                                    e.target as HTMLImageElement
                                  ).nextElementSibling?.classList.remove('hidden');
                                }}
                              />
                            ) : null}
                            <span
                              className={`text-lg font-black text-zinc-500 ${user.avatarUrl ? 'hidden' : ''}`}
                            >
                              {user.firstName?.[0]?.toUpperCase() || 'U'}
                            </span>
                          </div>
                          <div className="min-w-0 flex-1">
                            <div
                              className="text-sm font-bold text-zinc-900 truncate"
                              title={`${user.firstName || ''} ${user.lastName || ''}`.trim()}
                            >
                              {user.firstName} {user.lastName}
                            </div>
                            {user.phone && (
                              <div className="text-xs text-zinc-400 font-mono">{user.phone}</div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="min-w-0">
                          <div
                            className="text-sm font-medium text-zinc-600 truncate"
                            title={user.email}
                          >
                            {user.email}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <select
                          value={user.membershipTier || 'bronze'}
                          onChange={(e) => updateUserTier(user.id, e.target.value)}
                          className="bg-zinc-50 border border-zinc-200 rounded-full px-3 py-1 font-bold text-zinc-700 uppercase tracking-widest text-[10px] focus:ring-2 focus:ring-black outline-none"
                        >
                          <option value="bronze">Bronze</option>
                          <option value="silver">Silver</option>
                          <option value="gold">Gold</option>
                          <option value="platinum">Platinum</option>
                        </select>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span
                          className={`inline-flex px-3 py-1 text-[10px] font-bold rounded-lg uppercase tracking-wider border ${
                            user.isBanned === 1
                              ? 'bg-rose-50 text-rose-700 border-rose-100'
                              : 'bg-emerald-50 text-emerald-700 border-emerald-100'
                          }`}
                        >
                          {user.isBanned === 1 ? t.statusBanned : t.statusActive}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-zinc-900">
                          {formatDate(user.createdAt)}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex flex-col items-end gap-2">
                          {/* Row 1: Ban/Unban Status, Audit Logs, Gift Voucher */}
                          <div className="flex items-center justify-end gap-1.5">
                            <HasPermission do="write:users">
                              <button
                                onClick={() => toggleBanStatus(user.id, user.isBanned)}
                                className={`p-2 border rounded-xl transition-all ${
                                  user.isBanned === 1
                                    ? 'bg-red-50 text-red-600 border-red-100 hover:bg-red-100 hover:text-red-700'
                                    : 'bg-emerald-50 text-emerald-600 border-emerald-100 hover:bg-emerald-100 hover:text-emerald-700'
                                }`}
                                title={user.isBanned === 1 ? t.tooltipUnban : t.tooltipBan}
                              >
                                {user.isBanned === 1 ? (
                                  <ToggleRight className="w-4 h-4" />
                                ) : (
                                  <ToggleLeft className="w-4 h-4" />
                                )}
                              </button>
                            </HasPermission>

                            <HasPermission do="view:audit_logs">
                              <button
                                onClick={() =>
                                  openLogs(user.id, `${user.firstName} ${user.lastName}`)
                                }
                                className="p-2 bg-indigo-50 text-indigo-600 border border-indigo-100 rounded-xl hover:bg-indigo-100 hover:text-indigo-700 transition-all"
                                title={t.tooltipHistory}
                              >
                                <History className="w-4 h-4" />
                              </button>
                            </HasPermission>

                            <button
                              onClick={() =>
                                openGiftModal({
                                  id: user.id,
                                  fullName:
                                    `${user.firstName} ${user.lastName}`.trim() || user.email,
                                  email: user.email,
                                  segment: user.membershipTier?.toUpperCase() || 'STANDARD',
                                })
                              }
                              className="p-2 bg-emerald-50 text-emerald-600 border border-emerald-100 rounded-xl hover:bg-emerald-100 hover:text-emerald-700 transition-all"
                              title={
                                isEn ? 'Gift Voucher / Retention Code' : 'Tặng Voucher / Gift Code'
                              }
                            >
                              <Gift className="w-4 h-4" />
                            </button>
                          </div>

                          {/* Row 2: View Orders, Edit User Info, Delete User */}
                          <div className="flex items-center justify-end gap-1.5">
                            <Link href={`/admin/orders?search=${user.email}`}>
                              <button
                                className="p-2 bg-sky-50 text-sky-600 border border-sky-100 rounded-xl hover:bg-sky-100 hover:text-sky-700 transition-all"
                                title={t.tooltipOrders}
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                            </Link>

                            <HasPermission do="write:users">
                              <button
                                onClick={() => openEditModal(user)}
                                className="p-2 bg-blue-50 text-blue-600 border border-blue-100 rounded-xl hover:bg-blue-100 hover:text-blue-700 transition-all"
                                title={
                                  isEn ? 'Edit User Details' : 'Chỉnh sửa thông tin khách hàng'
                                }
                              >
                                <Edit className="w-4 h-4" />
                              </button>
                            </HasPermission>

                            <HasPermission do="delete:users">
                              <button
                                onClick={() => handleDeleteUser(user.id)}
                                className="p-2 bg-red-50 text-red-600 border border-red-100 rounded-xl hover:bg-red-100 hover:text-red-700 transition-all"
                                title={t.tooltipDelete}
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </HasPermission>
                          </div>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {users.length === 0 && (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-zinc-400 font-medium">
                        <div className="flex flex-col items-center justify-center gap-2">
                          <UserIcon className="w-10 h-10 text-zinc-300" />
                          <p className="text-sm font-bold text-zinc-500">
                            {isEn
                              ? 'No registered customers found'
                              : 'Chưa có người dùng nào đăng ký'}
                          </p>
                          <p className="text-xs text-zinc-400">
                            {isEn
                              ? 'New customers will appear here after creating an account.'
                              : 'Khách hàng mới tạo tài khoản sẽ tự động xuất hiện tại đây.'}
                          </p>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="px-6 py-4 bg-zinc-50/50 border-t border-zinc-100 flex items-center justify-between">
                  <button
                    onClick={() => setPage(page - 1)}
                    disabled={page === 1}
                    className="px-5 py-2.5 bg-zinc-50 text-zinc-700 border border-zinc-200 rounded-xl hover:bg-zinc-100 transition-all font-bold disabled:opacity-50 disabled:hover:bg-zinc-50 text-sm"
                  >
                    {t.btnPrev}
                  </button>
                  <span className="text-sm font-bold text-zinc-500 tracking-widest uppercase">
                    {t.paginationText
                      .replace('{page}', String(page))
                      .replace('{totalPages}', String(totalPages))}
                  </span>
                  <button
                    onClick={() => setPage(page + 1)}
                    disabled={page === totalPages}
                    className="px-5 py-2.5 bg-zinc-50 text-zinc-700 border border-zinc-200 rounded-xl hover:bg-zinc-100 transition-all font-bold disabled:opacity-50 disabled:hover:bg-zinc-50 text-sm"
                  >
                    {t.btnNext}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Edit User Modal */}
      {editModal.open && editModal.user && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[60] flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-lg w-full shadow-2xl border border-zinc-100 relative animate-in fade-in zoom-in-95 duration-200">
            <button
              onClick={() => setEditModal((p) => ({ ...p, open: false }))}
              className="absolute top-4 right-4 p-1.5 hover:bg-zinc-100 rounded-full text-zinc-400 hover:text-black transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-xl font-bold text-zinc-900 mb-1">
              {isEn ? 'Edit Customer Info' : 'Chỉnh Sửa Thông Tin Khách Hàng'}
            </h3>
            <p className="text-xs text-zinc-400 mb-4">{editModal.user.email}</p>

            <form onSubmit={handleSaveUser} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-zinc-500 uppercase mb-1">
                    {isEn ? 'First Name' : 'Tên (First Name)'}
                  </label>
                  <input
                    type="text"
                    required
                    value={editModal.firstName}
                    onChange={(e) => setEditModal({ ...editModal, firstName: e.target.value })}
                    className="w-full px-4 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-sm outline-none focus:border-black"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-zinc-500 uppercase mb-1">
                    {isEn ? 'Last Name' : 'Họ & Tên đệm'}
                  </label>
                  <input
                    type="text"
                    required
                    value={editModal.lastName}
                    onChange={(e) => setEditModal({ ...editModal, lastName: e.target.value })}
                    className="w-full px-4 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-sm outline-none focus:border-black"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-zinc-500 uppercase mb-1">
                  {isEn ? 'Phone Number' : 'Số điện thoại'}
                </label>
                <input
                  type="text"
                  value={editModal.phone}
                  onChange={(e) => setEditModal({ ...editModal, phone: e.target.value })}
                  placeholder="0912345678"
                  className="w-full px-4 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-sm outline-none focus:border-black"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-zinc-500 uppercase mb-1">
                    {isEn ? 'Membership Tier' : 'Hạng thành viên'}
                  </label>
                  <select
                    value={editModal.membershipTier}
                    onChange={(e) => setEditModal({ ...editModal, membershipTier: e.target.value })}
                    className="w-full px-4 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-sm outline-none focus:border-black font-semibold uppercase"
                  >
                    <option value="bronze">Bronze</option>
                    <option value="silver">Silver</option>
                    <option value="gold">Gold</option>
                    <option value="platinum">Platinum</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-zinc-500 uppercase mb-1">
                    {isEn ? 'Account Status' : 'Trạng thái tài khoản'}
                  </label>
                  <select
                    value={editModal.isBanned}
                    onChange={(e) =>
                      setEditModal({ ...editModal, isBanned: Number(e.target.value) })
                    }
                    className="w-full px-4 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-sm outline-none focus:border-black font-semibold"
                  >
                    <option value={0}>{isEn ? 'Active' : 'Hoạt động bình thường'}</option>
                    <option value={1}>{isEn ? 'Banned' : 'Bị khóa tài khoản (Banned)'}</option>
                  </select>
                </div>
              </div>

              <div className="mt-6 flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditModal((p) => ({ ...p, open: false }))}
                  className="px-5 py-2.5 border rounded-xl hover:bg-zinc-50 transition-colors font-bold text-sm text-zinc-600"
                >
                  {isEn ? 'Cancel' : 'Hủy bỏ'}
                </button>
                <button
                  type="submit"
                  disabled={editModal.saving}
                  className="px-5 py-2.5 bg-black text-white rounded-xl hover:bg-gray-800 transition-colors font-bold text-sm disabled:opacity-50 flex items-center gap-2"
                >
                  {editModal.saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  {isEn ? 'Save Changes' : 'Lưu thay đổi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Audit Log Modal */}
      <AuditLogModal
        isOpen={logModal.isOpen}
        onClose={() => setLogModal({ ...logModal, isOpen: false })}
        entityType="users"
        entityId={logModal.userId || ''}
        title={logModal.userName}
      />

      {/* AI Customer Analysis Modal */}
      {showAnalysisModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-5xl max-h-[85vh] overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-zinc-200 flex justify-between items-center bg-zinc-50">
              <div className="flex items-center gap-2">
                <Sparkles className="w-6 h-6 text-black animate-pulse" />
                <h3 className="text-xl font-bold text-zinc-900">{t.modalAiTitle}</h3>
              </div>
              <button
                onClick={() => setShowAnalysisModal(false)}
                className="text-zinc-900 hover:text-zinc-600 p-1.5 hover:bg-zinc-200 rounded-full transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
            <div className="p-6 overflow-y-auto flex-1 space-y-4">
              {loadingAnalysis ? (
                <div className="flex flex-col items-center justify-center py-20 text-center">
                  <span className="w-10 h-10 animate-spin text-black border-4 border-zinc-200 border-t-black rounded-full mb-4"></span>
                  <p className="text-zinc-500 font-medium">{t.modalAiProcessing}</p>
                </div>
              ) : analysisData.length === 0 ? (
                <div className="text-center py-12 text-zinc-500">{t.modalAiNoData}</div>
              ) : (
                <div className="space-y-6">
                  {/* Summary grid */}
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div className="p-4 bg-zinc-900 rounded-xl border border-zinc-800">
                      <h4 className="font-bold text-zinc-400 text-xs uppercase tracking-wider">
                        {t.segmentChamp}
                      </h4>
                      <p className="text-2xl font-extrabold text-white mt-1">
                        {
                          analysisData.filter((i) => i.segment.toLowerCase().includes('champion'))
                            .length
                        }
                      </p>
                      <p className="text-[10px] text-zinc-500 mt-0.5">{t.segmentChampDesc}</p>
                    </div>
                    <div className="p-4 bg-zinc-100 rounded-xl border border-zinc-200">
                      <h4 className="font-bold text-zinc-800 text-xs uppercase tracking-wider">
                        {t.segmentLoyal}
                      </h4>
                      <p className="text-2xl font-extrabold text-zinc-900 mt-1">
                        {
                          analysisData.filter(
                            (i) =>
                              i.segment.toLowerCase().includes('loyal') ||
                              i.segment.toLowerCase().includes('regular')
                          ).length
                        }
                      </p>
                      <p className="text-[10px] text-zinc-500 mt-0.5">{t.segmentLoyalDesc}</p>
                    </div>
                    <div className="p-4 bg-zinc-50 rounded-xl border border-zinc-200">
                      <h4 className="font-bold text-zinc-700 text-xs uppercase tracking-wider">
                        {t.segmentAtRisk}
                      </h4>
                      <p className="text-2xl font-extrabold text-zinc-800 mt-1">
                        {
                          analysisData.filter(
                            (i) =>
                              i.segment.toLowerCase().includes('risk') ||
                              (i.churnProbability >= 50 && i.churnProbability < 80)
                          ).length
                        }
                      </p>
                      <p className="text-[10px] text-zinc-500 mt-0.5">{t.segmentAtRiskDesc}</p>
                    </div>
                    <div className="p-4 bg-white rounded-xl border border-zinc-300">
                      <h4 className="font-bold text-zinc-500 text-xs uppercase tracking-wider">
                        {t.segmentLost}
                      </h4>
                      <p className="text-2xl font-extrabold text-zinc-700 mt-1">
                        {
                          analysisData.filter(
                            (i) =>
                              i.segment.toLowerCase().includes('lost') || i.churnProbability >= 80
                          ).length
                        }
                      </p>
                      <p className="text-[10px] text-zinc-400 mt-0.5">{t.segmentLostDesc}</p>
                    </div>
                  </div>

                  {/* Table details */}
                  <div className="border border-zinc-100 rounded-xl overflow-x-auto">
                    <table className="min-w-full divide-y divide-zinc-100 table-fixed">
                      <thead className="bg-zinc-50">
                        <tr>
                          <th className="px-6 py-3 text-left text-xs font-bold text-zinc-500 uppercase w-[180px]">
                            {t.aiTableColUser}
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-bold text-zinc-500 uppercase w-[120px]">
                            {t.aiTableColSpent}
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-bold text-zinc-500 uppercase w-[120px]">
                            {t.aiTableColLastOrder}
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-bold text-zinc-500 uppercase w-[140px]">
                            {t.aiTableColSegment}
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-bold text-zinc-500 uppercase w-[140px]">
                            {t.aiTableColChurn}
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-bold text-zinc-500 uppercase w-[220px]">
                            {t.aiTableColRec}
                          </th>
                          <th className="px-6 py-3 text-right text-xs font-bold text-zinc-500 uppercase w-[120px]">
                            {t.aiTableColAction}
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-100 bg-white">
                        {analysisData.map((item) => (
                          <tr key={item.id} className="hover:bg-zinc-50/50 transition-colors">
                            <td className="px-6 py-4">
                              <div
                                className="text-sm font-bold text-zinc-950 truncate"
                                title={item.fullName}
                              >
                                {item.fullName}
                              </div>
                              <div className="text-xs text-zinc-500 truncate" title={item.email}>
                                {item.email}
                              </div>
                            </td>
                            <td className="px-6 py-4 text-sm font-semibold text-zinc-900">
                              {new Intl.NumberFormat('vi-VN', {
                                style: 'currency',
                                currency: 'VND',
                              }).format(item.totalSpent)}
                            </td>
                            <td className="px-6 py-4 text-sm text-zinc-500 font-mono">
                              {item.daysSinceLastOrder === 999
                                ? 'Chưa mua'
                                : `${item.daysSinceLastOrder} ngày`}
                            </td>
                            <td className="px-6 py-4">
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                  item.segment.toLowerCase().includes('champion')
                                    ? 'bg-zinc-900 text-zinc-50'
                                    : item.segment.toLowerCase().includes('loyal') ||
                                        item.segment.toLowerCase().includes('regular')
                                      ? 'bg-zinc-700 text-zinc-50'
                                      : item.segment.toLowerCase().includes('risk')
                                        ? 'bg-zinc-200 text-zinc-800'
                                        : 'bg-zinc-100 text-zinc-500'
                                }`}
                              >
                                {item.segment}
                              </span>
                            </td>
                            <td className="px-6 py-4">
                              <div className="flex items-center gap-2">
                                <div className="flex-1 w-full bg-zinc-100 rounded-full h-2">
                                  <div
                                    className={`h-2 rounded-full ${
                                      item.churnProbability >= 80
                                        ? 'bg-black'
                                        : item.churnProbability >= 50
                                          ? 'bg-zinc-600'
                                          : 'bg-zinc-300'
                                    }`}
                                    style={{ width: `${item.churnProbability}%` }}
                                  ></div>
                                </div>
                                <span className="text-xs font-mono font-bold">
                                  {item.churnProbability}%
                                </span>
                              </div>
                            </td>
                            <td className="px-6 py-4 text-xs text-zinc-600 italic bg-zinc-50/50">
                              {item.marketingAction}
                            </td>
                            <td className="px-6 py-4 text-right">
                              <button
                                onClick={() => openGiftModal(item)}
                                disabled={giftingIds[item.id]}
                                className="px-3.5 py-1.5 bg-zinc-900 hover:bg-zinc-800 text-white rounded-xl text-xs font-bold transition-all shadow-sm disabled:opacity-50 disabled:cursor-not-allowed min-w-[90px] flex items-center justify-center gap-1.5"
                              >
                                {giftingIds[item.id] ? (
                                  <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                                ) : (
                                  <>
                                    <Gift className="w-3.5 h-3.5" />
                                    {t.btnGiftCode}
                                  </>
                                )}
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
            <div className="px-6 py-4 border-t border-zinc-200 flex justify-end bg-zinc-50">
              <button
                onClick={() => setShowAnalysisModal(false)}
                className="px-6 py-2.5 bg-black text-white rounded-xl hover:bg-zinc-800 transition-all font-bold"
              >
                {t.btnClose}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Gift Code Modal */}
      {giftModal.open && giftModal.item && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
            <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-100">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-emerald-100 rounded-xl">
                  <Gift className="w-5 h-5 text-emerald-600" />
                </div>
                <div>
                  <h3 className="font-bold text-zinc-900">Tùy chỉnh Gift Code</h3>
                  <p className="text-xs text-zinc-500">
                    {giftModal.item.fullName} &bull; {giftModal.item.segment}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setGiftModal((p) => ({ ...p, open: false }))}
                className="p-2 hover:bg-zinc-100 rounded-xl"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-6 py-5 space-y-4">
              <div>
                <label className="block text-sm font-semibold text-zinc-700 mb-1.5">
                  Giá trị Voucher
                </label>
                <div className="flex gap-2">
                  {giftModal.discountType === 'fixed' ? (
                    <div className="relative flex-1">
                      <input
                        type="number"
                        min={10000}
                        max={5000000}
                        step={10000}
                        value={giftModal.value}
                        onChange={(e) =>
                          setGiftModal((p) => ({ ...p, value: Number(e.target.value) }))
                        }
                        className="w-full border border-zinc-200 rounded-xl px-3 py-2.5 text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 pr-12"
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-zinc-400 font-medium">
                        VNĐ
                      </span>
                    </div>
                  ) : (
                    <div className="relative flex-1">
                      <input
                        type="number"
                        min={1}
                        max={99}
                        value={giftModal.value}
                        onChange={(e) =>
                          setGiftModal((p) => ({ ...p, value: Number(e.target.value) }))
                        }
                        className="w-full border border-zinc-200 rounded-xl px-3 py-2.5 text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 pr-8"
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-zinc-400 font-medium">
                        %
                      </span>
                    </div>
                  )}
                  <select
                    value={giftModal.discountType}
                    onChange={(e) =>
                      setGiftModal((p) => ({
                        ...p,
                        discountType: e.target.value as 'fixed' | 'percent',
                        value: e.target.value === 'percent' ? 20 : 100000,
                      }))
                    }
                    className="border border-zinc-200 rounded-xl px-3 py-2.5 text-sm focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="fixed">Số tiền cố định</option>
                    <option value="percent">Phần trăm (%)</option>
                  </select>
                </div>
                {giftModal.discountType === 'fixed' && (
                  <div className="flex gap-1.5 mt-2 flex-wrap">
                    {[50000, 100000, 150000, 200000, 300000].map((v) => (
                      <button
                        key={v}
                        onClick={() => setGiftModal((p) => ({ ...p, value: v }))}
                        className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-all ${
                          giftModal.value === v
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'border-zinc-200 text-zinc-600 hover:border-emerald-400'
                        }`}
                      >
                        {(v / 1000).toFixed(0)}k
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-semibold text-zinc-700 mb-1.5">
                    Thời hạn sử dụng
                  </label>
                  <select
                    value={giftModal.validDays}
                    onChange={(e) =>
                      setGiftModal((p) => ({ ...p, validDays: Number(e.target.value) }))
                    }
                    className="w-full border border-zinc-200 rounded-xl px-3 py-2.5 text-sm focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value={7}>7 ngày</option>
                    <option value={14}>14 ngày</option>
                    <option value={30}>30 ngày</option>
                    <option value={60}>60 ngày</option>
                    <option value={90}>90 ngày</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-zinc-700 mb-1.5">
                    Hạng thành viên áp dụng
                  </label>
                  <select
                    value={giftModal.tier}
                    onChange={(e) => setGiftModal((p) => ({ ...p, tier: e.target.value }))}
                    className="w-full border border-zinc-200 rounded-xl px-3 py-2.5 text-sm focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="bronze">Bronze trở lên</option>
                    <option value="silver">Silver trở lên</option>
                    <option value="gold">Gold trở lên</option>
                    <option value="platinum">Platinum</option>
                  </select>
                </div>
              </div>

              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3">
                <p className="text-xs text-emerald-700 font-medium">
                  ✅ Sẽ tặng cho <strong>{giftModal.item.fullName}</strong> mã giảm{' '}
                  <strong>
                    {giftModal.discountType === 'fixed'
                      ? `${(giftModal.value / 1000).toFixed(0)}k VNĐ`
                      : `${giftModal.value}%`}
                  </strong>
                  , hiệu lực <strong>{giftModal.validDays} ngày</strong>, áp dụng cho hạng{' '}
                  <strong className="capitalize">{giftModal.tier}</strong> trở lên.
                </p>
              </div>
            </div>

            <div className="flex gap-3 px-6 pb-5">
              <button
                onClick={() => setGiftModal((p) => ({ ...p, open: false }))}
                className="flex-1 py-2.5 border border-zinc-200 rounded-xl text-sm font-semibold text-zinc-600 hover:bg-zinc-50 transition-all"
              >
                Hủy
              </button>
              <button
                onClick={handleGiftCode}
                disabled={giftingIds[giftModal.item?.id]}
                className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-bold transition-all shadow-sm disabled:opacity-50 flex items-center justify-center gap-2"
              >
                <Gift className="w-4 h-4" />
                Xác nhận Tặng Code
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
