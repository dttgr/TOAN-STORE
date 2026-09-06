'use client';

import { useState, useEffect } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import {
  Shield,
  Key,
  Plus,
  Edit,
  Trash2,
  CheckCircle2,
  XCircle,
  History,
  RefreshCw,
  Search,
  CheckSquare,
  Square,
  Loader2,
  Filter,
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import { HasPermission } from '@/contexts/AdminAuthContext';
import AuditLogModal from '@/components/admin/AuditLogModal';
import { useLanguage } from '@/contexts/LanguageContext';

interface Permission {
  id: number;
  name: string;
  description: string;
}

interface Role {
  id: number;
  name: string;
  description: string;
  permissions: { id: number; name: string }[];
}

export default function RolesManagementPage() {
  const { t: globalT } = useLanguage();
  const t = globalT.admin.roles;

  const [roles, setRoles] = useState<Role[]>([]);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Modal states
  const [showModal, setShowModal] = useState(false);
  const [editingRole, setEditingRole] = useState<Role | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [permissionSearch, setPermissionSearch] = useState('');
  const [form, setForm] = useState({
    name: '',
    description: '',
    permissionIds: [] as number[],
  });

  // Audit Log State
  const [logModal, setLogModal] = useState<{
    isOpen: boolean;
    roleId: number | null;
    roleName: string;
  }>({
    isOpen: false,
    roleId: null,
    roleName: '',
  });

  const openLogs = (id: number, name: string) => {
    setLogModal({ isOpen: true, roleId: id, roleName: name });
  };

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      setRefreshing(true);
      const [rolesRes, permRes] = await Promise.all([
        fetch('/api/admin/roles', { cache: 'no-store' }),
        fetch('/api/admin/permissions', { cache: 'no-store' }),
      ]);

      const rolesData = await rolesRes.json();
      const permData = await permRes.json();

      if (rolesData.success) setRoles(rolesData.data);
      if (permData.success) setPermissions(permData.data);
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error(t.toastFetchFail);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleOpenModal = (role?: Role) => {
    if (role) {
      setEditingRole(role);
      setForm({
        name: role.name,
        description: role.description || '',
        permissionIds: role.permissions.map((p) => p.id),
      });
    } else {
      setEditingRole(null);
      setForm({ name: '', description: '', permissionIds: [] });
    }
    setShowModal(true);
  };

  const togglePermission = (id: number) => {
    setForm((prev) => ({
      ...prev,
      permissionIds: prev.permissionIds.includes(id)
        ? prev.permissionIds.filter((pId) => pId !== id)
        : [...prev.permissionIds, id],
    }));
  };

  const selectAllPermissions = () => {
    setForm((prev) => ({
      ...prev,
      permissionIds: permissions.map((p) => p.id),
    }));
  };

  const deselectAllPermissions = () => {
    setForm((prev) => ({
      ...prev,
      permissionIds: [],
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    const isEditing = !!editingRole;
    const url = isEditing ? `/api/admin/roles/${editingRole.id}` : '/api/admin/roles';
    const method = isEditing ? 'PATCH' : 'POST';

    try {
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();

      if (data.success) {
        toast.success(isEditing ? t.toastUpdateSuccess : t.toastCreateSuccess);
        setShowModal(false);
        fetchData();
      } else {
        toast.error(data.message || data.error || t.toastSaveFail);
      }
    } catch (error) {
      console.error('Error saving role:', error);
      toast.error(t.toastSysError);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteRole = async (id: number) => {
    if (!confirm(t.toastDeleteConfirm)) return;

    try {
      const res = await fetch(`/api/admin/roles/${id}`, { method: 'DELETE' });
      if (res.ok) {
        toast.success(t.toastDeleteSuccess);
        fetchData();
      } else {
        const data = await res.json();
        toast.error(data.message || data.error || t.toastDeleteFail);
      }
    } catch (error) {
      console.error('Error deleting role:', error);
      toast.error(t.toastSysError);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6 pb-20">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-extrabold text-zinc-900 tracking-tight">{t.title}</h1>
            <p className="text-zinc-500 mt-1">{t.subtitle}</p>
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
              Tổng vai trò: <span className="text-black ml-1">{roles.length}</span>
            </div>
            <HasPermission do="write:roles">
              <button
                onClick={() => handleOpenModal()}
                className="flex items-center gap-2 px-6 py-3 bg-black text-white rounded-xl hover:bg-zinc-800 transition-all font-bold shadow-lg shadow-zinc-200"
              >
                <Plus className="w-5 h-5" />
                {t.btnAddNew}
              </button>
            </HasPermission>
          </div>
        </div>

        {/* Roles List */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {loading ? (
            <div className="col-span-full py-20 text-center">{t.loading}</div>
          ) : (
            roles.map((role) => (
              <div
                key={role.id}
                className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden group hover:shadow-md transition-shadow"
              >
                <div className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="p-3 bg-zinc-50 rounded-xl">
                      <Shield className="w-6 h-6 text-zinc-900" />
                    </div>
                    <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <HasPermission do="view:audit_logs">
                        <button
                          onClick={() => openLogs(role.id, role.name)}
                          className="p-2 bg-indigo-50 text-indigo-600 border border-indigo-100 rounded-lg hover:bg-indigo-100 hover:text-indigo-700 transition-colors"
                          title={t.tooltipHistory}
                        >
                          <History className="w-4 h-4" />
                        </button>
                      </HasPermission>
                      <HasPermission do="write:roles">
                        <button
                          onClick={() => handleOpenModal(role)}
                          className="p-2 bg-blue-50 text-blue-600 border border-blue-100 rounded-lg hover:bg-blue-100 hover:text-blue-700 transition-colors"
                          title={t.tooltipEdit}
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                      </HasPermission>
                      {role.name !== 'super_admin' && (
                        <HasPermission do="delete:roles">
                          <button
                            onClick={() => handleDeleteRole(role.id)}
                            className="p-2 bg-red-50 text-red-600 border border-red-100 rounded-lg hover:bg-red-100 hover:text-red-700 transition-colors"
                            title={t.tooltipDelete}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </HasPermission>
                      )}
                    </div>
                  </div>

                  <h3 className="text-xl font-bold text-zinc-900 capitalize">
                    {role.name.replace('_', ' ')}
                  </h3>
                  <p className="text-sm text-zinc-500 mt-1 line-clamp-2 min-h-[40px]">
                    {role.description || t.noDesc}
                  </p>

                  <div className="mt-6 pt-6 border-t border-gray-50">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">
                        {t.permissionsLabel}
                      </span>
                      <span className="text-xs font-bold px-2 py-1 bg-zinc-100 rounded-md">
                        {role.permissions.length}
                      </span>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {role.permissions.slice(0, 5).map((p) => (
                        <span
                          key={p.id}
                          className="text-[10px] font-bold px-2 py-0.5 bg-gray-50 text-zinc-500 border border-gray-100 rounded uppercase"
                        >
                          {p.name.split(':')[1] || p.name}
                        </span>
                      ))}
                      {role.permissions.length > 5 && (
                        <span className="text-[10px] font-bold px-2 py-0.5 text-gray-400 italic">
                          {t.andMore.replace('{count}', String(role.permissions.length - 5))}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Permissions Master List Check (If empty) */}
        {!loading && permissions.length === 0 && (
          <div className="bg-zinc-50 border border-zinc-100 rounded-2xl p-8 text-center max-w-2xl mx-auto">
            <Key className="w-12 h-12 text-zinc-500 mx-auto mb-4" />
            <h2 className="text-xl font-bold text-zinc-900">{t.initTitle}</h2>
            <p className="text-zinc-700 mt-2">{t.initDesc}</p>
            <button
              className="mt-6 px-6 py-3 bg-zinc-900 text-white rounded-xl font-bold hover:bg-zinc-800 transition-all shadow-md shadow-zinc-900/10"
              onClick={async () => {
                const res = await fetch('/api/admin/permissions/seed', { method: 'POST' });
                if (res.ok) {
                  toast.success(t.toastInitSuccess);
                  fetchData();
                }
              }}
            >
              {t.btnInitDefault}
            </button>
          </div>
        )}
      </div>

      {/* Modal Add/Edit */}
      {showModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[999] flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl max-w-4xl w-full overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-6 border-b border-gray-100 flex items-center justify-between">
              <h3 className="text-xl font-bold">
                {editingRole ? t.modalEditTitle : t.modalAddTitle}
              </h3>
              <button
                onClick={() => setShowModal(false)}
                className="p-2 hover:bg-gray-100 rounded-full transition-colors"
              >
                <XCircle className="w-6 h-6 text-gray-400" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="flex-1 overflow-hidden flex flex-col">
              <div className="p-8 space-y-8 overflow-y-auto flex-1">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-bold text-zinc-700 mb-2 uppercase tracking-wide">
                      {t.labelRoleName}
                    </label>
                    <input
                      type="text"
                      required
                      value={form.name}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          name: e.target.value.toLowerCase().replace(/\s+/g, '_'),
                        })
                      }
                      placeholder={t.placeholderRoleName}
                      className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-black outline-none transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-zinc-700 mb-2 uppercase tracking-wide">
                      {t.labelDesc}
                    </label>
                    <input
                      type="text"
                      value={form.description}
                      onChange={(e) => setForm({ ...form, description: e.target.value })}
                      placeholder={t.placeholderDesc}
                      className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-black outline-none transition-all"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4">
                    <div>
                      <label className="block text-sm font-bold text-zinc-700 uppercase tracking-wide">
                        {t.detailPermLabel}
                      </label>
                      <span className="text-xs text-gray-400 italic">
                        {t.selectedCount.replace('{count}', String(form.permissionIds.length))} /{' '}
                        {permissions.length}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={selectAllPermissions}
                        className="text-xs font-bold px-3 py-1.5 bg-zinc-100 hover:bg-zinc-200 text-zinc-700 rounded-lg transition-all"
                      >
                        ✓ Chọn tất cả
                      </button>
                      <button
                        type="button"
                        onClick={deselectAllPermissions}
                        className="text-xs font-bold px-3 py-1.5 bg-zinc-100 hover:bg-zinc-200 text-zinc-700 rounded-lg transition-all"
                      >
                        ✕ Bỏ chọn tất cả
                      </button>
                    </div>
                  </div>

                  {/* Permission Search */}
                  <div className="relative mb-4">
                    <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
                    <input
                      type="text"
                      value={permissionSearch}
                      onChange={(e) => setPermissionSearch(e.target.value)}
                      placeholder="Tìm kiếm quyền hạn (vd: products, read, write, orders)..."
                      className="w-full pl-10 pr-4 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-xs outline-none focus:ring-2 focus:ring-black transition-all"
                    />
                  </div>

                  {/* Group Permissions by Module */}
                  {(() => {
                    const filteredPerms = permissions.filter(
                      (p) =>
                        !permissionSearch ||
                        p.name.toLowerCase().includes(permissionSearch.toLowerCase()) ||
                        (p.description &&
                          p.description.toLowerCase().includes(permissionSearch.toLowerCase()))
                    );

                    const groups: Record<string, Permission[]> = {};
                    filteredPerms.forEach((p) => {
                      const moduleName = p.name.includes(':') ? p.name.split(':')[1] : 'Hệ thống';
                      if (!groups[moduleName]) groups[moduleName] = [];
                      groups[moduleName].push(p);
                    });

                    return (
                      <div className="space-y-4">
                        {Object.entries(groups).map(([mod, perms]) => (
                          <div
                            key={mod}
                            className="bg-zinc-50/50 p-4 rounded-2xl border border-zinc-100"
                          >
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-xs font-black text-zinc-900 uppercase tracking-widest flex items-center gap-1.5">
                                <Shield className="w-3.5 h-3.5 text-zinc-600" />
                                {mod} (
                                {perms.filter((p) => form.permissionIds.includes(p.id)).length}/
                                {perms.length})
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  const modIds = perms.map((p) => p.id);
                                  const allSelected = modIds.every((id) =>
                                    form.permissionIds.includes(id)
                                  );
                                  setForm((prev) => ({
                                    ...prev,
                                    permissionIds: allSelected
                                      ? prev.permissionIds.filter((id) => !modIds.includes(id))
                                      : Array.from(new Set([...prev.permissionIds, ...modIds])),
                                  }));
                                }}
                                className="text-[10px] font-bold text-zinc-500 hover:text-black uppercase"
                              >
                                {perms.every((p) => form.permissionIds.includes(p.id))
                                  ? 'Bỏ chọn nhóm'
                                  : 'Chọn nhóm'}
                              </button>
                            </div>
                            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5">
                              {perms.map((p) => {
                                const isSelected = form.permissionIds.includes(p.id);
                                return (
                                  <div
                                    key={p.id}
                                    onClick={() => togglePermission(p.id)}
                                    className={`
                                      cursor-pointer p-2.5 rounded-xl border-2 transition-all flex items-center gap-2
                                      ${
                                        isSelected
                                          ? 'border-black bg-zinc-900 text-white shadow-md'
                                          : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400'
                                      }
                                    `}
                                  >
                                    {isSelected ? (
                                      <CheckCircle2 className="w-4 h-4 shrink-0 text-white" />
                                    ) : (
                                      <div className="w-4 h-4 border border-zinc-300 rounded-full shrink-0" />
                                    )}
                                    <span
                                      className="text-[11px] font-bold uppercase truncate"
                                      title={p.name}
                                    >
                                      {p.name}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        ))}
                      </div>
                    );
                  })()}
                </div>
              </div>

              <div className="p-6 bg-gray-50 flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 px-6 py-3 border border-zinc-200 rounded-xl font-bold text-zinc-600 hover:bg-zinc-50 transition-colors"
                >
                  {t.btnCancel}
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 px-6 py-3 bg-black text-white rounded-xl font-bold hover:bg-zinc-800 shadow-xl shadow-zinc-200 transition-all border border-black disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  {editingRole ? t.btnSubmitSave : t.btnSubmitCreate}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <AuditLogModal
        isOpen={logModal.isOpen}
        onClose={() => setLogModal({ ...logModal, isOpen: false })}
        entityType="roles"
        entityId={logModal.roleId || ''}
        title={t.title + ': ' + logModal.roleName}
      />
    </AdminLayout>
  );
}
