'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import AdminLayout from '@/components/admin/AdminLayout';
import { toast } from 'react-hot-toast';
import {
  History,
  Edit,
  Trash2,
  Plus,
  X,
  CheckSquare,
  Square,
  ToggleLeft,
  ToggleRight,
  Eye,
  RefreshCw,
} from 'lucide-react';
import { HasPermission } from '@/contexts/AdminAuthContext';
import AuditLogModal from '@/components/admin/AuditLogModal';

interface Warehouse {
  id: number;
  name: string;
  location: string;
  is_active: number;
}

export default function WarehousesPage() {
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({ name: '', location: '' });
  const [editingId, setEditingId] = useState<number | null>(null);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [logModal, setLogModal] = useState<{
    isOpen: boolean;
    warehouseId: number | null;
    warehouseName: string;
  }>({
    isOpen: false,
    warehouseId: null,
    warehouseName: '',
  });

  const openLogs = (id: number, name: string) => {
    setLogModal({ isOpen: true, warehouseId: id, warehouseName: name });
  };

  useEffect(() => {
    fetchWarehouses();
  }, []);

  const toggleSelectAll = () => {
    if (selectedIds.length === warehouses.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(warehouses.map((w) => w.id));
    }
  };

  const toggleSelect = (id: number) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter((itemId) => itemId !== id));
    } else {
      setSelectedIds([...selectedIds, id]);
    }
  };

  const handleBulkAction = async (action: 'status' | 'delete', value?: boolean) => {
    if (!selectedIds.length) return;
    if (action === 'delete' && !confirm(`Bạn có chắc muốn xóa ${selectedIds.length} kho đã chọn?`))
      return;

    try {
      const res = await fetch('/api/admin/warehouses/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: selectedIds, action, value }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success('Thao tác thành công');
        fetchWarehouses();
        setSelectedIds([]);
      } else {
        toast.error(data.message || 'Có lỗi xảy ra');
      }
    } catch (error) {
      console.error('Error in bulk action:', error);
      toast.error('Lỗi hệ thống');
    }
  };

  const fetchWarehouses = async () => {
    try {
      setRefreshing(true);
      const res = await fetch('/api/admin/warehouses', { cache: 'no-store' });
      const data = await res.json();
      if (data.success) {
        setWarehouses(data.data);
      }
    } catch (error) {
      console.error(error);
      toast.error('Lỗi tải danh sách kho');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingId) {
        // Update
        const res = await fetch(`/api/admin/warehouses/${editingId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(formData),
        });
        const data = await res.json();
        if (data.success) {
          toast.success('Cập nhật kho thành công');
          fetchWarehouses();
          closeModal();
        } else {
          toast.error(data.message);
        }
      } else {
        // Create
        const res = await fetch('/api/admin/warehouses', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(formData),
        });
        const data = await res.json();
        if (data.success) {
          toast.success('Thêm kho thành công');
          fetchWarehouses();
          closeModal();
        } else {
          toast.error(data.message);
        }
      }
    } catch (error) {
      console.error('Error saving warehouse:', error);
      toast.error('Có lỗi xảy ra');
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Bạn có chắc muốn xóa kho này?')) return;
    try {
      const res = await fetch(`/api/admin/warehouses/${id}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (data.success) {
        toast.success('Xóa kho thành công');
        fetchWarehouses();
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      console.error('Error deleting warehouse:', error);
      toast.error('Có lỗi xảy ra');
    }
  };

  const openEdit = (w: Warehouse) => {
    setEditingId(w.id);
    setFormData({ name: w.name, location: w.location });
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingId(null);
    setFormData({ name: '', location: '' });
  };

  return (
    <AdminLayout>
      <div className="p-6">
        <div className="flex justify-between items-center mb-6">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-3xl font-bold text-zinc-900">Quản lý Kho hàng</h1>
              <button
                onClick={() => fetchWarehouses()}
                disabled={refreshing}
                className="flex items-center gap-2 px-4 py-2 bg-zinc-900 hover:bg-zinc-700 text-white rounded-xl transition-all font-semibold text-sm disabled:opacity-50"
              >
                <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
                Làm mới
              </button>
            </div>
            <p className="text-zinc-500 mt-1">Hệ thống kho hàng đa điểm (Multi-warehouse).</p>
          </div>
          <HasPermission do="write:warehouses">
            <button
              onClick={() => setShowModal(true)}
              className="flex items-center gap-2 px-6 py-3 bg-black text-white rounded-xl hover:bg-zinc-800 transition-all font-bold shadow-lg shadow-zinc-200"
            >
              <Plus className="w-5 h-5" />
              Thêm Kho mới
            </button>
          </HasPermission>
        </div>

        {/* Bulk Action Bar */}
        {selectedIds.length > 0 && (
          <div className="sticky top-4 z-40 bg-zinc-900 text-white p-4 rounded-2xl shadow-2xl flex items-center justify-between animate-in fade-in slide-in-from-top-4 duration-300 mb-6">
            <div className="flex items-center gap-4">
              <span className="bg-zinc-800 px-3 py-1 rounded-lg text-sm font-bold text-zinc-400">
                {selectedIds.length} kho đã chọn
              </span>
              <div className="h-4 w-px bg-zinc-700" />
              <button
                onClick={() => handleBulkAction('status', true)}
                className="text-sm font-bold hover:text-zinc-400 transition-colors flex items-center gap-2"
              >
                <CheckSquare className="w-4 h-4" /> Kích hoạt
              </button>
              <button
                onClick={() => handleBulkAction('status', false)}
                className="text-sm font-bold hover:text-zinc-400 transition-colors flex items-center gap-2"
              >
                <Square className="w-4 h-4" /> Tạm ẩn
              </button>
              <button
                onClick={() => handleBulkAction('delete')}
                className="text-sm font-bold text-zinc-400 hover:text-zinc-300 transition-colors flex items-center gap-2"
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

        {loading ? (
          <div>Đang tải...</div>
        ) : (
          <div className="bg-white rounded-3xl shadow-sm border border-zinc-100 overflow-x-auto">
            <table className="w-full min-w-[700px]">
              <thead className="bg-zinc-50/50">
                <tr>
                  <th className="w-12 px-6 py-4">
                    <button
                      onClick={toggleSelectAll}
                      className="text-zinc-400 hover:text-zinc-900 transition-colors"
                    >
                      {selectedIds.length === warehouses.length && warehouses.length > 0 ? (
                        <CheckSquare className="w-5 h-5 text-zinc-600" />
                      ) : (
                        <Square className="w-5 h-5" />
                      )}
                    </button>
                  </th>
                  <th className="px-6 py-4 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                    ID
                  </th>
                  <th className="px-6 py-4 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                    Tên Kho
                  </th>
                  <th className="px-6 py-4 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                    Vị trí
                  </th>
                  <th className="px-6 py-4 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                    Trạng thái
                  </th>
                  <th className="px-6 py-4 text-right text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                    Thao tác
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {warehouses.map((w) => (
                  <tr
                    key={w.id}
                    className="hover:bg-zinc-50/50 transition-colors border-b last:border-0 border-zinc-100"
                  >
                    <td className="px-6 py-4 w-12">
                      <button
                        onClick={() => toggleSelect(w.id)}
                        className="text-zinc-300 hover:text-zinc-900 transition-colors"
                      >
                        {selectedIds.includes(w.id) ? (
                          <CheckSquare className="w-5 h-5 text-zinc-600" />
                        ) : (
                          <Square className="w-5 h-5" />
                        )}
                      </button>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-zinc-900">{w.id}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-zinc-900">
                      {w.name}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-zinc-500">
                      {w.location}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <span
                        className={`inline-flex px-3 py-1 text-[10px] font-bold rounded-lg uppercase tracking-wider border ${w.is_active ? 'bg-zinc-50 text-zinc-700 border-zinc-200' : 'bg-zinc-100 text-zinc-500 border-zinc-200'}`}
                      >
                        {w.is_active ? 'Hoạt động' : 'Tạm ẩn'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right">
                      <div className="flex flex-col items-end gap-2">
                        {/* Row 1: Status, Log, Add */}
                        <div className="flex items-center justify-end gap-2">
                          <HasPermission do="write:warehouses">
                            <button
                              onClick={async () => {
                                try {
                                  await fetch('/api/admin/warehouses', {
                                    method: 'PUT',
                                    headers: { 'Content-Type': 'application/json' },
                                    body: JSON.stringify({
                                      id: w.id,
                                      is_active: w.is_active ? 0 : 1,
                                    }),
                                  });
                                  fetchWarehouses();
                                } catch (e) {
                                  console.error('Error updating status:', e);
                                  toast.error('Lỗi cập nhật');
                                }
                              }}
                              className={`p-2 border rounded-xl transition-all ${
                                w.is_active
                                  ? 'bg-emerald-50 text-emerald-600 border-emerald-100 hover:bg-emerald-100 hover:text-emerald-700'
                                  : 'bg-amber-50 text-amber-600 border-amber-100 hover:bg-amber-100 hover:text-amber-700'
                              }`}
                              title={w.is_active ? 'Tạm ẩn kho' : 'Kích hoạt kho'}
                            >
                              {w.is_active ? (
                                <ToggleRight className="w-4 h-4" />
                              ) : (
                                <ToggleLeft className="w-4 h-4" />
                              )}
                            </button>
                          </HasPermission>

                          <HasPermission do="view:audit_logs">
                            <button
                              onClick={() => openLogs(w.id, w.name)}
                              className="p-2 bg-indigo-50 text-indigo-600 border border-indigo-100 rounded-xl hover:bg-indigo-100 hover:text-indigo-700 transition-all"
                              title="Nhật ký thay đổi"
                            >
                              <History className="w-4 h-4" />
                            </button>
                          </HasPermission>

                          <HasPermission do="write:warehouses">
                            <button
                              onClick={() => setShowModal(true)}
                              className="p-2 bg-emerald-50 text-emerald-600 border border-emerald-100 rounded-xl hover:bg-emerald-100 hover:text-emerald-700 transition-all"
                              title="Thêm kho mới"
                            >
                              <Plus className="w-4 h-4" />
                            </button>
                          </HasPermission>
                        </div>

                        {/* Row 2: View, Edit, Delete */}
                        <div className="flex items-center justify-end gap-2">
                          <Link
                            href={`/admin/inventory?warehouse=${w.id}`}
                            className="p-2 bg-sky-50 text-sky-600 border border-sky-100 rounded-xl hover:bg-sky-100 hover:text-sky-700 transition-all"
                            title="Xem tồn kho tại đây"
                          >
                            <Eye className="w-4 h-4" />
                          </Link>

                          <HasPermission do="write:warehouses">
                            <button
                              onClick={() => openEdit(w)}
                              className="p-2 bg-blue-50 text-blue-600 border border-blue-100 rounded-xl hover:bg-blue-100 hover:text-blue-700 transition-all"
                              title="Chỉnh sửa"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                          </HasPermission>

                          <HasPermission do="delete:warehouses">
                            <button
                              onClick={() => handleDelete(w.id)}
                              className="p-2 bg-red-50 text-red-600 border border-red-100 rounded-xl hover:bg-red-100 hover:text-red-700 transition-all"
                              title="Xóa"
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
            {warehouses.length === 0 && (
              <div className="p-4 text-center text-zinc-500">Chưa có kho nào.</div>
            )}
          </div>
        )}

        {/* Modal */}
        {showModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white p-6 rounded-lg w-full max-w-md">
              <h2 className="text-xl font-bold mb-4">{editingId ? 'Sửa Kho' : 'Thêm Kho Mới'}</h2>
              <form onSubmit={handleSubmit}>
                <div className="mb-4">
                  <label className="block text-sm font-medium text-zinc-700 mb-1">Tên Kho</label>
                  <input
                    type="text"
                    required
                    className="w-full border rounded px-3 py-2"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  />
                </div>
                <div className="mb-4">
                  <label className="block text-sm font-medium text-zinc-700 mb-1">
                    Vị trí / Địa chỉ
                  </label>
                  <input
                    type="text"
                    className="w-full border rounded px-3 py-2"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={closeModal}
                    className="px-5 py-2.5 bg-white border border-zinc-200 text-zinc-700 font-bold rounded-xl hover:bg-zinc-50 hover:border-zinc-900 transition-all shadow-2xs text-sm"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-black text-white font-bold rounded-xl hover:bg-zinc-800 transition-all shadow-sm text-sm"
                  >
                    Lưu
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
      <AuditLogModal
        isOpen={logModal.isOpen}
        onClose={() => setLogModal({ ...logModal, isOpen: false })}
        entityType="warehouses"
        entityId={logModal.warehouseId || ''}
        title={`Kho: ${logModal.warehouseName}`}
      />
    </AdminLayout>
  );
}
