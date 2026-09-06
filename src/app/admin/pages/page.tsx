'use client';

import { useEffect, useState } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import { HasPermission } from '@/contexts/AdminAuthContext';
import AuditLogModal from '@/components/admin/AuditLogModal';
import TableSkeleton from '@/components/admin/TableSkeleton';
import { History, Eye, Edit, Trash2, Plus, ToggleLeft, ToggleRight, RefreshCw } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { formatDate } from '@/lib/utils/date-utils';

interface Page {
  id: number;
  title: string;
  slug: string;
  content: string;
  isActive: number;
  metaTitle: string;
  metaDescription: string;
  createdAt: string;
}

export default function AdminPagesManager() {
  const { language } = useLanguage();
  const isEn = language === 'en';

  const [pages, setPages] = useState<Page[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState({
    title: '',
    slug: '',
    content: '',
    metaTitle: '',
    metaDescription: '',
    isActive: true,
  });

  // Audit Log State
  const [logModal, setLogModal] = useState<{
    isOpen: boolean;
    pageId: number | null;
    pageTitle: string;
  }>({
    isOpen: false,
    pageId: null,
    pageTitle: '',
  });

  const openLogs = (id: number, title: string) => {
    setLogModal({ isOpen: true, pageId: id, pageTitle: title });
  };

  const resetForm = () => {
    setFormData({
      title: '',
      slug: '',
      content: '',
      metaTitle: '',
      metaDescription: '',
      isActive: true,
    });
    setEditingId(null);
  };

  useEffect(() => {
    fetchPages();
  }, []);

  const fetchPages = async () => {
    try {
      setLoading(true);
      setRefreshing(true);
      const response = await fetch(`/api/admin/pages?t=${Date.now()}`, { cache: 'no-store' });
      const data = await response.json();
      if (data.success) {
        setPages(data.data);
      }
    } catch (error) {
      console.error('Error fetching pages:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const method = editingId ? 'PUT' : 'POST';
      const response = await fetch('/api/admin/pages', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          ...(editingId && { id: editingId }),
        }),
      });

      if (response.ok) {
        setShowForm(false);
        setEditingId(null);
        setFormData({
          title: '',
          slug: '',
          content: '',
          metaTitle: '',
          metaDescription: '',
          isActive: true,
        });
        fetchPages();
      }
    } catch (error) {
      console.error('Error saving page:', error);
    }
  };

  const handleEdit = (p: Page) => {
    setFormData({
      title: p.title,
      slug: p.slug,
      content: p.content || '',
      metaTitle: p.metaTitle || '',
      metaDescription: p.metaDescription || '',
      isActive: p.isActive === 1,
    });
    setEditingId(p.id);
    setShowForm(true);
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Bạn có chắc chắn muốn xóa trang này?')) return;
    try {
      const response = await fetch(`/api/admin/pages?id=${id}`, { method: 'DELETE' });
      if (response.ok) fetchPages();
    } catch (error) {
      console.error('Error deleting page:', error);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-zinc-900">
              {isEn ? 'CMS Pages Management' : 'Quản lý Trang nội dung'}
            </h1>
            <p className="mt-1 text-sm text-zinc-500">
              {isEn
                ? 'Manage Policies, FAQ, and other CMS pages'
                : 'Quản lý các trang Chính sách, Giới thiệu, và các trang nội dung CMS khác.'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={fetchPages}
              disabled={refreshing}
              className="px-4 py-2.5 bg-white text-zinc-700 border border-zinc-200 rounded-xl hover:bg-zinc-50 transition-all font-semibold text-sm flex items-center gap-2 shadow-sm disabled:opacity-50"
              title={isEn ? 'Refresh Data' : 'Làm mới dữ liệu'}
            >
              <RefreshCw className={`w-4 h-4 text-zinc-500 ${refreshing ? 'animate-spin' : ''}`} />
              {isEn ? 'Refresh' : 'Làm mới'}
            </button>
            <HasPermission do="write:pages">
              <button
                onClick={() => {
                  setShowForm(true);
                  setEditingId(null);
                  resetForm();
                }}
                className="flex items-center gap-2 px-6 py-2.5 bg-black text-white rounded-xl hover:bg-zinc-800 transition-all font-bold text-sm shadow-md"
              >
                <Plus className="w-5 h-5" />
                {isEn ? 'Create New Page' : 'Tạo Trang Mới'}
              </button>
            </HasPermission>
          </div>
        </div>

        {showForm && (
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-bold mb-4">{editingId ? 'Sửa trang' : 'Tạo trang mới'}</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Tiêu đề trang *</label>
                  <input
                    type="text"
                    required
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    className="w-full border p-2 rounded outline-none focus:ring-1 focus:ring-black"
                    placeholder="Ví dụ: Chính sách bảo hành"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Slug (Đường dẫn) *</label>
                  <input
                    type="text"
                    required
                    value={formData.slug}
                    onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                    className="w-full border p-2 rounded outline-none focus:ring-1 focus:ring-black"
                    placeholder="chinh-sach-bao-hanh"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Nội dung (HTML chuyên sâu)</label>
                <textarea
                  rows={15}
                  value={formData.content}
                  onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                  className="w-full border p-2 rounded font-mono text-sm outline-none focus:ring-1 focus:ring-black"
                  placeholder="Nhập nội dung HTML của trang..."
                />
              </div>

              <div className="grid grid-cols-2 gap-4 border-t pt-4 mt-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Meta Title (SEO)</label>
                  <input
                    type="text"
                    value={formData.metaTitle}
                    onChange={(e) => setFormData({ ...formData, metaTitle: e.target.value })}
                    className="w-full border p-2 rounded text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Trạng thái</label>
                  <select
                    value={formData.isActive ? '1' : '0'}
                    onChange={(e) => setFormData({ ...formData, isActive: e.target.value === '1' })}
                    className="w-full border p-2 rounded text-sm"
                  >
                    <option value="1">Hiển thị</option>
                    <option value="0">Ẩn</option>
                  </select>
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  type="submit"
                  className="px-6 py-2 bg-black text-white rounded-lg hover:bg-gray-800"
                >
                  Lưu trang
                </button>
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="px-6 py-2 border rounded-lg hover:bg-gray-50"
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
                    Trang
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-zinc-500 uppercase">
                    Slug
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-zinc-500 uppercase">
                    Trạng thái
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-zinc-500 uppercase">
                    Ngày tạo
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-zinc-500 uppercase">
                    Thao tác
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-zinc-100">
                {pages.map((p) => (
                  <tr key={p.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 font-medium text-zinc-900">{p.title}</td>
                    <td className="px-6 py-4 text-sm text-zinc-500">/help/{p.slug}</td>
                    <td className="px-6 py-4 text-sm">
                      <span
                        className={`px-2 py-1 rounded-full text-xs ${p.isActive === 1 ? 'bg-zinc-100 text-zinc-800' : 'bg-zinc-100 text-zinc-800'}`}
                      >
                        {p.isActive === 1 ? 'Hoạt động' : 'Đã ẩn'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-zinc-500">{formatDate(p.createdAt)}</td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex flex-col items-end gap-2">
                        {/* Row 1: Status, History, Add */}
                        <div className="flex items-center justify-end gap-2">
                          <HasPermission do="write:pages">
                            <button
                              onClick={async () => {
                                try {
                                  await fetch(`/api/admin/pages`, {
                                    method: 'PATCH',
                                    headers: { 'Content-Type': 'application/json' },
                                    body: JSON.stringify({ id: p.id, isActive: !p.isActive }),
                                  });
                                  fetchPages();
                                } catch (e) {
                                  console.error('Lỗi cập nhật');
                                }
                              }}
                              className={`p-2 border rounded-xl transition-all ${
                                p.isActive
                                  ? 'bg-emerald-50 text-emerald-600 border-emerald-100 hover:bg-emerald-100 hover:text-emerald-700'
                                  : 'bg-amber-50 text-amber-600 border-amber-100 hover:bg-amber-100 hover:text-amber-700'
                              }`}
                              title={p.isActive ? 'Tạm ẩn trang' : 'Kích hoạt trang'}
                            >
                              {p.isActive ? (
                                <ToggleRight className="w-4 h-4" />
                              ) : (
                                <ToggleLeft className="w-4 h-4" />
                              )}
                            </button>
                          </HasPermission>

                          <HasPermission do="view:audit_logs">
                            <button
                              onClick={() => openLogs(p.id, p.title)}
                              className="p-2 bg-indigo-50 text-indigo-600 border border-indigo-100 rounded-xl hover:bg-indigo-100 hover:text-indigo-700 transition-all"
                              title="Xem nhật ký"
                            >
                              <History className="w-4 h-4" />
                            </button>
                          </HasPermission>

                          <button
                            onClick={() => {
                              resetForm();
                              setShowForm(true);
                            }}
                            className="p-2 bg-emerald-50 text-emerald-600 border border-emerald-100 rounded-xl hover:bg-emerald-100 hover:text-emerald-700 transition-all"
                            title="Thêm trang mới"
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                        </div>

                        {/* Row 2: View, Edit, Delete */}
                        <div className="flex items-center justify-end gap-2">
                          <a
                            href={`/help/${p.slug}`}
                            target="_blank"
                            className="p-2 bg-sky-50 text-sky-600 border border-sky-100 rounded-xl hover:bg-sky-100 hover:text-sky-700 transition-all"
                            title="Xem trang"
                          >
                            <Eye className="w-4 h-4" />
                          </a>

                          <HasPermission do="write:pages">
                            <button
                              onClick={() => handleEdit(p)}
                              className="p-2 bg-blue-50 text-blue-600 border border-blue-100 rounded-xl hover:bg-blue-100 hover:text-blue-700 transition-all"
                              title="Chỉnh sửa"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                          </HasPermission>

                          <HasPermission do="delete:pages">
                            <button
                              onClick={() => handleDelete(p.id)}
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
          )}
        </div>
      </div>

      <AuditLogModal
        isOpen={logModal.isOpen}
        onClose={() => setLogModal({ ...logModal, isOpen: false })}
        entityType="pages"
        entityId={logModal.pageId || ''}
        title={`Lịch sử trang: ${logModal.pageTitle}`}
      />
    </AdminLayout>
  );
}
