'use client';

import React, { useState, useEffect } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import { HasPermission } from '@/contexts/AdminAuthContext';
import AuditLogModal from '@/components/admin/AuditLogModal';
import {
  History,
  UserPlus,
  Shield,
  Mail,
  User,
  ToggleLeft,
  ToggleRight,
  Plus,
  Eye,
  Edit,
  Trash2,
} from 'lucide-react';
import TableSkeleton from '@/components/admin/TableSkeleton';
import { toast } from 'react-hot-toast';

interface AdminUser {
  id: number;
  username: string;
  email: string;
  fullName: string;
  isActive: number;
  roleId: number;
  roleName: string;
  twoFactorEnabled: number;
  twoFactorType: string;
}

interface Role {
  id: number;
  name: string;
  description: string;
}

export default function AdminsPage() {
  const [admins, setAdmins] = useState<AdminUser[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newAdmin, setNewAdmin] = useState({
    username: '',
    email: '',
    fullName: '',
    password: '',
    roleId: '',
  });

  // Audit Log State
  const [logModal, setLogModal] = useState<{
    isOpen: boolean;
    staffId: number | null;
    staffName: string;
  }>({
    isOpen: false,
    staffId: null,
    staffName: '',
  });

  const openLogs = (id: number, name: string) => {
    setLogModal({ isOpen: true, staffId: id, staffName: name });
  };

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [adminsRes, rolesRes] = await Promise.all([
        fetch('/api/admin/staff'),
        fetch('/api/admin/roles'),
      ]);

      const adminsData = await adminsRes.json();
      const rolesData = await rolesRes.json();

      if (adminsData.success) setAdmins(adminsData.data);
      if (rolesData.success) setRoles(rolesData.data);
    } catch (error) {
      console.error('Error fetching admin data:', error);
    } finally {
      setLoading(false);
    }
  };

  const createAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const response = await fetch('/api/admin/staff', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newAdmin),
      });

      const data = await response.json();
      if (response.ok) {
        setShowAddModal(false);
        setNewAdmin({ username: '', email: '', fullName: '', password: '', roleId: '' });
        fetchData();
      } else {
        alert(data.message || 'Lỗi khi tạo nhân viên');
      }
    } catch (error) {
      console.error('Error creating admin:', error);
    }
  };

  const updateAdmin = async (id: number, updates: any) => {
    try {
      const response = await fetch('/api/admin/staff', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, ...updates }),
      });

      if (response.ok) {
        fetchData();
      } else {
        alert('Lỗi khi cập nhật nhân viên');
      }
    } catch (error) {
      console.error('Error updating admin:', error);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-zinc-900">Quản lý Nhân viên</h1>
            <p className="mt-1 text-sm text-zinc-500">Phân quyền và quản lý tài khoản quản trị</p>
          </div>
          <HasPermission do="write:staff">
            <button
              onClick={() => setShowAddModal(true)}
              className="flex items-center gap-2 px-6 py-3 bg-black text-white rounded-xl hover:bg-zinc-800 transition-all font-bold shadow-lg shadow-zinc-200"
            >
              <UserPlus className="w-5 h-5" />
              Thêm nhân viên mới
            </button>
          </HasPermission>
        </div>

        <div className="bg-white rounded-3xl shadow-sm border border-zinc-100 overflow-x-auto">
          {loading ? (
            <TableSkeleton columns={6} rows={5} />
          ) : (
            <table className="min-w-full divide-y divide-zinc-100">
              <thead className="bg-zinc-50/50">
                <tr>
                  <th className="px-6 py-4 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                    Nhân viên
                  </th>
                  <th className="px-6 py-4 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                    Username
                  </th>
                  <th className="px-6 py-4 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                    Vai trò
                  </th>
                  <th className="px-6 py-4 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                    2FA
                  </th>
                  <th className="px-6 py-4 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                    Trạng thái
                  </th>
                  <th className="px-6 py-4 text-right text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                    Hành động
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {admins.map((admin) => (
                  <tr key={admin.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-zinc-900">{admin.fullName}</div>
                      <div className="text-sm text-zinc-500">{admin.email}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-zinc-500">
                      {admin.username}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <HasPermission
                        do="write:staff"
                        fallback={<span className="text-sm text-gray-600">{admin.roleName}</span>}
                      >
                        <select
                          value={admin.roleId || ''}
                          onChange={(e) =>
                            updateAdmin(admin.id, { role_id: parseInt(e.target.value) })
                          }
                          className="text-sm border border-zinc-200 rounded px-2 py-1 outline-none focus:ring-2 focus:ring-black"
                        >
                          <option value="">Chưa gán</option>
                          {roles.map((role) => (
                            <option key={role.id} value={role.id}>
                              {role.name}
                            </option>
                          ))}
                        </select>
                      </HasPermission>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <button
                        onClick={() =>
                          updateAdmin(admin.id, { two_factor_enabled: !admin.twoFactorEnabled })
                        }
                        className={`px-3 py-1 text-[10px] font-bold uppercase rounded border ${
                          admin.twoFactorEnabled
                            ? 'bg-blue-50 text-blue-700 border-blue-200'
                            : 'bg-gray-50 text-zinc-500 border-zinc-200'
                        }`}
                      >
                        {admin.twoFactorEnabled
                          ? admin.twoFactorType === 'totp'
                            ? 'APP'
                            : 'OTP'
                          : 'OFF'}
                      </button>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <HasPermission do="write:staff">
                        <button
                          onClick={() => updateAdmin(admin.id, { is_active: !admin.isActive })}
                          className={`px-3 py-1 text-[10px] font-bold uppercase rounded-lg border ${
                            admin.isActive
                              ? 'bg-green-50 text-green-700 border-green-200'
                              : 'bg-red-50 text-red-700 border-red-200'
                          }`}
                        >
                          {admin.isActive ? 'Hoạt động' : 'Tạm khóa'}
                        </button>
                      </HasPermission>
                    </td>
                    <div className="flex flex-col items-end gap-2">
                      {/* Row 1: Status, Log, Add */}
                      <div className="flex items-center justify-end gap-2">
                        <HasPermission do="write:staff">
                          <button
                            onClick={() =>
                              updateAdmin(admin.id, { is_active: admin.isActive ? 0 : 1 })
                            }
                            className={`p-2 border rounded-lg transition-colors ${
                              admin.isActive
                                ? 'bg-amber-50 text-amber-600 border-amber-100 hover:bg-amber-100'
                                : 'bg-emerald-50 text-emerald-600 border-emerald-100 hover:bg-emerald-100'
                            }`}
                            title={admin.isActive ? 'Tạm khóa' : 'Kích hoạt'}
                          >
                            {admin.isActive ? (
                              <ToggleLeft className="w-4 h-4" />
                            ) : (
                              <ToggleRight className="w-4 h-4" />
                            )}
                          </button>
                        </HasPermission>

                        <HasPermission do="view:audit_logs">
                          <button
                            onClick={() => openLogs(admin.id, admin.fullName)}
                            className="p-2 bg-zinc-50 text-zinc-500 border border-zinc-100 rounded-lg hover:bg-zinc-200 transition-colors"
                            title="Nhật ký thay đổi"
                          >
                            <History className="w-4 h-4" />
                          </button>
                        </HasPermission>

                        <HasPermission do="write:staff">
                          <button
                            onClick={() => setShowAddModal(true)}
                            className="p-2 bg-zinc-50 text-zinc-500 border border-zinc-100 rounded-lg hover:bg-zinc-200 transition-colors"
                            title="Tạo nhân viên mới"
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                        </HasPermission>
                      </div>

                      {/* Row 2: View, Edit, Delete */}
                      <div className="flex items-center justify-end gap-2">
                        <button
                          className="p-2 bg-zinc-50 text-zinc-500 border border-zinc-100 rounded-lg hover:bg-zinc-200 transition-colors"
                          title="Xem chi tiết"
                        >
                          <Eye className="w-4 h-4" />
                        </button>

                        <HasPermission do="write:staff">
                          <button
                            className="p-2 bg-zinc-900 text-white border border-black rounded-lg hover:bg-zinc-800 transition-colors"
                            title="Chỉnh sửa"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                        </HasPermission>

                        <HasPermission do="delete:staff">
                          <button
                            onClick={async () => {
                              if (!confirm('Xóa nhân viên này?')) return;
                              try {
                                await fetch(`/api/admin/staff/${admin.id}`, { method: 'DELETE' });
                                fetchData();
                              } catch (e) {
                                toast.error('Lỗi khi xóa');
                              }
                            }}
                            className="p-2 bg-red-50 text-red-500 border border-red-100 rounded-lg hover:bg-red-100 transition-colors"
                            title="Xóa nhân viên"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </HasPermission>
                      </div>
                    </div>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Add Admin Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
            <h2 className="text-xl font-bold mb-4">Tạo tài khoản Nhân viên</h2>
            <form onSubmit={createAdmin} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-zinc-700 mb-1">Họ tên</label>
                <input
                  type="text"
                  required
                  value={newAdmin.fullName}
                  onChange={(e) => setNewAdmin({ ...newAdmin, fullName: e.target.value })}
                  className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-black outline-none transition-all"
                  placeholder="Nguyễn Văn A"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-zinc-700 mb-1">Username</label>
                  <input
                    type="text"
                    required
                    value={newAdmin.username}
                    onChange={(e) => setNewAdmin({ ...newAdmin, username: e.target.value })}
                    className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-black outline-none transition-all"
                    placeholder="admin_pro"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-700 mb-1">Vai trò</label>
                  <select
                    required
                    value={newAdmin.roleId}
                    onChange={(e) => setNewAdmin({ ...newAdmin, roleId: e.target.value })}
                    className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-black outline-none transition-all"
                  >
                    <option value="">Chọn vai trò</option>
                    {roles.map((role) => (
                      <option key={role.id} value={role.id}>
                        {role.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-zinc-700 mb-1">Email</label>
                <input
                  type="email"
                  required
                  value={newAdmin.email}
                  onChange={(e) => setNewAdmin({ ...newAdmin, email: e.target.value })}
                  className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-black outline-none transition-all"
                  placeholder="admin@toanstore.com"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-zinc-700 mb-1">Mật khẩu</label>
                <input
                  type="password"
                  required
                  value={newAdmin.password}
                  onChange={(e) => setNewAdmin({ ...newAdmin, password: e.target.value })}
                  className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-black outline-none transition-all"
                  placeholder="••••••••"
                />
              </div>
              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="flex-1 px-6 py-3 border border-zinc-200 rounded-xl font-bold text-zinc-600 hover:bg-zinc-50 transition-colors"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="flex-1 px-6 py-3 bg-black text-white rounded-xl hover:bg-zinc-800 transition-all font-bold shadow-lg shadow-zinc-200"
                >
                  Tạo tài khoản
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <AuditLogModal
        isOpen={logModal.isOpen}
        onClose={() => setLogModal({ ...logModal, isOpen: false })}
        entityType="admin_users"
        entityId={logModal.staffId || ''}
        title={`Lịch sử nhân viên: ${logModal.staffName}`}
      />
    </AdminLayout>
  );
}
