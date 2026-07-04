'use client';

import { useState, useEffect } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import { Shield, Key, Plus, Edit, Trash2, CheckCircle2, XCircle, History } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { HasPermission } from '@/contexts/AdminAuthContext';
import AuditLogModal from '@/components/admin/AuditLogModal';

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
  const [roles, setRoles] = useState<Role[]>([]);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal states
  const [showModal, setShowModal] = useState(false);
  const [editingRole, setEditingRole] = useState<Role | null>(null);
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
      const [rolesRes, permRes] = await Promise.all([
        fetch('/api/admin/roles'),
        fetch('/api/admin/permissions'),
      ]);

      const rolesData = await rolesRes.json();
      const permData = await permRes.json();

      if (rolesData.success) setRoles(rolesData.data);
      if (permData.success) setPermissions(permData.data);
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('Không thể tải dữ liệu phân quyền');
    } finally {
      setLoading(false);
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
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
        toast.success(isEditing ? 'Đã cập nhật vai trò' : 'Đã tạo vai trò mới');
        setShowModal(false);
        fetchData();
      } else {
        toast.error(data.message || data.error || 'Thao tác thất bại');
      }
    } catch (error) {
      console.error('Error saving role:', error);
      toast.error('Lỗi hệ thống');
    }
  };

  const handleDeleteRole = async (id: number) => {
    if (
      !confirm(
        'Bạn có chắc chắn muốn xóa vai trò này? Nhân viên thuộc vai trò này sẽ mất các quyền hạn tương ứng.'
      )
    )
      return;

    try {
      const res = await fetch(`/api/admin/roles/${id}`, { method: 'DELETE' });
      if (res.ok) {
        toast.success('Đã xóa vai trò');
        fetchData();
      } else {
        const data = await res.json();
        toast.error(data.message || data.error || 'Lỗi khi xóa');
      }
    } catch (error) {
      console.error('Error deleting role:', error);
      toast.error('Lỗi hệ thống');
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6 pb-20">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-extrabold text-zinc-900 tracking-tight">
              Vai trò & Quyền hạn
            </h1>
            <p className="text-zinc-500 mt-1">
              Cấu hình các nhóm quyền (Roles) và gán cho nhân viên.
            </p>
          </div>
          <HasPermission do="write:roles">
            <button
              onClick={() => handleOpenModal()}
              className="flex items-center gap-2 px-6 py-3 bg-black text-white rounded-xl hover:bg-zinc-800 transition-all font-bold shadow-lg shadow-zinc-200"
            >
              <Plus className="w-5 h-5" />
              Tạo vai trò mới
            </button>
          </HasPermission>
        </div>

        {/* Roles List */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {loading ? (
            <div className="col-span-full py-20 text-center">Đang tải dữ liệu...</div>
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
                          title="Nhật ký thay đổi"
                        >
                          <History className="w-4 h-4" />
                        </button>
                      </HasPermission>
                      <HasPermission do="write:roles">
                        <button
                          onClick={() => handleOpenModal(role)}
                          className="p-2 bg-blue-50 text-blue-600 border border-blue-100 rounded-lg hover:bg-blue-100 hover:text-blue-700 transition-colors"
                          title="Chỉnh sửa"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                      </HasPermission>
                      {role.name !== 'super_admin' && (
                        <HasPermission do="delete:roles">
                          <button
                            onClick={() => handleDeleteRole(role.id)}
                            className="p-2 bg-red-50 text-red-600 border border-red-100 rounded-lg hover:bg-red-100 hover:text-red-700 transition-colors"
                            title="Xóa"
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
                    {role.description || 'Không có mô tả.'}
                  </p>

                  <div className="mt-6 pt-6 border-t border-gray-50">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">
                        Quyền hạn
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
                          +{role.permissions.length - 5} nữa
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
            <h2 className="text-xl font-bold text-zinc-900">Chưa có danh sách Quyền hạn</h2>
            <p className="text-zinc-700 mt-2">
              Hệ thống cần khởi tạo danh sách các quyền cơ bản (ví dụ: read:products, write:orders)
              trước khi bạn có thể tạo Role.
            </p>
            <button
              className="mt-6 px-6 py-3 bg-zinc-900 text-white rounded-xl font-bold hover:bg-zinc-800 transition-all shadow-md shadow-zinc-900/10"
              onClick={async () => {
                const res = await fetch('/api/admin/permissions/seed', { method: 'POST' });
                if (res.ok) {
                  toast.success('Đã khởi tạo thành công');
                  fetchData();
                }
              }}
            >
              Khởi tạo mặc định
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
                {editingRole ? 'Chỉnh sửa Vai trò' : 'Tạo Vai trò mới'}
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
                      Tên vai trò (Slug)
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
                      placeholder="e.g. content_editor"
                      className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-black outline-none transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-zinc-700 mb-2 uppercase tracking-wide">
                      Mô tả
                    </label>
                    <input
                      type="text"
                      value={form.description}
                      onChange={(e) => setForm({ ...form, description: e.target.value })}
                      placeholder="e.g. Quản lý nội dung bài viết và hình ảnh"
                      className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-black outline-none transition-all"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-4">
                    <label className="block text-sm font-bold text-zinc-700 uppercase tracking-wide">
                      Phân quyền chi tiết
                    </label>
                    <span className="text-xs text-gray-400 italic">
                      Đã chọn {form.permissionIds.length} quyền
                    </span>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                    {permissions.map((p) => {
                      const isSelected = form.permissionIds.includes(p.id);
                      return (
                        <div
                          key={p.id}
                          onClick={() => togglePermission(p.id)}
                          className={`
                            cursor-pointer p-3 rounded-xl border-2 transition-all flex items-center gap-2
                            ${
                              isSelected
                                ? 'border-black bg-zinc-900 text-white shadow-md'
                                : 'border-gray-100 bg-gray-50 text-gray-600 hover:border-zinc-200'
                            }
                          `}
                        >
                          {isSelected ? (
                            <CheckCircle2 className="w-4 h-4" />
                          ) : (
                            <div className="w-4 h-4 border border-zinc-200 rounded-full" />
                          )}
                          <span className="text-[11px] font-bold uppercase truncate">{p.name}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="p-6 bg-gray-50 flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 px-6 py-3 border border-zinc-200 rounded-xl font-bold text-zinc-600 hover:bg-zinc-50 transition-colors"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  className="flex-1 px-6 py-3 bg-black text-white rounded-xl font-bold hover:bg-zinc-800 shadow-xl shadow-zinc-200 transition-all border border-black"
                >
                  {editingRole ? 'Lưu thay đổi' : 'Xác nhận tạo Role'}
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
        title={`Vai trò: ${logModal.roleName}`}
      />
    </AdminLayout>
  );
}
