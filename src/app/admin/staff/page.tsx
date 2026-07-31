'use client';

import React, { useState, useEffect } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import { HasPermission } from '@/contexts/AdminAuthContext';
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
}

interface Role {
  id: number;
  name: string;
  description: string;
}

export default function AdminsPage() {
  const { t: globalT } = useLanguage();
  const t = globalT.admin.staff;

  const [admins, setAdmins] = useState<AdminUser[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingAdmin, setEditingAdmin] = useState<AdminUser | null>(null);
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
        alert(t.toastUpdateFail);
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
                    {t.colStatus}
                  </th>
                  <th className="px-6 py-4 text-right text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                    {t.colActions}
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
                        onClick={() =>
                          updateAdmin(admin.id, { two_factor_enabled: !admin.twoFactorEnabled })
                        }
                        className={`px-3 py-1 text-[10px] font-bold uppercase rounded border ${
                          admin.twoFactorEnabled
                            ? 'bg-zinc-50 text-zinc-700 border-zinc-200'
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
                                  await fetch(`/api/admin/staff/${admin.id}`, { method: 'DELETE' });
                                  fetchData();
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
                  className="flex-1 px-6 py-3 bg-black text-white rounded-xl hover:bg-zinc-800 transition-all font-bold shadow-lg shadow-zinc-200"
                >
                  {editingAdmin ? t.btnSubmitSave : t.btnSubmitCreate}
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
        title={t.tooltipHistory + ': ' + logModal.staffName}
      />
    </AdminLayout>
  );
}
