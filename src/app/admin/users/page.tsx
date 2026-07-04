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
} from 'lucide-react';
import { toast } from 'react-hot-toast';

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
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  // AI Customer Analysis State
  const [showAnalysisModal, setShowAnalysisModal] = useState(false);
  const [analysisData, setAnalysisData] = useState<any[]>([]);
  const [loadingAnalysis, setLoadingAnalysis] = useState(false);
  const [giftingIds, setGiftingIds] = useState<Record<number, boolean>>({});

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

  useEffect(() => {
    fetchUsers();
  }, [page, search]);

  const fetchUsers = async () => {
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '20',
      });

      if (search) params.append('search', search);

      const response = await fetch(`/api/admin/users?${params}`);
      const data = await response.json();

      if (data.success) {
        setUsers(data.data);
        setTotalPages(Math.max(1, data.pagination.totalPages));
        setTotal(data.pagination.total);
      }
    } catch (error) {
      console.error('Error fetching users:', error);
    } finally {
      setLoading(false);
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
        toast.error(data.message || 'Lỗi khi tải phân tích khách hàng.');
      }
    } catch (error) {
      console.error('Customer analysis error:', error);
      toast.error('Lỗi kết nối API phân tích.');
    } finally {
      setLoadingAnalysis(false);
    }
  };

  const handleGiftCode = async (item: any) => {
    if (giftingIds[item.id]) return;

    const randomCode = `RETENTION_${Math.random().toString(36).substring(2, 8).toUpperCase()}`;

    try {
      setGiftingIds((prev) => ({ ...prev, [item.id]: true }));

      const response = await fetch('/api/admin/vouchers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: randomCode,
          value: 100000,
          description: `Voucher tri ân giữ chân khách hàng (Phân khúc ${item.segment}) — ${item.fullName}`,
          recipient_user_id: item.id, // Dùng ID trực tiếp, tránh lỗi email mã hóa
          discount_type: 'fixed',
          min_order_value: 0,
          valid_until: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
          applicable_tier: 'bronze',
        }),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        toast.success(`Đã tặng thành công mã ${randomCode} (100k) cho ${item.fullName}!`);
        setAnalysisData((prev) =>
          prev.map((i) => {
            if (i.id === item.id) {
              return { ...i, marketingAction: `Đã tặng code ${randomCode} (100k)` };
            }
            return i;
          })
        );
      } else {
        toast.error(data.message || 'Lỗi khi tặng voucher');
      }
    } catch (error) {
      console.error('Error gifting code:', error);
      toast.error('Lỗi hệ thống khi gửi tặng code');
    } finally {
      setGiftingIds((prev) => ({ ...prev, [item.id]: false }));
    }
  };

  const toggleBanStatus = async (userId: number, currentBanStatus: number) => {
    const action = currentBanStatus === 1 ? 'unban' : 'ban';
    if (!confirm(`Bạn có chắc muốn ${action === 'ban' ? 'khóa' : 'mở khóa'} tài khoản này?`))
      return;

    try {
      const response = await fetch(`/api/admin/users/${userId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_banned: currentBanStatus === 1 ? 0 : 1 }),
      });

      if (response.ok) {
        toast.success(`${action === 'ban' ? 'Khóa' : 'Mở khóa'} tài khoản thành công!`);
        fetchUsers();
      } else {
        toast.error('Có lỗi xảy ra!');
      }
    } catch (error) {
      console.error('Error updating user ban status:', error);
      toast.error('Có lỗi xảy ra!');
    }
  };

  const handleDeleteUser = async (userId: number) => {
    if (
      !confirm('Bạn có chắc muốn xóa người dùng này? Thao tác này sẽ ẩn người dùng khỏi hệ thống.')
    )
      return;

    try {
      const response = await fetch(`/api/admin/users/${userId}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        toast.success('Xóa người dùng thành công!');
        fetchUsers();
      } else {
        toast.error('Có lỗi xảy ra khi xóa!');
      }
    } catch (error) {
      console.error('Error deleting user:', error);
      toast.error('Có lỗi xảy ra!');
    }
  };

  const updateUserTier = async (userId: number, newTier: string) => {
    const reason = prompt('Nhập lý do thay đổi hạng thành viên (Bắt buộc):');
    if (!reason || reason.trim().length < 5) {
      alert('Bạn phải nhập lý do hợp lệ (tối thiểu 5 ký tự).');
      fetchUsers(); // Reset select
      return;
    }

    try {
      const response = await fetch(`/api/admin/users/${userId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ membership_tier: newTier, reason: reason }),
      });

      if (response.ok) {
        toast.success('Cập nhật hạng thành viên thành công!');
        fetchUsers();
      } else {
        const data = await response.json();
        toast.error(data.message || 'Lỗi khi cập nhật hạng thành viên');
        fetchUsers();
      }
    } catch (error) {
      console.error('Error updating user tier:', error);
    }
  };

  const handleBulkAction = async (action: 'delete' | 'ban', value?: any) => {
    if (action === 'delete' && !confirm(`Bạn có chắc muốn xóa ${selectedIds.length} người dùng?`))
      return;

    try {
      const response = await fetch('/api/admin/users/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: selectedIds, action, value }),
      });
      if (response.ok) {
        toast.success('Thực hiện thành công');
        setSelectedIds([]);
        fetchUsers();
      }
    } catch (error) {
      console.error('Error in bulk action:', error);
      toast.error('Lỗi khi thực hiện hành động hàng loạt');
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
        <div className="flex justify-between items-end">
          <div>
            <h1 className="text-3xl font-black text-zinc-900 tracking-tight">Users</h1>
            <p className="mt-1 text-sm font-medium text-zinc-500">
              Manage user accounts and permissions
            </p>
          </div>
          <div className="flex items-center gap-3">
            <HasPermission do="read:users">
              <button
                onClick={() => {
                  setShowAnalysisModal(true);
                  fetchCustomerAnalysis();
                }}
                className="flex items-center gap-2 px-5 py-3 bg-black text-white rounded-xl hover:bg-zinc-800 transition-all font-bold shadow-md shadow-zinc-200"
              >
                <Sparkles className="w-5 h-5 animate-pulse" />
                <span>Phân tích AI</span>
              </button>
            </HasPermission>
            <button
              onClick={() => (window.location.href = '/api/admin/users/export')}
              className="flex items-center gap-2 px-5 py-3 bg-white border border-zinc-200 text-zinc-900 rounded-xl hover:bg-zinc-50 transition-all font-bold shadow-sm"
              title="Xuất danh sách khách hàng ra CSV"
            >
              <Download className="w-5 h-5" />
              <span>Xuất CSV</span>
            </button>
            <div className="text-sm font-bold bg-zinc-100 text-zinc-900 px-4 py-2 rounded-xl shadow-sm border border-zinc-200">
              Tổng khách hàng: <span className="text-lg ml-1">{total}</span>
            </div>
          </div>
        </div>

        {/* Bulk Action Bar */}
        {selectedIds.length > 0 && (
          <div className="sticky top-4 z-40 bg-zinc-900 text-white p-4 rounded-2xl shadow-2xl flex items-center justify-between animate-in fade-in slide-in-from-top-4 duration-300">
            <div className="flex items-center gap-4">
              <span className="bg-zinc-800 px-3 py-1 rounded-lg text-sm font-bold text-zinc-400">
                {selectedIds.length} mục đã chọn
              </span>
              <div className="h-4 w-px bg-zinc-700" />
              <button
                onClick={() => handleBulkAction('ban', true)}
                className="text-sm font-bold hover:text-zinc-400 transition-colors flex items-center gap-2"
              >
                <Ban className="w-4 h-4" /> Khóa tài khoản
              </button>
              <button
                onClick={() => handleBulkAction('ban', false)}
                className="text-sm font-bold hover:text-zinc-400 transition-colors flex items-center gap-2"
              >
                <UserCheck className="w-4 h-4" /> Mở khóa
              </button>
              <button
                onClick={() => handleBulkAction('delete')}
                className="text-sm font-bold text-red-400 hover:text-red-300 transition-colors flex items-center gap-2"
              >
                <Trash2 className="w-4 h-4" /> Xóa tất cả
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
              placeholder="Search by name or email..."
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
                Clear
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
                      Người dùng
                    </th>
                    <th className="px-6 py-4 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest w-[280px]">
                      Email
                    </th>
                    <th className="px-6 py-4 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest w-[120px]">
                      Hạng TV
                    </th>
                    <th className="px-6 py-4 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest w-[120px]">
                      Trạng thái
                    </th>
                    <th className="px-6 py-4 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest w-[140px]">
                      Tham gia
                    </th>
                    <th className="px-6 py-4 text-right text-[11px] font-bold text-zinc-500 uppercase tracking-widest w-[200px]">
                      Hành động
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
                                  // Fallback to text if image fails to load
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
                          <option value="bronze">Bronze (Đồng)</option>
                          <option value="silver">Silver (Bạc)</option>
                          <option value="gold">Gold (Vàng)</option>
                          <option value="platinum">Platinum (Bạch Kim)</option>
                        </select>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span
                          className={`inline-flex px-3 py-1 text-[10px] font-bold rounded-lg uppercase tracking-wider border ${
                            user.isBanned === 1
                              ? 'bg-zinc-50 text-zinc-600 border-zinc-200/50'
                              : 'bg-zinc-50 text-zinc-600 border-zinc-200/50'
                          }`}
                        >
                          {user.isBanned === 1 ? 'Bị khóa' : 'Hoạt động'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-zinc-900">
                          {formatDate(user.createdAt)}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex flex-col items-end gap-2">
                          {/* Row 1: Status, Log, Add */}
                          <div className="flex items-center justify-end gap-2">
                            <HasPermission do="write:users">
                              <button
                                onClick={() => toggleBanStatus(user.id, user.isBanned)}
                                className={`p-2 border rounded-lg transition-colors ${
                                  user.isBanned === 1
                                    ? 'bg-red-50 text-red-600 border-red-100 hover:bg-red-100 hover:text-red-700'
                                    : 'bg-emerald-50 text-emerald-600 border-emerald-100 hover:bg-emerald-100 hover:text-emerald-700'
                                }`}
                                title={user.isBanned === 1 ? 'Bỏ cấm người dùng' : 'Cấm người dùng'}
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
                                className="p-2 bg-indigo-50 text-indigo-600 border border-indigo-100 rounded-lg hover:bg-indigo-100 hover:text-indigo-700 transition-colors"
                                title="Nhật ký thay đổi"
                              >
                                <History className="w-4 h-4" />
                              </button>
                            </HasPermission>

                            <button
                              className="p-2 bg-emerald-50 text-emerald-600 border border-emerald-100 rounded-lg hover:bg-emerald-100 hover:text-emerald-700 transition-colors cursor-not-allowed opacity-50"
                              title="Thêm người dùng (Khóa)"
                            >
                              <Plus className="w-4 h-4" />
                            </button>
                          </div>

                          {/* Row 2: View, Edit, Delete */}
                          <div className="flex items-center justify-end gap-2">
                            <Link href={`/admin/orders?search=${user.email}`}>
                              <button
                                className="p-2 bg-sky-50 text-sky-600 border border-sky-100 rounded-lg hover:bg-sky-100 hover:text-sky-700 transition-colors"
                                title="Xem đơn hàng"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                            </Link>

                            <HasPermission do="write:users">
                              <button
                                className="p-2 bg-blue-50 text-blue-600 border border-blue-100 rounded-lg hover:bg-blue-100 hover:text-blue-700 transition-colors"
                                title="Chỉnh sửa thông tin"
                              >
                                <Edit className="w-4 h-4" />
                              </button>
                            </HasPermission>

                            <HasPermission do="delete:users">
                              <button
                                onClick={() => handleDeleteUser(user.id)}
                                className="p-2 bg-red-50 text-red-600 border border-red-100 rounded-lg hover:bg-red-100 hover:text-red-700 transition-colors"
                                title="Xóa vĩnh viễn"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </HasPermission>
                          </div>
                        </div>
                      </td>
                    </tr>
                  ))}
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
                    Trước
                  </button>
                  <span className="text-sm font-bold text-zinc-500 tracking-widest uppercase">
                    Trang {page} / {totalPages}
                  </span>
                  <button
                    onClick={() => setPage(page + 1)}
                    disabled={page === totalPages}
                    className="px-5 py-2.5 bg-zinc-50 text-zinc-700 border border-zinc-200 rounded-xl hover:bg-zinc-100 transition-all font-bold disabled:opacity-50 disabled:hover:bg-zinc-50 text-sm"
                  >
                    Tiếp
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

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
                <h3 className="text-xl font-bold text-zinc-900">Phân khúc & Cảnh báo Churn AI</h3>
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
                  <p className="text-zinc-500 font-medium">
                    AI đang xử lý thông tin mua hàng và phân khúc khách hàng...
                  </p>
                </div>
              ) : analysisData.length === 0 ? (
                <div className="text-center py-12 text-zinc-500">
                  Không có đủ dữ liệu khách hàng để phân tích.
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Summary grid */}
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div className="p-4 bg-zinc-900 rounded-xl border border-zinc-800">
                      <h4 className="font-bold text-zinc-400 text-xs uppercase tracking-wider">
                        Champions
                      </h4>
                      <p className="text-2xl font-extrabold text-white mt-1">
                        {
                          analysisData.filter((i) => i.segment.toLowerCase().includes('champion'))
                            .length
                        }
                      </p>
                      <p className="text-[10px] text-zinc-500 mt-0.5">
                        Khách hàng chi tiêu nhiều nhất
                      </p>
                    </div>
                    <div className="p-4 bg-zinc-100 rounded-xl border border-zinc-200">
                      <h4 className="font-bold text-zinc-800 text-xs uppercase tracking-wider">
                        Loyal Customers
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
                      <p className="text-[10px] text-zinc-500 mt-0.5">Khách mua hàng đều đặn</p>
                    </div>
                    <div className="p-4 bg-zinc-50 rounded-xl border border-zinc-200">
                      <h4 className="font-bold text-zinc-700 text-xs uppercase tracking-wider">
                        At-Risk (Rủi ro)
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
                      <p className="text-[10px] text-zinc-500 mt-0.5">
                        Nguy cơ rời bỏ trung bình-cao
                      </p>
                    </div>
                    <div className="p-4 bg-white rounded-xl border border-zinc-300">
                      <h4 className="font-bold text-zinc-500 text-xs uppercase tracking-wider">
                        Lost / Churn
                      </h4>
                      <p className="text-2xl font-extrabold text-zinc-700 mt-1">
                        {
                          analysisData.filter(
                            (i) =>
                              i.segment.toLowerCase().includes('lost') || i.churnProbability >= 80
                          ).length
                        }
                      </p>
                      <p className="text-[10px] text-zinc-400 mt-0.5">
                        Nguy cơ rời bỏ cực cao / Đã rời bỏ
                      </p>
                    </div>
                  </div>

                  {/* Table details */}
                  <div className="border border-zinc-100 rounded-xl overflow-x-auto">
                    <table className="min-w-full divide-y divide-zinc-100 table-fixed">
                      <thead className="bg-zinc-50">
                        <tr>
                          <th className="px-6 py-3 text-left text-xs font-bold text-zinc-500 uppercase w-[180px]">
                            Khách hàng
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-bold text-zinc-500 uppercase w-[120px]">
                            Tổng chi tiêu
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-bold text-zinc-500 uppercase w-[120px]">
                            Ngày từ đơn cuối
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-bold text-zinc-500 uppercase w-[140px]">
                            Phân khúc AI
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-bold text-zinc-500 uppercase w-[140px]">
                            Nguy cơ Churn
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-bold text-zinc-500 uppercase w-[220px]">
                            Khuyến nghị Marketing
                          </th>
                          <th className="px-6 py-3 text-right text-xs font-bold text-zinc-500 uppercase w-[120px]">
                            Giữ chân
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
                                onClick={() => handleGiftCode(item)}
                                disabled={giftingIds[item.id]}
                                className="px-3.5 py-1.5 bg-zinc-900 hover:bg-zinc-800 text-white rounded-xl text-xs font-bold transition-all shadow-sm disabled:opacity-50 disabled:cursor-not-allowed min-w-[90px] flex items-center justify-center"
                              >
                                {giftingIds[item.id] ? (
                                  <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                                ) : (
                                  'Tặng Code'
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
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
