'use client';

import Link from 'next/link';
import { useEffect, useState, useCallback } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import { DragDropContext, Droppable, Draggable, DropResult } from '@hello-pangea/dnd';
import { HasPermission } from '@/contexts/AdminAuthContext';
import AuditLogModal from '@/components/admin/AuditLogModal';
import CategoryAttributesModal from '@/components/admin/CategoryAttributesModal';
import { useLanguage } from '@/contexts/LanguageContext';
import {
  History,
  Edit,
  Trash2,
  Plus,
  Eye,
  X,
  Check,
  Package,
  ToggleLeft,
  ToggleRight,
  MoreHorizontal,
  CheckSquare,
  Square,
  Download,
  ArrowDownUp,
  Globe,
  RefreshCw,
  SlidersHorizontal,
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import * as Lucide from 'lucide-react';

interface Category {
  id: number;
  name: string;
  slug: string;
  description: string;
  imageUrl?: string;
  position: number;
  isActive: number;
}

const renderCategoryIcon = (imageUrl: string | undefined) => {
  if (!imageUrl) return null;
  if (
    imageUrl.startsWith('http://') ||
    imageUrl.startsWith('https://') ||
    imageUrl.startsWith('/') ||
    imageUrl.startsWith('data:')
  ) {
    return (
      <img
        src={imageUrl}
        alt=""
        className="w-8 h-8 rounded-lg object-cover border border-zinc-100 shadow-sm"
      />
    );
  }
  // Try to load as Lucide Icon
  const IconComponent = (Lucide as any)[imageUrl];
  if (IconComponent) {
    return (
      <div className="w-8 h-8 rounded-lg bg-zinc-50 border border-zinc-100 flex items-center justify-center text-zinc-600 shadow-sm">
        <IconComponent className="w-4 h-4" />
      </div>
    );
  }
  // Otherwise try to render as CSS Class (like FontAwesome or RemixIcon class)
  return (
    <div className="w-8 h-8 rounded-lg bg-zinc-50 border border-zinc-100 flex items-center justify-center text-zinc-600 shadow-sm">
      <i className={imageUrl} />
    </div>
  );
};

export default function CategoriesPage() {
  const { language } = useLanguage();
  const isEn = language === 'en';

  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [newCategory, setNewCategory] = useState({
    name: '',
    slug: '',
    description: '',
    imageUrl: '',
    position: 0,
  });
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editForm, setEditForm] = useState({
    name: '',
    slug: '',
    description: '',
    imageUrl: '',
    position: 0,
  });
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  // Audit Log State
  const [logModal, setLogModal] = useState<{
    isOpen: boolean;
    categoryId: number | null;
    categoryName: string;
  }>({
    isOpen: false,
    categoryId: null,
    categoryName: '',
  });

  // Dynamic Attributes Modal State
  const [attributeModal, setAttributeModal] = useState<{
    isOpen: boolean;
    categoryId: number | null;
    categoryName: string;
  }>({
    isOpen: false,
    categoryId: null,
    categoryName: '',
  });

  const openLogs = (id: number, name: string) => {
    setLogModal({ isOpen: true, categoryId: id, categoryName: name });
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      setRefreshing(true);
      const response = await fetch(`/api/admin/categories?t=${Date.now()}`, { cache: 'no-store' });
      const data = await response.json();
      if (data.success) {
        const sorted = (data.data || []).sort(
          (a: Category, b: Category) => a.position - b.position
        );
        setCategories(sorted);
      } else if (Array.isArray(data)) {
        const sorted = data.sort((a: Category, b: Category) => a.position - b.position);
        setCategories(sorted);
      }
    } catch (error) {
      console.error('Error fetching categories:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const response = await fetch('/api/admin/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newCategory),
      });

      if (response.ok) {
        toast.success('Thêm danh mục thành công');
        setNewCategory({ name: '', slug: '', description: '', imageUrl: '', position: 0 });
        fetchCategories();
      }
    } catch (error) {
      toast.error('Lỗi khi thêm danh mục');
      console.error('Error adding category:', error);
    }
  };

  const handleEdit = (category: Category) => {
    setEditingId(category.id);
    setEditForm({
      name: category.name,
      slug: category.slug,
      description: category.description || '',
      imageUrl: category.imageUrl || '',
      position: category.position,
    });
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingId) return;

    try {
      const response = await fetch(`/api/admin/categories/${editingId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editForm),
      });

      if (response.ok) {
        toast.success('Cập nhật thành công');
        setEditingId(null);
        fetchCategories();
      }
    } catch (error) {
      toast.error('Lỗi khi cập nhật');
      console.error('Error updating category:', error);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Bạn có chắc muốn xóa danh mục này?')) return;

    try {
      const response = await fetch(`/api/admin/categories/${id}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        toast.success('Đã xóa danh mục');
        fetchCategories();
      }
    } catch (error) {
      toast.error('Lỗi khi xóa');
      console.error('Error deleting category:', error);
    }
  };

  const handleDragEnd = useCallback(
    async (result: DropResult) => {
      if (!result.destination) return;

      const sourceIndex = result.source.index;
      const destIndex = result.destination.index;

      if (sourceIndex === destIndex) return;

      const reordered = Array.from(categories);
      const [moved] = reordered.splice(sourceIndex, 1);
      reordered.splice(destIndex, 0, moved);

      const updated = reordered.map((cat, index) => ({ ...cat, position: index }));
      setCategories(updated);

      setSaving(true);
      try {
        await fetch('/api/admin/categories/reorder', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            items: updated.map((cat) => ({ id: cat.id, position: cat.position })),
          }),
        });
      } catch (error) {
        console.error('Error saving order:', error);
        fetchCategories();
      } finally {
        setSaving(false);
      }
    },
    [categories]
  );

  const handleToggleStatus = async (id: number, currentStatus: number) => {
    try {
      const response = await fetch(`/api/admin/categories/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: currentStatus === 1 ? 0 : 1 }),
      });
      if (response.ok) {
        toast.success('Đã cập nhật trạng thái');
        fetchCategories();
      }
    } catch (error) {
      console.error('Error toggling category status:', error);
      toast.error('Lỗi khi cập nhật trạng thái');
    }
  };

  const handleBulkAction = async (action: 'delete' | 'status', value?: any) => {
    if (action === 'delete' && !confirm(`Bạn có chắc muốn xóa ${selectedIds.length} danh mục?`))
      return;

    try {
      const response = await fetch('/api/admin/categories/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: selectedIds, action, value }),
      });
      if (response.ok) {
        toast.success('Thực hiện thành công');
        setSelectedIds([]);
        fetchCategories();
      }
    } catch (error) {
      console.error('Error in bulk action:', error);
      toast.error('Lỗi khi thực hiện hành động hàng loạt');
    }
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === categories.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(categories.map((c) => c.id));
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
            <h1 className="text-3xl font-bold text-zinc-900">
              {isEn ? 'Categories Management' : 'Quản lý Danh mục'}
            </h1>
            <p className="mt-1 text-sm text-zinc-500">
              {isEn
                ? 'Add, edit, delete and drag-and-drop sort product categories'
                : 'Thêm, sửa, xóa và kéo thả sắp xếp danh mục sản phẩm'}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={fetchCategories}
              disabled={refreshing}
              className="px-4 py-2.5 bg-white text-zinc-700 border border-zinc-200 rounded-xl hover:bg-zinc-50 transition-all font-semibold text-sm flex items-center gap-2 shadow-sm disabled:opacity-50"
              title={isEn ? 'Refresh Data' : 'Làm mới dữ liệu'}
            >
              <RefreshCw className={`w-4 h-4 text-zinc-500 ${refreshing ? 'animate-spin' : ''}`} />
              {isEn ? 'Refresh' : 'Làm mới'}
            </button>
            {saving && (
              <span className="text-sm text-zinc-600 font-bold flex items-center gap-2 bg-zinc-50 px-3 py-2 rounded-lg">
                <span className="animate-spin h-4 w-4 border-2 border-zinc-600 border-t-transparent rounded-full" />
                {isEn ? 'Saving order...' : 'Đang lưu thứ tự...'}
              </span>
            )}

            {/* Import / Export Actions */}
            <div className="flex gap-2 mr-2">
              <input
                type="file"
                id="import-csv"
                className="hidden"
                accept=".csv, .xlsx, .xls"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const formData = new FormData();
                  formData.append('file', file);

                  const toastId = toast.loading('Đang nhập dữ liệu...');
                  try {
                    const res = await fetch('/api/admin/categories/import', {
                      method: 'POST',
                      body: formData,
                    });
                    const data = await res.json();
                    if (res.ok && data.success) {
                      toast.success(data.message || 'Nhập danh mục thành công', { id: toastId });
                      fetchCategories();
                    } else {
                      toast.error(data.error || 'Lỗi nhập dữ liệu', { id: toastId });
                    }
                  } catch (err) {
                    console.error('Error importing categories:', err);
                    toast.error('Lỗi hệ thống', { id: toastId });
                  } finally {
                    e.target.value = ''; // Reset file input
                  }
                }}
              />
              <button
                onClick={() => document.getElementById('import-csv')?.click()}
                className="px-4 py-2 bg-zinc-100 text-zinc-600 rounded-xl font-bold border border-zinc-100 hover:bg-zinc-100 transition-colors flex items-center gap-2 text-sm"
              >
                <Package className="w-4 h-4" /> Import Excel/CSV
              </button>
              <button
                onClick={() => {
                  window.location.href = '/api/admin/categories/export';
                }}
                className="px-4 py-2 bg-zinc-900 text-white rounded-xl font-bold hover:bg-zinc-800 transition-colors flex items-center gap-2 text-sm shadow-sm"
              >
                <Download className="w-4 h-4" /> Export CSV
              </button>
            </div>

            <div className="text-sm font-bold bg-zinc-100 text-zinc-900 px-4 py-2 rounded-xl shadow-sm border border-zinc-200">
              Tổng danh mục: <span className="text-lg ml-1">{categories.length}</span>
            </div>
          </div>
        </div>

        {/* Bulk Action Bar */}
        {selectedIds.length > 0 && (
          <div className="sticky top-4 z-40 bg-zinc-900 text-white p-4 rounded-2xl shadow-2xl flex items-center justify-between animate-in fade-in slide-in-from-top-4 duration-300">
            <div className="flex items-center gap-4">
              <span className="bg-zinc-800 px-3 py-1 rounded-lg text-sm font-bold text-zinc-400">
                {selectedIds.length} mục đã chọn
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
                className="text-sm font-bold text-red-400 hover:text-red-300 transition-colors flex items-center gap-2"
              >
                <Trash2 className="w-4 h-4" /> {isEn ? 'Delete all' : 'Xóa tất cả'}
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

        {/* Drag hint */}
        <div className="bg-zinc-50 border border-zinc-200 rounded-lg px-4 py-3 text-sm text-zinc-700 flex items-center gap-2">
          <ArrowDownUp className="w-5 h-5 flex-shrink-0" />
          {isEn
            ? 'Drag and drop rows below to sort categories. Changes are saved automatically.'
            : 'Kéo thả các hàng trong bảng bên dưới để sắp xếp thứ tự danh mục. Thay đổi được lưu tự động.'}
        </div>

        {/* Form Thêm */}
        <HasPermission do="write:categories">
          <div className="bg-white rounded-3xl shadow-sm border border-zinc-100 p-8">
            <h2 className="text-lg font-black text-zinc-900 mb-6 tracking-tight">
              {isEn ? 'Add new category' : 'Thêm danh mục mới'}
            </h2>
            <form onSubmit={handleAdd} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest ml-1">
                    {isEn ? 'Category Name *' : 'Tên danh mục *'}
                  </label>
                  <input
                    type="text"
                    placeholder={isEn ? 'e.g. Men Shoes' : 'VD: Giày Nam'}
                    value={newCategory.name}
                    onChange={(e) => setNewCategory({ ...newCategory, name: e.target.value })}
                    required
                    className="w-full px-5 py-3 bg-zinc-50 border border-zinc-200 rounded-2xl focus:ring-2 focus:ring-black outline-none focus:bg-white transition-all font-medium"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest ml-1">
                    Slug *
                  </label>
                  <input
                    type="text"
                    placeholder={isEn ? 'e.g. men-shoes' : 'VD: giay-nam'}
                    value={newCategory.slug}
                    onChange={(e) => setNewCategory({ ...newCategory, slug: e.target.value })}
                    required
                    className="w-full px-5 py-3 bg-zinc-50 border border-zinc-200 rounded-2xl focus:ring-2 focus:ring-black outline-none focus:bg-white transition-all font-medium"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest ml-1">
                  {isEn ? 'Description' : 'Mô tả'}
                </label>
                <textarea
                  placeholder={
                    isEn ? 'Enter category description...' : 'Nhập mô tả cho danh mục...'
                  }
                  value={newCategory.description}
                  onChange={(e) => setNewCategory({ ...newCategory, description: e.target.value })}
                  rows={2}
                  className="w-full px-5 py-3 bg-zinc-50 border border-zinc-200 rounded-2xl focus:ring-2 focus:ring-black outline-none focus:bg-white transition-all font-medium"
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest ml-1">
                    {isEn
                      ? 'Image URL / Icon Class / Lucide Name'
                      : 'URL Hình ảnh / Icon Class / Tên Icon Lucide'}
                  </label>
                  <input
                    type="text"
                    placeholder={
                      isEn
                        ? 'e.g. https://... or ri-shirt-line or Shirt'
                        : 'VD: https://... hoặc ri-shirt-line hoặc Shirt'
                    }
                    value={newCategory.imageUrl}
                    onChange={(e) => setNewCategory({ ...newCategory, imageUrl: e.target.value })}
                    className="w-full px-5 py-3 bg-zinc-50 border border-zinc-200 rounded-2xl focus:ring-2 focus:ring-black outline-none focus:bg-white transition-all font-medium"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest ml-1">
                    {isEn ? 'Order (Position)' : 'Vị trí (Thứ tự)'}
                  </label>
                  <input
                    type="number"
                    value={newCategory.position}
                    onChange={(e) =>
                      setNewCategory({ ...newCategory, position: parseInt(e.target.value) })
                    }
                    className="w-full px-5 py-3 bg-zinc-50 border border-zinc-200 rounded-2xl focus:ring-2 focus:ring-black outline-none focus:bg-white transition-all font-medium"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="w-full flex items-center justify-center gap-2 px-6 py-4 bg-black text-white rounded-xl hover:bg-zinc-800 transition-all font-bold shadow-lg shadow-zinc-200 mt-2"
              >
                <Plus className="w-5 h-5" />
                {isEn ? 'Create New Category' : 'Tạo danh mục mới'}
              </button>
            </form>
          </div>
        </HasPermission>

        {/* Danh sách with Drag & Drop */}
        <div className="bg-white rounded-3xl shadow-sm border border-zinc-100 overflow-hidden">
          {loading ? (
            <div className="flex justify-center p-20">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-zinc-900" />
            </div>
          ) : (
            <DragDropContext onDragEnd={handleDragEnd}>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-zinc-100">
                  <thead className="bg-zinc-50/50">
                    <tr>
                      <th className="w-12 px-6 py-4">
                        <button
                          onClick={toggleSelectAll}
                          className="text-zinc-400 hover:text-zinc-900 transition-colors"
                        >
                          {selectedIds.length === categories.length && categories.length > 0 ? (
                            <CheckSquare className="w-5 h-5 text-zinc-600" />
                          ) : (
                            <Square className="w-5 h-5" />
                          )}
                        </button>
                      </th>
                      <th className="px-6 py-4 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                        {isEn ? 'Category Name' : 'Tên danh mục'}
                      </th>
                      <th className="px-6 py-4 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                        Slug
                      </th>
                      <th className="px-6 py-4 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                        {isEn ? 'Status' : 'Trạng thái'}
                      </th>
                      <th className="px-6 py-4 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest w-24">
                        {isEn ? 'Order' : 'Thứ tự'}
                      </th>
                      <th className="px-6 py-4 text-right text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                        {isEn ? 'Actions' : 'Hành động'}
                      </th>
                    </tr>
                  </thead>
                  <Droppable droppableId="categories">
                    {(provided) => (
                      <tbody
                        ref={provided.innerRef}
                        {...provided.droppableProps}
                        className="divide-y divide-zinc-100"
                      >
                        {categories.map((cat, index) => (
                          <Draggable key={cat.id} draggableId={String(cat.id)} index={index}>
                            {(provided, snapshot) => (
                              <tr
                                ref={provided.innerRef}
                                {...provided.draggableProps}
                                className={`${snapshot.isDragging ? 'bg-zinc-50 shadow-lg' : 'hover:bg-zinc-50/50'} transition-colors`}
                                style={{
                                  ...provided.draggableProps.style,
                                  display: snapshot.isDragging ? 'table' : undefined,
                                  width: snapshot.isDragging ? '100%' : undefined,
                                }}
                              >
                                <td className="px-6 py-4">
                                  <div className="flex items-center gap-2">
                                    <button
                                      onClick={() => toggleSelect(cat.id)}
                                      className="text-zinc-300 hover:text-zinc-900 transition-colors"
                                    >
                                      {selectedIds.includes(cat.id) ? (
                                        <CheckSquare className="w-5 h-5 text-zinc-600" />
                                      ) : (
                                        <Square className="w-5 h-5" />
                                      )}
                                    </button>
                                    <div
                                      {...provided.dragHandleProps}
                                      className="text-zinc-300 cursor-grab active:cursor-grabbing hover:text-zinc-500 transition-colors"
                                    >
                                      <MoreHorizontal className="w-5 h-5" />
                                    </div>
                                  </div>
                                </td>

                                <td className="px-6 py-4">
                                  {editingId === cat.id ? (
                                    <input
                                      type="text"
                                      value={editForm.name}
                                      onChange={(e) =>
                                        setEditForm({ ...editForm, name: e.target.value })
                                      }
                                      className="w-full px-3 py-1.5 bg-white border border-zinc-200 rounded-lg text-sm focus:ring-1 focus:ring-black outline-none"
                                    />
                                  ) : (
                                    <div className="flex items-center gap-3">
                                      {renderCategoryIcon(cat.imageUrl)}
                                      <span className="text-sm font-bold text-zinc-900">
                                        {cat.name}
                                      </span>
                                    </div>
                                  )}
                                </td>

                                <td className="px-6 py-4">
                                  {editingId === cat.id ? (
                                    <input
                                      type="text"
                                      value={editForm.slug}
                                      onChange={(e) =>
                                        setEditForm({ ...editForm, slug: e.target.value })
                                      }
                                      className="w-full px-3 py-1.5 bg-white border border-zinc-200 rounded-lg text-sm focus:ring-1 focus:ring-black outline-none"
                                    />
                                  ) : (
                                    <span className="text-sm text-zinc-500 font-mono">
                                      {cat.slug}
                                    </span>
                                  )}
                                </td>

                                <td className="px-6 py-4">
                                  <span
                                    className={`px-3 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider border ${
                                      cat.isActive === 1
                                        ? 'bg-emerald-50 text-emerald-700 border-emerald-100'
                                        : 'bg-zinc-100 text-zinc-600 border-zinc-200'
                                    }`}
                                  >
                                    {cat.isActive === 1 ? 'Active' : 'Hidden'}
                                  </span>
                                </td>

                                <td className="px-6 py-4">
                                  {editingId === cat.id ? (
                                    <input
                                      type="number"
                                      value={editForm.position}
                                      onChange={(e) =>
                                        setEditForm({
                                          ...editForm,
                                          position: parseInt(e.target.value),
                                        })
                                      }
                                      className="w-full px-3 py-1.5 bg-white border border-zinc-200 rounded-lg text-sm focus:ring-1 focus:ring-black outline-none"
                                    />
                                  ) : (
                                    <span className="text-sm font-bold text-zinc-900">
                                      {cat.position}
                                    </span>
                                  )}
                                </td>

                                <td className="px-6 py-4 text-right">
                                  <div className="flex items-center justify-end gap-1">
                                    {editingId === cat.id ? (
                                      <div className="flex gap-2">
                                        <button
                                          onClick={handleUpdate}
                                          className="text-[10px] font-bold px-2 py-1 bg-zinc-900 text-white border border-zinc-950 rounded uppercase hover:bg-zinc-800 transition-colors"
                                        >
                                          Save
                                        </button>
                                        <button
                                          onClick={() => setEditingId(null)}
                                          className="text-[10px] font-bold px-2 py-1 bg-zinc-100 text-zinc-600 border border-zinc-200 rounded uppercase hover:bg-zinc-200 transition-colors"
                                        >
                                          Cancel
                                        </button>
                                      </div>
                                    ) : (
                                      <div className="flex flex-col items-end gap-2">
                                        {/* Row 1: Status, Log, Products */}
                                        <div className="flex items-center justify-end gap-2">
                                          <HasPermission do="write:categories">
                                            <button
                                              onClick={() =>
                                                handleToggleStatus(cat.id, cat.isActive)
                                              }
                                              className={`p-2 border rounded-xl transition-all ${
                                                cat.isActive === 1
                                                  ? 'bg-emerald-50 text-emerald-600 border-emerald-100 hover:bg-emerald-100 hover:text-emerald-700'
                                                  : 'bg-amber-50 text-amber-600 border-amber-100 hover:bg-amber-100 hover:text-amber-700'
                                              }`}
                                              title={
                                                isEn
                                                  ? cat.isActive === 1
                                                    ? 'Hide category'
                                                    : 'Show category'
                                                  : cat.isActive === 1
                                                    ? 'Ẩn danh mục'
                                                    : 'Hiện danh mục'
                                              }
                                            >
                                              {cat.isActive === 1 ? (
                                                <ToggleRight className="w-4 h-4" />
                                              ) : (
                                                <ToggleLeft className="w-4 h-4" />
                                              )}
                                            </button>
                                          </HasPermission>

                                          <HasPermission do="write:categories">
                                            <button
                                              onClick={() => {
                                                setAttributeModal({
                                                  isOpen: true,
                                                  categoryId: cat.id,
                                                  categoryName: cat.name,
                                                });
                                              }}
                                              className="p-2 bg-purple-50 text-purple-700 border border-purple-100 rounded-xl hover:bg-purple-100 hover:text-purple-800 transition-all flex items-center gap-1.5"
                                              title={
                                                isEn
                                                  ? 'Manage Category Attributes'
                                                  : 'Quản lý Thuộc tính'
                                              }
                                            >
                                              <SlidersHorizontal className="w-4 h-4" />
                                              <span className="text-[11px] font-bold hidden xl:inline">
                                                {isEn ? 'Attributes' : 'Thuộc tính'}
                                              </span>
                                            </button>
                                          </HasPermission>

                                          <HasPermission do="view:audit_logs">
                                            <button
                                              onClick={() => {
                                                setLogModal({
                                                  isOpen: true,
                                                  categoryId: cat.id,
                                                  categoryName: cat.name,
                                                });
                                              }}
                                              className="p-2 bg-indigo-50 text-indigo-600 border border-indigo-100 rounded-xl hover:bg-indigo-100 hover:text-indigo-700 transition-all"
                                              title={isEn ? 'History' : 'Lịch sử'}
                                            >
                                              <History className="w-4 h-4" />
                                            </button>
                                          </HasPermission>

                                          <Link
                                            href={`/admin/products?category=${cat.id}`}
                                            className="p-2 bg-zinc-50 text-zinc-700 border border-zinc-200 rounded-xl hover:bg-zinc-100 transition-all"
                                            title={isEn ? 'Products' : 'Sản phẩm'}
                                          >
                                            <Package className="w-4 h-4" />
                                          </Link>
                                        </div>

                                        {/* Row 2: View, Edit, Delete */}
                                        <div className="flex items-center justify-end gap-2">
                                          <a
                                            href={`/category/${cat.slug}`}
                                            target="_blank"
                                            className="p-2 bg-sky-50 text-sky-600 border border-sky-100 rounded-xl hover:bg-sky-100 hover:text-sky-700 transition-all"
                                            title={isEn ? 'View on Web' : 'Xem trên Web'}
                                          >
                                            <Globe className="w-4 h-4" />
                                          </a>

                                          <HasPermission do="write:categories">
                                            <button
                                              onClick={() => handleEdit(cat)}
                                              className="p-2 bg-blue-50 text-blue-600 border border-blue-100 rounded-xl hover:bg-blue-100 hover:text-blue-700 transition-all"
                                              title={isEn ? 'Edit' : 'Chỉnh sửa'}
                                            >
                                              <Edit className="w-4 h-4" />
                                            </button>
                                          </HasPermission>

                                          <HasPermission do="delete:categories">
                                            <button
                                              onClick={() => handleDelete(cat.id)}
                                              className="p-2 bg-red-50 text-red-600 border border-red-100 rounded-xl hover:bg-red-100 hover:text-red-700 transition-all"
                                              title={isEn ? 'Delete' : 'Xóa'}
                                            >
                                              <Trash2 className="w-4 h-4" />
                                            </button>
                                          </HasPermission>
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            )}
                          </Draggable>
                        ))}
                        {provided.placeholder}
                      </tbody>
                    )}
                  </Droppable>
                </table>
              </div>
            </DragDropContext>
          )}
        </div>
      </div>

      <AuditLogModal
        isOpen={logModal.isOpen}
        onClose={() => setLogModal({ ...logModal, isOpen: false })}
        entityType="categories"
        entityId={logModal.categoryId || ''}
        title={logModal.categoryName}
      />

      {attributeModal.isOpen && attributeModal.categoryId && (
        <CategoryAttributesModal
          isOpen={attributeModal.isOpen}
          onClose={() => setAttributeModal({ isOpen: false, categoryId: null, categoryName: '' })}
          categoryId={attributeModal.categoryId}
          categoryName={attributeModal.categoryName}
        />
      )}
    </AdminLayout>
  );
}
