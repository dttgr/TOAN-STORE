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

  const toggleUserStatus = async (userId: number, currentStatus: number) => {
    if (!confirm('Are you sure you want to change this user status?')) return;

    try {
      const response = await fetch(`/api/admin/users/${userId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_active: currentStatus === 1 ? 0 : 1 }),
      });

      if (response.ok) {
        fetchUsers();
      }
    } catch (error) {
      console.error('Error updating user:', error);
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
              <span className="bg-zinc-800 px-3 py-1 rounded-lg text-sm font-bold text-indigo-400">
                {selectedIds.length} mục đã chọn
              </span>
              <div className="h-4 w-px bg-zinc-700" />
              <button
                onClick={() => handleBulkAction('ban', true)}
                className="text-sm font-bold hover:text-amber-400 transition-colors flex items-center gap-2"
              >
                <Ban className="w-4 h-4" /> Khóa tài khoản
              </button>
              <button
                onClick={() => handleBulkAction('ban', false)}
                className="text-sm font-bold hover:text-indigo-400 transition-colors flex items-center gap-2"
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
                              ? 'bg-rose-50 text-rose-600 border-rose-200/50'
                              : 'bg-emerald-50 text-emerald-600 border-emerald-200/50'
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
                                className={`p-2 rounded-lg transition-colors ${
                                  user.isBanned === 1
                                    ? 'hover:bg-emerald-50 text-emerald-600'
                                    : 'hover:bg-amber-50 text-amber-600'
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
                                className="p-2 hover:bg-zinc-100 rounded-lg text-zinc-400 hover:text-zinc-600 transition-colors"
                                title="Nhật ký thay đổi"
                              >
                                <History className="w-4 h-4" />
                              </button>
                            </HasPermission>

                            <button
                              className="p-2 hover:bg-zinc-100 rounded-lg text-zinc-400 hover:text-zinc-600 transition-colors cursor-not-allowed opacity-50"
                              title="Thêm người dùng (Khóa)"
                            >
                              <Plus className="w-4 h-4" />
                            </button>
                          </div>

                          {/* Row 2: View, Edit, Delete */}
                          <div className="flex items-center justify-end gap-2">
                            <Link href={`/admin/orders?search=${user.email}`}>
                              <button
                                className="p-2 hover:bg-zinc-100 rounded-lg text-zinc-400 hover:text-zinc-600 transition-colors"
                                title="Xem đơn hàng"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                            </Link>

                            <HasPermission do="write:users">
                              <button
                                className="p-2 hover:bg-zinc-100 rounded-lg text-zinc-600 transition-colors"
                                title="Chỉnh sửa thông tin"
                              >
                                <Edit className="w-4 h-4" />
                              </button>
                            </HasPermission>

                            <HasPermission do="delete:users">
                              <button
                                onClick={() => handleDeleteUser(user.id)}
                                className="p-2 hover:bg-red-50 rounded-lg text-red-500 transition-colors"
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
                    className="px-5 py-2.5 bg-white border border-zinc-200 text-zinc-700 rounded-xl hover:bg-zinc-50 font-bold text-sm transition-all disabled:opacity-50"
                  >
                    Trước
                  </button>
                  <span className="text-sm font-bold text-zinc-500 tracking-widest uppercase">
                    Trang {page} / {totalPages}
                  </span>
                  <button
                    onClick={() => setPage(page + 1)}
                    disabled={page === totalPages}
                    className="px-5 py-2.5 bg-white border border-zinc-200 text-zinc-700 rounded-xl hover:bg-zinc-50 font-bold text-sm transition-all disabled:opacity-50"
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
    </AdminLayout>
  );
}
