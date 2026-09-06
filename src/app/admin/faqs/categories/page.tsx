'use client';

import { useEffect, useState } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import { HasPermission } from '@/contexts/AdminAuthContext';
import AuditLogModal from '@/components/admin/AuditLogModal';
import { Eye, History, Edit, Trash2, Plus, X, ToggleLeft, ToggleRight } from 'lucide-react';
import { toast } from 'react-hot-toast';

interface HelpLink {
  name: string;
  href: string;
}

interface FAQCategory {
  id: number;
  name: string;
  slug: string;
  description: string;
  icon: string;
  position: number;
  sectionLinks: HelpLink[];
  isActive: number;
}

export default function AdminFAQCategoriesPage() {
  const [categories, setCategories] = useState<FAQCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [viewCategory, setViewCategory] = useState<FAQCategory | null>(null);
  const [logModal, setLogModal] = useState<{
    isOpen: boolean;
    categoryId: number | null;
    categoryName: string;
  }>({
    isOpen: false,
    categoryId: null,
    categoryName: '',
  });
  const [formData, setFormData] = useState({
    name: '',
    slug: '',
    description: '',
    icon: '',
    position: 0,
    isActive: true,
    sectionLinks: [] as HelpLink[],
  });

  useEffect(() => {
    fetchCategories();
  }, []);

  const openLogs = (id: number, name: string) => {
    setLogModal({ isOpen: true, categoryId: id, categoryName: name });
  };

  const fetchCategories = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/admin/faqs/categories');
      const data = await response.json();
      if (data.success) {
        setCategories(data.data);
      }
    } catch (error) {
      console.error('Error fetching categories:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const method = editingId ? 'PUT' : 'POST';
      const response = await fetch('/api/admin/faqs/categories', {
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
          name: '',
          slug: '',
          description: '',
          icon: '',
          position: 0,
          isActive: true,
          sectionLinks: [],
        });
        fetchCategories();
      }
    } catch (error) {
      console.error('Error saving FAQ category:', error);
    }
  };

  const handleEdit = (cat: FAQCategory) => {
    setFormData({
      name: cat.name,
      slug: cat.slug,
      description: cat.description || '',
      icon: cat.icon || '',
      position: cat.position,
      isActive: cat.isActive === 1,
      sectionLinks: Array.isArray(cat.sectionLinks) ? cat.sectionLinks : [],
    });
    setEditingId(cat.id);
    setShowForm(true);
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Bạn có chắc chắn muốn xóa danh mục FAQ này?')) return;

    try {
      const response = await fetch(`/api/admin/faqs/categories?id=${id}`, {
        method: 'DELETE',
      });
      const data = await response.json().catch(() => null);

      if (!response.ok || !data?.success) {
        toast.error(data?.message || 'Không thể xóa danh mục FAQ');
        return;
      }

      fetchCategories();
    } catch (error) {
      console.error('Error deleting FAQ category:', error);
      toast.error('Lỗi khi xóa danh mục FAQ');
    }
  };

  const handleToggleStatus = async (id: number, currentStatus: number) => {
    try {
      const response = await fetch('/api/admin/faqs/categories', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, isActive: currentStatus === 1 ? false : true }),
      });
      if (response.ok) {
        fetchCategories();
      } else {
        toast.error('Lỗi khi cập nhật trạng thái');
      }
    } catch (error) {
      console.error('Error toggling status:', error);
      toast.error('Lỗi khi cập nhật trạng thái');
    }
  };

  const addLink = () => {
    setFormData({
      ...formData,
      sectionLinks: [...formData.sectionLinks, { name: '', href: '' }],
    });
  };

  const updateLink = (index: number, field: 'name' | 'href', value: string) => {
    const newLinks = [...formData.sectionLinks];
    newLinks[index] = { ...newLinks[index], [field]: value };
    setFormData({ ...formData, sectionLinks: newLinks });
  };

  const removeLink = (index: number) => {
    setFormData({
      ...formData,
      sectionLinks: formData.sectionLinks.filter((_, i) => i !== index),
    });
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-zinc-900">Quản lý Danh mục FAQ</h1>
            <p className="mt-1 text-sm text-zinc-500">
              Quản lý danh mục và các thẻ hỗ trợ ngoài trang Help
            </p>
          </div>
          <HasPermission do="write:cms">
            <button
              onClick={() => {
                setShowForm(true);
                setEditingId(null);
              }}
              className="px-4 py-2 bg-black text-white rounded-lg hover:bg-gray-800 flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              Thêm danh mục
            </button>
          </HasPermission>
        </div>

        {showForm && (
          <div className="bg-white rounded-lg shadow p-6 max-w-2xl">
            <h2 className="text-xl font-bold mb-4">
              {editingId ? 'Sửa danh mục' : 'Thêm danh mục mới'}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Tên danh mục</label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full border p-2 rounded focus:ring-2 focus:ring-black outline-none"
                    placeholder="Ví dụ: Đơn hàng"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Slug</label>
                  <input
                    type="text"
                    required
                    value={formData.slug}
                    onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                    className="w-full border p-2 rounded focus:ring-2 focus:ring-black outline-none"
                    placeholder="vi-du-don-hang"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Vị trí</label>
                  <input
                    type="number"
                    value={formData.position}
                    onChange={(e) =>
                      setFormData({ ...formData, position: parseInt(e.target.value) })
                    }
                    className="w-full border p-2 rounded focus:ring-2 focus:ring-black outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Trạng thái</label>
                  <select
                    value={formData.isActive ? '1' : '0'}
                    onChange={(e) => setFormData({ ...formData, isActive: e.target.value === '1' })}
                    className="w-full border p-2 rounded focus:ring-2 focus:ring-black outline-none"
                  >
                    <option value="1">Hoạt động</option>
                    <option value="0">Vô hiệu</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  Các liên kết hỗ trợ (Cấu hình &quot;Thẻ hỗ trợ&quot;)
                </label>
                <div className="space-y-2">
                  {formData.sectionLinks.map((link, idx) => (
                    <div
                      key={idx}
                      className="flex gap-2 items-center bg-gray-50 p-2 rounded border border-dashed"
                    >
                      <input
                        type="text"
                        placeholder="Tên link (Ví dụ: Trạng thái)"
                        value={link.name}
                        onChange={(e) => updateLink(idx, 'name', e.target.value)}
                        className="flex-1 text-sm border p-1 rounded"
                      />
                      <input
                        type="text"
                        placeholder="Đường dẫn (Ví dụ: /orders)"
                        value={link.href}
                        onChange={(e) => updateLink(idx, 'href', e.target.value)}
                        className="flex-1 text-sm border p-1 rounded"
                      />
                      <button
                        type="button"
                        onClick={() => removeLink(idx)}
                        className="text-zinc-500 hover:text-zinc-700 p-1"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={addLink}
                    className="text-sm text-zinc-600 hover:underline"
                  >
                    + Thêm dòng liên kết
                  </button>
                </div>
              </div>

              <div className="flex gap-2 pt-4">
                <button type="submit" className="px-6 py-2 bg-black text-white rounded-lg">
                  Lưu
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
            <div className="p-8 text-center">Đang tải...</div>
          ) : (
            <table className="min-w-full divide-y divide-zinc-100 min-w-[600px]">
              <thead className="bg-zinc-50/50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-zinc-500">
                    Tên & Thẻ hỗ trợ
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-zinc-500">
                    Slug
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-zinc-500">
                    Vị trí
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-zinc-500">
                    Trạng thái
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-zinc-500">
                    Thao tác
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {categories.map((cat) => (
                  <tr key={cat.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <div className="font-medium text-zinc-900">{cat.name}</div>
                      <div className="text-xs text-zinc-500 mt-1">
                        {Array.isArray(cat.sectionLinks) && cat.sectionLinks.length > 0 ? (
                          <span className="text-zinc-600">
                            {cat.sectionLinks.length} liên kết cấu hình
                          </span>
                        ) : (
                          <span className="text-gray-400">Không có thẻ liên kết</span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-zinc-500">{cat.slug}</td>
                    <td className="px-6 py-4 text-sm text-zinc-500">{cat.position}</td>
                    <td className="px-6 py-4">
                      <span
                        className={`px-2 py-1 text-xs rounded-full ${cat.isActive === 1 ? 'bg-zinc-100 text-zinc-800' : 'bg-zinc-100 text-zinc-800'}`}
                      >
                        {cat.isActive === 1 ? 'Hoạt động' : 'Tạm khóa'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setViewCategory(cat)}
                          className="p-2 bg-sky-50 text-sky-600 border border-sky-100 rounded-lg hover:bg-sky-100 hover:text-sky-700 transition-colors"
                          title="Xem chi tiết"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <HasPermission do="view:audit_logs">
                          <button
                            onClick={() => openLogs(cat.id, cat.name)}
                            className="p-2 bg-indigo-50 text-indigo-600 border border-indigo-100 rounded-lg hover:bg-indigo-100 hover:text-indigo-700 transition-colors"
                            title="Nhật ký thay đổi"
                          >
                            <History className="w-4 h-4" />
                          </button>
                        </HasPermission>
                        <HasPermission do="write:cms">
                          <button
                            onClick={() => handleToggleStatus(cat.id, cat.isActive)}
                            className={`p-2 border rounded-lg transition-colors ${
                              cat.isActive === 1
                                ? 'bg-emerald-50 text-emerald-600 border-emerald-100 hover:bg-emerald-100 hover:text-emerald-700'
                                : 'bg-amber-50 text-amber-600 border-amber-100 hover:bg-amber-100 hover:text-amber-700'
                            }`}
                            title={cat.isActive === 1 ? 'Ẩn danh mục' : 'Hiện danh mục'}
                          >
                            {cat.isActive === 1 ? (
                              <ToggleRight className="w-4 h-4" />
                            ) : (
                              <ToggleLeft className="w-4 h-4" />
                            )}
                          </button>
                          <button
                            onClick={() => handleEdit(cat)}
                            className="p-2 bg-blue-50 text-blue-600 border border-blue-100 rounded-lg hover:bg-blue-100 hover:text-blue-700 transition-colors"
                            title="Sửa"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(cat.id)}
                            className="p-2 bg-red-50 text-red-600 border border-red-100 rounded-lg hover:bg-red-100 hover:text-red-700 transition-colors"
                            title="Xóa"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </HasPermission>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {viewCategory && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-2xl bg-white rounded-xl shadow-2xl max-h-[90vh] overflow-hidden flex flex-col">
            <div className="p-6 border-b flex items-center justify-between bg-zinc-50">
              <div>
                <h2 className="text-xl font-bold text-zinc-900">Chi tiết danh mục FAQ</h2>
                <p className="text-sm text-zinc-500">{viewCategory.name}</p>
              </div>
              <button
                onClick={() => setViewCategory(null)}
                className="p-2 text-zinc-400 hover:text-zinc-700 transition-colors"
                title="Đóng"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto">
              <dl className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div>
                  <dt className="text-zinc-500">Tên</dt>
                  <dd className="font-semibold text-zinc-900">{viewCategory.name}</dd>
                </div>
                <div>
                  <dt className="text-zinc-500">Slug</dt>
                  <dd className="font-semibold text-zinc-900">{viewCategory.slug}</dd>
                </div>
                <div>
                  <dt className="text-zinc-500">Vị trí</dt>
                  <dd className="font-semibold text-zinc-900">{viewCategory.position}</dd>
                </div>
                <div>
                  <dt className="text-zinc-500">Trạng thái</dt>
                  <dd className="font-semibold text-zinc-900">
                    {viewCategory.isActive === 1 ? 'Hoạt động' : 'Tạm khóa'}
                  </dd>
                </div>
                <div>
                  <dt className="text-zinc-500">Icon</dt>
                  <dd className="font-semibold text-zinc-900">{viewCategory.icon || 'Không có'}</dd>
                </div>
                <div className="md:col-span-2">
                  <dt className="text-zinc-500">Mô tả</dt>
                  <dd className="font-semibold text-zinc-900">
                    {viewCategory.description || 'Không có mô tả'}
                  </dd>
                </div>
                <div className="md:col-span-2">
                  <dt className="text-zinc-500">Liên kết hỗ trợ</dt>
                  <dd className="mt-2 space-y-2">
                    {Array.isArray(viewCategory.sectionLinks) &&
                    viewCategory.sectionLinks.length > 0 ? (
                      viewCategory.sectionLinks.map((link, index) => (
                        <div
                          key={`${link.href}-${index}`}
                          className="flex items-center justify-between gap-3 rounded-lg border border-zinc-100 bg-zinc-50 p-3"
                        >
                          <span className="font-semibold text-zinc-900">{link.name}</span>
                          <span className="text-zinc-500 text-xs break-all">{link.href}</span>
                        </div>
                      ))
                    ) : (
                      <span className="font-semibold text-zinc-900">Không có liên kết</span>
                    )}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="p-4 border-t bg-zinc-50 text-right">
              <button
                onClick={() => setViewCategory(null)}
                className="px-5 py-2 bg-black text-white rounded-lg hover:bg-zinc-800 transition-colors"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      <AuditLogModal
        isOpen={logModal.isOpen}
        onClose={() => setLogModal({ ...logModal, isOpen: false })}
        entityType="faq_categories"
        entityId={logModal.categoryId || ''}
        title={`FAQ category: ${logModal.categoryName}`}
      />
    </AdminLayout>
  );
}
