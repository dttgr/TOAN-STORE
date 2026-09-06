'use client';

import { useEffect, useState } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import { HasPermission } from '@/contexts/AdminAuthContext';
import AuditLogModal from '@/components/admin/AuditLogModal';
import TableSkeleton from '@/components/admin/TableSkeleton';
import { Edit, Trash2, History, ToggleLeft, ToggleRight, Plus, Eye, RefreshCw } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';

interface MenuItem {
  id: number;
  parentId: number | null;
  location: string;
  title: string;
  titleEn: string | null;
  href: string;
  icon: string | null;
  order: number;
  isActive: number;
  children?: MenuItem[];
}

const LOCATIONS = [
  { id: 'header', name: 'Thanh điều hướng (Header)', nameEn: 'Navigation Bar (Header)' },
  {
    id: 'footer_main',
    name: 'Chân trang - Cột chính (Link lớn)',
    nameEn: 'Footer - Main Column (Large Links)',
  },
  { id: 'footer_help', name: 'Chân trang - Cột Trợ giúp', nameEn: 'Footer - Help Column' },
  { id: 'footer_company', name: 'Chân trang - Cột Công ty', nameEn: 'Footer - Company Column' },
  { id: 'footer_promos', name: 'Chân trang - Cột Khuyến mãi', nameEn: 'Footer - Promos Column' },
  { id: 'footer_bottom', name: 'Chân trang - Dưới cùng', nameEn: 'Footer - Bottom Bar' },
];

