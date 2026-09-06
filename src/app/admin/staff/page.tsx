'use client';

import React, { useState, useEffect } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import { HasPermission, useAdminAuth } from '@/contexts/AdminAuthContext';
import AuditLogModal from '@/components/admin/AuditLogModal';
import {
  History,
  UserPlus,
  ToggleLeft,
  ToggleRight,
  Plus,
  Eye,
  Edit,
  Trash2,
  RefreshCw,
  Search,
  Filter,
  Loader2,
  UserCheck,
  Shield,
  X,
} from 'lucide-react';
import TableSkeleton from '@/components/admin/TableSkeleton';
import { toast } from 'react-hot-toast';
import { useLanguage } from '@/contexts/LanguageContext';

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
  isOnline?: boolean;
  lastLogin?: string | null;
}

interface Role {
  id: number;
  name: string;
  description: string;
}

export default function AdminsPage() {
  const { t: globalT } = useLanguage();
  const t = globalT.admin.staff;
  const { admin: currentAdmin } = useAdminAuth();

  const [admins, setAdmins] = useState<AdminUser[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingAdmin, setEditingAdmin] = useState<AdminUser | null>(null);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const [twoFaModal, setTwoFaModal] = useState<{
    open: boolean;
    adminId: number | null;
    isSelf: boolean;
    secret: string;
    qrCode: string;
    otp: string;
    loading: boolean;
  }>({
    open: false,
    adminId: null,
    isSelf: false,
    secret: '',
    qrCode: '',
    otp: '',
    loading: false,
  });

  const handleToggle2FA = async (targetAdmin: AdminUser) => {
    const isSelf = currentAdmin?.id === targetAdmin.id;

    if (targetAdmin.twoFactorEnabled) {
      if (isSelf) {
        if (confirm('Bạn có chắc chắn muốn TẮT xác thực 2 lớp (2FA) cho tài khoản của mình?')) {
          try {
            await updateAdmin(targetAdmin.id, {
              two_factor_enabled: 0,
              two_factor_secret: null,
              two_factor_type: null,
            });
          } catch {
            toast.error('Lỗi khi tắt 2FA');
          }
        }
      } else {
        if (
          confirm(
            `Bạn có chắc muốn RESET / TẮT 2FA cho nhân viên "${targetAdmin.fullName}"? Thao tác này giúp khôi phục quyền truy cập nếu nhân viên bị mất điện thoại.`
          )
        ) {
          updateAdmin(targetAdmin.id, {
            two_factor_enabled: 0,
            two_factor_secret: null,
            two_factor_type: null,
          });
        }
      }
    } else {
      if (isSelf) {
        try {
          toast.loading('Đang khởi tạo mã QR 2FA...', { id: '2fa-init' });
          const res = await fetch('/api/admin/auth/2fa/setup', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'generate' }),
          });
          const data = await res.json();
          toast.dismiss('2fa-init');
          if (res.ok && data.data) {
            setTwoFaModal({
              open: true,
              adminId: targetAdmin.id,
              isSelf: true,
              secret: data.data.secret,
              qrCode: data.data.qrCode,
              otp: '',
              loading: false,
            });
          } else {
            toast.error(data.error || 'Không thể khởi tạo mã QR 2FA');
          }
        } catch {
          toast.dismiss('2fa-init');
          toast.error('Lỗi kết nối khi tạo 2FA');
        }
      } else {
        if (
          confirm(
            `Kích hoạt 2FA qua Email cho nhân viên "${targetAdmin.fullName}"? Mã xác thực 6 số sẽ được gửi trực tiếp đến Email ${targetAdmin.email} khi đăng nhập.`
          )
        ) {
          updateAdmin(targetAdmin.id, { two_factor_enabled: 1, two_factor_type: 'email' });
        }
      }
    }
  };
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
    setRefreshing(true);
    try {
      const [adminsRes, rolesRes] = await Promise.all([
        fetch('/api/admin/staff', { cache: 'no-store' }),
        fetch('/api/admin/roles', { cache: 'no-store' }),
      ]);

      const adminsData = await adminsRes.json();
      const rolesData = await rolesRes.json();

      if (adminsData.success) setAdmins(adminsData.data);
      if (rolesData.success) setRoles(rolesData.data);
    } catch (error) {
      console.error('Error fetching admin data:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleCloseModal = () => {
    setShowAddModal(false);
    setEditingAdmin(null);
    setNewAdmin({ username: '', email: '', fullName: '', password: '', roleId: '' });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const url = editingAdmin ? `/api/admin/staff/${editingAdmin.id}` : '/api/admin/staff';
      const method = editingAdmin ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newAdmin),
      });

      const data = await response.json();
      if (response.ok) {
        toast.success(editingAdmin ? t.toastUpdateSuccess : t.toastCreateSuccess);
        handleCloseModal();
        fetchData();
      } else {
        toast.error(data.message || t.toastSaveFail);
      }
    } catch (error) {
      console.error('Error saving admin:', error);
      toast.error(t.toastConnFail);
    } finally {
      setSaving(false);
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
        toast.success(t.toastUpdateSuccess || 'Đã cập nhật nhân viên');
        fetchData();
      } else {
        toast.error(t.toastUpdateFail);
      }
    } catch (error) {
      console.error('Error updating admin:', error);
      toast.error(t.toastUpdateFail);
    }
  };

  const filteredAdmins = admins.filter((admin) => {
    const matchesSearch =
      !search ||
      admin.fullName.toLowerCase().includes(search.toLowerCase()) ||
      admin.username.toLowerCase().includes(search.toLowerCase()) ||
      admin.email.toLowerCase().includes(search.toLowerCase());

    const matchesRole = roleFilter === 'all' || String(admin.roleId) === roleFilter;
    const matchesStatus =
      statusFilter === 'all' ||
      (statusFilter === 'active' && admin.isActive === 1) ||
      (statusFilter === 'suspended' && admin.isActive === 0);

    return matchesSearch && matchesRole && matchesStatus;
  });

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-zinc-900">{t.title}</h1>
            <p className="mt-1 text-sm text-zinc-500">{t.subtitle}</p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => fetchData()}
              disabled={refreshing}
              className="flex items-center gap-2 px-4 py-2 bg-zinc-900 hover:bg-zinc-700 text-white rounded-xl transition-all font-semibold text-sm disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
              Làm mới
            </button>
            <div className="text-sm font-bold bg-zinc-100 text-zinc-900 px-4 py-2 rounded-xl border border-zinc-200">
              Tổng số: <span className="text-black ml-1">{admins.length}</span>
            </div>
            <HasPermission do="write:staff">
              <button
                onClick={() => setShowAddModal(true)}
                className="flex items-center gap-2 px-6 py-3 bg-black text-white rounded-xl hover:bg-zinc-800 transition-all font-bold shadow-lg shadow-zinc-200"
              >
                <UserPlus className="w-5 h-5" />
                {t.btnAddNew}
              </button>
            </HasPermission>
          </div>
        </div>

        {/* Search & Filter Bar */}
        <div className="bg-white p-4 rounded-2xl shadow-sm border border-zinc-100 flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm kiếm nhân viên theo tên, username, email..."
              className="w-full pl-10 pr-4 py-2.5 bg-zinc-50 border border-zinc-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-black transition-all"
            />
          </div>
          <div className="flex items-center gap-3 w-full md:w-auto">
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-zinc-400" />
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-black"
              >
                <option value="all">Tất cả vai trò</option>
                {roles.map((role) => (
                  <option key={role.id} value={role.id}>
                    {role.name}
                  </option>
                ))}
              </select>
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-black"
            >
              <option value="all">Tất cả trạng thái</option>
              <option value="active">{t.statusActive}</option>
              <option value="suspended">{t.statusSuspended}</option>
            </select>
          </div>
        </div>

        <div className="bg-white rounded-3xl shadow-sm border border-zinc-100 overflow-x-auto">
          {loading ? (
            <TableSkeleton columns={6} rows={5} />
          ) : (
            <table className="min-w-full divide-y divide-zinc-100">
              <thead className="bg-zinc-50/50">
                <tr>
                  <th className="px-6 py-4 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                    {t.colStaff}
                  </th>
                  <th className="px-6 py-4 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                    {t.colUsername}
                  </th>
                  <th className="px-6 py-4 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                    {t.colRole}
                  </th>
                  <th className="px-6 py-4 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                    {t.col2fa}
                  </th>
                  <th className="px-6 py-4 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                    Hoạt động
                  </th>
                  <th className="px-6 py-4 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                    {t.colStatus}
                  </th>
                  <th className="px-6 py-4 text-right text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                    {t.colActions}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {filteredAdmins.map((admin) => (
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
                        fallback={
                          <span className="text-sm text-gray-600">
                            {admin.roleName || t.statusNotAssigned}
                          </span>
                        }
                      >
                        <select
                          value={admin.roleId || ''}
                          onChange={(e) =>
                            updateAdmin(admin.id, { role_id: parseInt(e.target.value) })
                          }
                          className="text-sm border border-zinc-200 rounded px-2 py-1 outline-none focus:ring-2 focus:ring-black"
                        >
                          <option value="">{t.statusNotAssigned}</option>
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
                        onClick={() => handleToggle2FA(admin)}
                        className={`px-3 py-1 text-[10px] font-bold uppercase rounded-lg border transition-all ${
                          admin.twoFactorEnabled
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                            : 'bg-zinc-50 text-zinc-500 border-zinc-200 hover:bg-zinc-100'
                        }`}
                        title={
                          admin.twoFactorEnabled
                            ? 'Click để Tắt / Reset 2FA'
                            : 'Click để Bật / Thiết lập 2FA'
                        }
                      >
                        {admin.twoFactorEnabled
                          ? admin.twoFactorType === 'totp'
                            ? 'APP (TOTP)'
                            : 'EMAIL OTP'
                          : 'OFF (TẮT)'}
                      </button>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {admin.isOnline ? (
                        <div className="flex items-center gap-2">
                          <span className="relative flex h-2.5 w-2.5">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
                          </span>
                          <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200 shadow-xs">
                            Trực tuyến
                          </span>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2 text-xs font-medium text-zinc-500">
                          <span className="h-2 w-2 rounded-full bg-zinc-300"></span>
                          <span>Ngoại tuyến</span>
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <HasPermission do="write:staff">
                        <button
                          onClick={() => updateAdmin(admin.id, { is_active: !admin.isActive })}
                          className={`px-3 py-1 text-[10px] font-bold uppercase rounded-lg border ${
                            admin.isActive
                              ? 'bg-zinc-50 text-zinc-700 border-zinc-200'
                              : 'bg-zinc-50 text-zinc-700 border-zinc-200'
                          }`}
                        >
                          {admin.isActive ? t.statusActive : t.statusSuspended}
                        </button>
                      </HasPermission>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex flex-col items-end gap-2">
                        {/* Row 1: Status, Log, Add */}
                        <div className="flex items-center justify-end gap-2">
                          <HasPermission do="write:staff">
                            <button
                              onClick={async () => {
                                try {
                                  const newStatus = admin.isActive ? 0 : 1;
                                  await fetch(`/api/admin/staff/${admin.id}`, {
                                    method: 'PATCH',
                                    headers: { 'Content-Type': 'application/json' },
                                    body: JSON.stringify({ isActive: newStatus }),
                                  });
                                  fetchData();
                                } catch (e) {
                                  console.error(e);
                                }
                              }}
                              className={`p-2 border rounded-xl transition-all ${
                                admin.isActive
                                  ? 'bg-emerald-50 text-emerald-600 border-emerald-100 hover:bg-emerald-100 hover:text-emerald-700'
                                  : 'bg-amber-50 text-amber-600 border-amber-100 hover:bg-amber-100 hover:text-amber-700'
                              }`}
                              title={t.tooltipToggleStatus}
                            >
                              {admin.isActive ? (
                                <ToggleRight className="w-4 h-4" />
                              ) : (
                                <ToggleLeft className="w-4 h-4" />
                              )}
                            </button>
                          </HasPermission>

                          <HasPermission do="view:audit_logs">
                            <button
                              onClick={() => openLogs(admin.id, admin.fullName)}
                              className="p-2 bg-indigo-50 text-indigo-600 border border-indigo-100 rounded-xl hover:bg-indigo-100 hover:text-indigo-700 transition-all"
                              title={t.tooltipHistory}
                            >
                              <History className="w-4 h-4" />
                            </button>
                          </HasPermission>

                          <HasPermission do="write:staff">
                            <button
                              onClick={() => setShowAddModal(true)}
                              className="p-2 bg-emerald-50 text-emerald-600 border border-emerald-100 rounded-xl hover:bg-emerald-100 hover:text-emerald-700 transition-all"
                              title={t.tooltipAddNew}
                            >
                              <Plus className="w-4 h-4" />
                            </button>
                          </HasPermission>
                        </div>

                        {/* Row 2: View, Edit, Delete */}
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => {
                              toast.success(
                                t.detailToastText
                                  .replace('{fullName}', admin.fullName)
                                  .replace('{email}', admin.email)
                                  .replace('{username}', admin.username)
                                  .replace('{roleName}', admin.roleName || t.statusNotAssigned)
                              );
                            }}
                            className="p-2 bg-sky-50 text-sky-600 border border-sky-100 rounded-xl hover:bg-sky-100 hover:text-sky-700 transition-all"
                            title={t.tooltipDetails}
                          >
                            <Eye className="w-4 h-4" />
                          </button>

                          <HasPermission do="write:staff">
                            <button
                              onClick={() => {
                                setEditingAdmin(admin);
                                setNewAdmin({
                                  username: admin.username,
                                  email: admin.email,
                                  fullName: admin.fullName,
                                  password: '',
                                  roleId: String(admin.roleId || ''),
                                });
                                setShowAddModal(true);
                              }}
                              className="p-2 bg-blue-50 text-blue-600 border border-blue-100 rounded-xl hover:bg-blue-100 hover:text-blue-700 transition-all"
                              title={t.tooltipEdit}
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                          </HasPermission>

                          <HasPermission do="delete:staff">
                            <button
                              onClick={async () => {
                                if (!confirm(t.toastConfirmDelete)) return;
                                try {
                                  const res = await fetch(`/api/admin/staff/${admin.id}`, {
                                    method: 'DELETE',
                                  });
                                  if (res.ok) {
                                    toast.success('Đã xóa nhân viên');
                                    fetchData();
                                  } else {
                                    toast.error(t.toastDeleteFail);
                                  }
                                } catch (error) {
                                  console.error('Error deleting admin:', error);
                                  toast.error(t.toastDeleteFail);
                                }
                              }}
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
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Add / Edit Admin Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
            <h2 className="text-xl font-bold mb-4">
              {editingAdmin ? t.modalEditTitle : t.modalAddTitle}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-zinc-700 mb-1">
                  {t.labelFullName}
                </label>
                <input
                  type="text"
                  required
                  value={newAdmin.fullName}
                  onChange={(e) => setNewAdmin({ ...newAdmin, fullName: e.target.value })}
                  className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-black outline-none transition-all"
                  placeholder={t.placeholderFullName}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-zinc-700 mb-1">
                    {t.labelUsername}
                  </label>
                  <input
                    type="text"
                    required
                    value={newAdmin.username}
                    onChange={(e) => setNewAdmin({ ...newAdmin, username: e.target.value })}
                    className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-black outline-none transition-all"
                    placeholder={t.placeholderUsername}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-700 mb-1">
                    {t.labelRole}
                  </label>
                  <select
                    required
                    value={newAdmin.roleId}
                    onChange={(e) => setNewAdmin({ ...newAdmin, roleId: e.target.value })}
                    className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-black outline-none transition-all"
                  >
                    <option value="">{t.placeholderRole}</option>
                    {roles.map((role) => (
                      <option key={role.id} value={role.id}>
                        {role.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-zinc-700 mb-1">
                  {t.labelEmail}
                </label>
                <input
                  type="email"
                  required
                  value={newAdmin.email}
                  onChange={(e) => setNewAdmin({ ...newAdmin, email: e.target.value })}
                  className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-black outline-none transition-all"
                  placeholder={t.placeholderEmail}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-zinc-700 mb-1">
                  {t.labelPassword} {editingAdmin && t.labelPasswordHint}
                </label>
                <input
                  type="password"
                  required={!editingAdmin}
                  value={newAdmin.password}
                  onChange={(e) => setNewAdmin({ ...newAdmin, password: e.target.value })}
                  className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-black outline-none transition-all"
                  placeholder={editingAdmin ? t.placeholderPasswordEdit : t.placeholderPassword}
                />
              </div>
              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="flex-1 px-6 py-3 border border-zinc-200 rounded-xl font-bold text-zinc-600 hover:bg-zinc-50 transition-colors"
                >
                  {t.btnCancel}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 px-6 py-3 bg-black text-white rounded-xl hover:bg-zinc-800 transition-all font-bold shadow-lg shadow-zinc-200 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  {editingAdmin ? t.btnSubmitSave : t.btnSubmitCreate}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 2FA Setup Modal for Current Admin / Self */}
      {twoFaModal.open && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-zinc-100 animate-in fade-in zoom-in duration-200">
            <div className="flex items-center justify-between pb-4 border-b border-zinc-100">
              <div className="flex items-center gap-2 text-zinc-900 font-bold text-lg">
                <Shield className="w-5 h-5 text-emerald-600" />
                Thiết lập Bảo mật 2FA (Google Authenticator)
              </div>
              <button
                onClick={() => setTwoFaModal({ ...twoFaModal, open: false })}
                className="p-2 hover:bg-zinc-100 rounded-xl text-zinc-400 hover:text-zinc-600 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {twoFaModal.qrCode ? (
              <div className="py-4 space-y-4">
                <p className="text-xs text-zinc-600 text-center leading-relaxed">
                  Dùng ứng dụng <strong className="text-zinc-900">Google Authenticator</strong> hoặc{' '}
                  <strong className="text-zinc-900">Microsoft Authenticator</strong> trên điện thoại
                  để quét mã QR dưới đây:
                </p>

                <div className="flex justify-center p-3 bg-zinc-50 rounded-2xl border border-zinc-200">
                  <img
                    src={twoFaModal.qrCode}
                    alt="2FA QR Code"
                    className="w-48 h-48 rounded-xl shadow-xs"
                  />
                </div>

                <div className="bg-zinc-100 p-3 rounded-xl">
                  <div className="text-[11px] font-semibold text-zinc-500 uppercase tracking-wider mb-1">
                    Mã Secret Key (Sao chép nếu không quét được QR):
                  </div>
                  <div className="font-mono text-sm font-bold text-zinc-800 break-all select-all flex items-center justify-between">
                    <span>{twoFaModal.secret}</span>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(twoFaModal.secret);
                        toast.success('Đã sao chép Secret Key!');
                      }}
                      className="text-xs text-emerald-600 hover:text-emerald-700 font-bold underline ml-2 shrink-0"
                    >
                      Sao chép
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-zinc-700 mb-1.5">
                    Nhập mã 6 chữ số hiển thị trên app Authenticator để xác nhận:
                  </label>
                  <input
                    type="text"
                    maxLength={6}
                    value={twoFaModal.otp}
                    onChange={(e) =>
                      setTwoFaModal({ ...twoFaModal, otp: e.target.value.replace(/\D/g, '') })
                    }
                    placeholder="VD: 123456"
                    className="w-full text-center tracking-[0.5em] font-mono text-xl font-bold px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-black outline-none"
                  />
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setTwoFaModal({ ...twoFaModal, open: false })}
                    className="flex-1 px-4 py-3 border border-zinc-200 rounded-xl font-bold text-zinc-600 hover:bg-zinc-50"
                  >
                    Hủy
                  </button>
                  <button
                    type="button"
                    disabled={twoFaModal.otp.length !== 6 || twoFaModal.loading}
                    onClick={async () => {
                      setTwoFaModal((prev) => ({ ...prev, loading: true }));
                      try {
                        const res = await fetch('/api/admin/auth/2fa/setup', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({
                            action: 'enable',
                            secret: twoFaModal.secret,
                            otp: twoFaModal.otp,
                          }),
                        });
                        const data = await res.json();
                        if (res.ok && data.success) {
                          toast.success('Kích hoạt 2FA thành công!');
                          setTwoFaModal({ ...twoFaModal, open: false });
                          fetchData();
                        } else {
                          toast.error(data.error || 'Mã xác thực không chính xác!');
                        }
                      } catch {
                        toast.error('Lỗi khi kích hoạt 2FA');
                      } finally {
                        setTwoFaModal((prev) => ({ ...prev, loading: false }));
                      }
                    }}
                    className="flex-1 px-4 py-3 bg-black text-white rounded-xl font-bold hover:bg-zinc-800 disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {twoFaModal.loading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      'Xác nhận & Bật'
                    )}
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}

      <AuditLogModal
        isOpen={logModal.isOpen}
        onClose={() => setLogModal({ ...logModal, isOpen: false })}
        entityType="admin_users"
        entityId={logModal.staffId || ''}
        title={t.tooltipHistory + ': ' + logModal.staffName}
      />
    </AdminLayout>
  );
}