export default function AdminMenuManager() {
  const { language } = useLanguage();
  const isEn = language === 'en';

  const [menus, setMenus] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeLocation, setActiveLocation] = useState('header');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState({
    id: null as number | null,
    parentId: null as number | null,
    title: '',
    titleEn: '',
    href: '',
    location: activeLocation === 'all' ? 'header' : activeLocation,
    order: 0,
    isActive: true,
  });

  // Audit Log State
  const [logModal, setLogModal] = useState<{
    isOpen: boolean;
    menuId: number | null;
    menuTitle: string;
  }>({
    isOpen: false,
    menuId: null,
    menuTitle: '',
  });

  const openLogs = (id: number, title: string) => {
    setLogModal({ isOpen: true, menuId: id, menuTitle: title });
  };

  useEffect(() => {
    fetchMenus();
  }, [activeLocation]); // eslint-disable-line react-hooks/exhaustive-deps

  const fetchMenus = async () => {
    try {
      setLoading(true);
      setRefreshing(true);
      const response = await fetch(`/api/admin/menus?location=${activeLocation}&t=${Date.now()}`, {
        cache: 'no-store',
      });
      const data = await response.json();
      if (data.success) {
        setMenus(data.data);
      }
    } catch (error) {
      console.error('Error fetching menus:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const resetForm = () => {
    setFormData({
      id: null,
      parentId: null,
      title: '',
      titleEn: '',
      href: '',
      location: activeLocation,
      order: 0,
      isActive: true,
    });
    setEditingId(null);
    setShowForm(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const method = editingId ? 'PUT' : 'POST';
      const response = await fetch('/api/admin/menus', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          ...(editingId && { id: editingId }),
          titleEn: formData.titleEn || null, // Ensure titleEn is null if empty string
        }),
      });

      if (response.ok) {
        resetForm();
        fetchMenus();
      }
    } catch (error) {
      console.error('Error saving menu item:', error);
    }
  };

  const handleEdit = (m: MenuItem) => {
    setFormData({
      id: m.id,
      title: m.title,
      titleEn: m.titleEn || '',
      href: m.href || '',
      location: m.location,
      parentId: m.parentId,
      order: m.order,
      isActive: m.isActive === 1,
    });
    setEditingId(m.id);
    setShowForm(true);
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Xóa mục menu này?')) return;
    try {
      await fetch(`/api/admin/menus?id=${id}`, { method: 'DELETE' });
      fetchMenus();
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6 text-black">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold">{isEn ? 'Menu Management' : 'Quản lý Menu'}</h1>
            <p className="text-zinc-500">
              {isEn
                ? 'Manage navigation links on Header and Footer'
                : 'Quản lý các liên kết điều hướng trên Header và Footer hệ thống.'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={fetchMenus}
              disabled={refreshing}
              className="px-4 py-2.5 bg-white text-zinc-700 border border-zinc-200 rounded-xl hover:bg-zinc-50 transition-all font-semibold text-sm flex items-center gap-2 shadow-sm disabled:opacity-50"
              title={isEn ? 'Refresh Data' : 'Làm mới dữ liệu'}
            >
              <RefreshCw className={`w-4 h-4 text-zinc-500 ${refreshing ? 'animate-spin' : ''}`} />
              {isEn ? 'Refresh' : 'Làm mới'}
            </button>
            <HasPermission do="write:menus">
              <button
                onClick={() => {
                  resetForm();
                  setShowForm(true);
                  setFormData((f) => ({ ...f, location: activeLocation }));
                }}
                className="flex items-center gap-2 px-6 py-2.5 bg-black text-white rounded-xl hover:bg-zinc-800 transition-all font-bold text-sm shadow-md"
              >
                <Plus className="w-5 h-5" />
                {isEn ? 'Add New Item' : 'Thêm Mục Mới'}
              </button>
            </HasPermission>
          </div>
        </div>

        <div className="flex gap-4 border-b">
          {LOCATIONS.map((loc) => (
            <button
              key={loc.id}
              onClick={() => setActiveLocation(loc.id)}
              className={`pb-2 px-1 text-sm font-medium transition-colors ${activeLocation === loc.id ? 'border-b-2 border-black text-black' : 'text-gray-400 hover:text-black'}`}
            >
              {isEn ? loc.nameEn : loc.name}
            </button>
          ))}
        </div>

        {showForm && (
          <div className="bg-white rounded-lg shadow-lg p-6 max-w-xl animate-in fade-in slide-in-from-top-4">
            <h2 className="text-lg font-bold mb-4">
              {editingId ? 'Sửa mục menu' : 'Thêm mục menu mới'}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Tên hiển thị *</label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full border p-2 rounded outline-none focus:ring-1 focus:ring-black"
                  placeholder="Ví dụ: Giày Nam"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Tên Menu (Tiếng Anh)</label>
                <input
                  type="text"
                  value={formData.titleEn}
                  onChange={(e) => setFormData({ ...formData, titleEn: e.target.value })}
                  className="w-full border p-2 rounded outline-none focus:ring-1 focus:ring-black"
                  placeholder="VD: Men, Women, Jordan..."
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Đường dẫn (HREF) *</label>
                <input
                  type="text"
                  required
                  value={formData.href}
                  onChange={(e) => setFormData({ ...formData, href: e.target.value })}
                  className="w-full border p-2 rounded outline-none focus:ring-1 focus:ring-black"
                  placeholder="/men hoặc https://..."
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Cấp cha (Nếu có)</label>
                <select
                  value={formData.parentId || ''}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      parentId: e.target.value ? parseInt(e.target.value) : null,
                    })
                  }
                  className="w-full border p-2 rounded"
                >
                  <option value="">-- Không có (Cấp cao nhất) --</option>
                  {menus
                    .filter((m) => !m.parentId && m.id !== editingId)
                    .map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.title}
                      </option>
                    ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Vị trí hiển thị</label>
                  <input
                    type="number"
                    value={formData.order}
                    onChange={(e) => setFormData({ ...formData, order: parseInt(e.target.value) })}
                    className="w-full border p-2 rounded outline-none focus:ring-1 focus:ring-black"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Trạng thái</label>
                  <select
                    value={formData.isActive ? '1' : '0'}
                    onChange={(e) => setFormData({ ...formData, isActive: e.target.value === '1' })}
                    className="w-full border p-2 rounded"
                  >
                    <option value="1">Kích hoạt</option>
                    <option value="0">Tạm ẩn</option>
                  </select>
                </div>
              </div>
              <div className="flex gap-2 pt-2">
                <button type="submit" className="px-6 py-2 bg-black text-white rounded-lg">
                  Lưu lại
                </button>
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="px-6 py-2 border rounded-lg"
                >
                  Hủy
                </button>
              </div>
            </form>
          </div>
        )}

        <div className="bg-white rounded-3xl shadow-sm border border-zinc-100 overflow-x-auto">
          {loading ? (
            <TableSkeleton columns={5} rows={5} />
          ) : (
            <table className="min-w-full divide-y divide-zinc-100">
              <thead className="bg-zinc-50/50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-zinc-500 uppercase">
                    Tiêu đề
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-zinc-500 uppercase">
                    Liên kết
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-zinc-500 uppercase">
                    Vị trí
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-zinc-500 uppercase">
                    Trạng thái
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-zinc-500 uppercase">
                    Thao tác
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-zinc-100">
                {menus.map((m) => (
                  <tr key={m.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 font-medium">
                      {m.parentId ? <span className="text-gray-400 mr-2">┗</span> : null}
                      {m.title}
                    </td>
                    <td className="px-6 py-4 text-sm text-zinc-500">{m.href}</td>
                    <td className="px-6 py-4 text-sm text-zinc-500">{m.order}</td>
                    <td className="px-6 py-4">
                      <span
                        className={`px-2 py-1 rounded-full text-[10px] ${m.isActive === 1 ? 'bg-zinc-100 text-zinc-700' : 'bg-zinc-100 text-zinc-700'}`}
                      >
                        {m.isActive === 1 ? 'HIỂN THỊ' : 'ĐANG ẨN'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex flex-col items-end gap-2">
                        {/* Row 1: Status, History, Add */}
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={async () => {
                              try {
                                await fetch(`/api/admin/menus`, {
                                  method: 'PUT',
                                  headers: { 'Content-Type': 'application/json' },
                                  body: JSON.stringify({
                                    id: m.id,
                                    isActive: m.isActive === 1 ? 0 : 1,
                                  }),
                                });
                                fetchMenus();
                              } catch (e) {
                                console.error(e);
                              }
                            }}
                            className={`p-2 border rounded-xl transition-all ${
                              m.isActive === 1
                                ? 'bg-emerald-50 text-emerald-600 border-emerald-100 hover:bg-emerald-100 hover:text-emerald-700'
                                : 'bg-amber-50 text-amber-600 border-amber-100 hover:bg-amber-100 hover:text-amber-700'
                            }`}
                            title={m.isActive === 1 ? 'Tạm ẩn menu' : 'Kích hoạt menu'}
                          >
                            {m.isActive === 1 ? (
                              <ToggleRight className="w-4 h-4" />
                            ) : (
                              <ToggleLeft className="w-4 h-4" />
                            )}
                          </button>

                          <button
                            onClick={() => openLogs(m.id, m.title)}
                            className="p-2 bg-indigo-50 text-indigo-600 border border-indigo-100 rounded-xl hover:bg-indigo-100 hover:text-indigo-700 transition-all"
                            title="Nhật ký thay đổi"
                          >
                            <History className="w-4 h-4" />
                          </button>

                          <button
                            onClick={() => {
                              resetForm();
                              setShowForm(true);
                            }}
                            className="p-2 bg-emerald-50 text-emerald-600 border border-emerald-100 rounded-xl hover:bg-emerald-100 hover:text-emerald-700 transition-all"
                            title="Thêm menu mới"
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                        </div>

                        {/* Row 2: Edit, Delete, View */}
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => handleEdit(m)}
                            className="p-2 bg-blue-50 text-blue-600 border border-blue-100 rounded-xl hover:bg-blue-100 hover:text-blue-700 transition-all"
                            title="Chỉnh sửa"
                          >
                            <Edit className="w-4 h-4" />
                          </button>

                          <button
                            onClick={() => handleDelete(m.id)}
                            className="p-2 bg-red-50 text-red-600 border border-red-100 rounded-xl hover:bg-red-100 hover:text-red-700 transition-all"
                            title="Xóa"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>

                          <a
                            href={m.href}
                            target="_blank"
                            className="p-2 bg-sky-50 text-sky-600 border border-sky-100 rounded-xl hover:bg-sky-100 hover:text-sky-700 transition-all"
                            title="Xem trên website"
                          >
                            <Eye className="w-4 h-4" />
                          </a>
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

      <AuditLogModal
        isOpen={logModal.isOpen}
        onClose={() => setLogModal({ ...logModal, isOpen: false })}
        entityType="menus"
        entityId={logModal.menuId || ''}
        title={`Lịch sử Menu: ${logModal.menuTitle}`}
      />
    </AdminLayout>
  );
}
