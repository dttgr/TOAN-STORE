'use client';

import React, { useState, useEffect } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import { formatDate } from '@/lib/utils/date-utils';
import { HasPermission } from '@/contexts/AdminAuthContext';
import AuditLogModal from '@/components/admin/AuditLogModal';
import {
  History,
  Eye,
  Edit,
  Trash2,
  ToggleLeft,
  ToggleRight,
  CheckSquare,
  Square,
  X,
  Plus,
  Upload,
  Loader2,
  Newspaper,
  RefreshCw,
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useLanguage } from '@/contexts/LanguageContext';

interface News {
  id: number;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  image_url: string;
  category: string;
  author_name: string;
  is_published: number;
  views: number;
  published_at: string | null;
  created_at: string;
}

function NewsThumbnail({ src, alt }: { src?: string; alt: string }) {
  const [error, setError] = useState(false);

  if (!src || error) {
    return (
      <div className="w-[60px] h-[40px] bg-zinc-100 border border-zinc-200 rounded flex items-center justify-center text-zinc-400 shrink-0">
        <Newspaper className="w-5 h-5" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      onError={() => setError(true)}
      className="w-[60px] h-[40px] object-cover rounded shrink-0 border border-zinc-200"
    />
  );
}

export default function AdminNewsPage() {
  const { language } = useLanguage();
  const isEn = language === 'en';

  const [news, setNews] = useState<News[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [publishedFilter, setPublishedFilter] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingNews, setEditingNews] = useState<News | null>(null);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [uploadingImage, setUploadingImage] = useState(false);

  // Audit Log State
  const [logModal, setLogModal] = useState<{
    isOpen: boolean;
    newsId: number | null;
    newsTitle: string;
  }>({
    isOpen: false,
    newsId: null,
    newsTitle: '',
  });

  const openLogs = (id: number, title: string) => {
    setLogModal({ isOpen: true, newsId: id, newsTitle: title });
  };

  const [formData, setFormData] = useState({
    title: '',
    excerpt: '',
    content: '',
    image_url: '',
    category: '',
    is_published: false,
  });

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setUploadingImage(true);
      const data = new FormData();
      data.append('file', file);

      const res = await fetch('/api/upload', {
        method: 'POST',
        body: data,
      });

      const json = await res.json();
      if (res.ok && json.success) {
        setFormData((prev) => ({ ...prev, image_url: json.data?.url || json.url || '' }));
        toast.success(isEn ? 'Image uploaded!' : 'Đã tải ảnh lên!');
      } else {
        toast.error(json.message || (isEn ? 'Failed to upload image' : 'Lỗi tải ảnh'));
      }
    } catch (err) {
      console.error('Error uploading image:', err);
      toast.error(isEn ? 'Upload failed' : 'Tải ảnh thất bại');
    } finally {
      setUploadingImage(false);
    }
  };

  useEffect(() => {
    fetchNews();
  }, [search, categoryFilter, publishedFilter]); // eslint-disable-line react-hooks/exhaustive-deps

  const fetchNews = async () => {
    try {
      setLoading(true);
      setRefreshing(true);
      const params = new URLSearchParams();
      if (search) params.append('search', search);
      if (categoryFilter) params.append('category', categoryFilter);
      if (publishedFilter) params.append('published', publishedFilter);
      params.append('t', Date.now().toString());

      const response = await fetch(`/api/admin/news?${params.toString()}`, {
        cache: 'no-store',
      });
      const data = await response.json();
      if (data.success) {
        setNews(data.data || []);
      }
    } catch (error) {
      console.error('Error fetching news:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const url = editingNews ? `/api/admin/news/${editingNews.id}` : '/api/admin/news';
      const method = editingNews ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      const result = await response.json();

      if (result.success) {
        toast.success(
          editingNews
            ? isEn
              ? 'Updated successfully!'
              : 'Cập nhật thành công!'
            : isEn
              ? 'Created successfully!'
              : 'Tạo mới thành công!'
        );
        setShowForm(false);
        setEditingNews(null);
        resetForm();
        fetchNews();
      } else {
        toast.error(result.message || (isEn ? 'An error occurred' : 'Có lỗi xảy ra'));
      }
    } catch (error) {
      console.error('Error saving news:', error);
      toast.error(isEn ? 'Error saving news' : 'Lỗi khi lưu tin tức');
    }
  };

  const handleDelete = async (id: number) => {
    if (
      !confirm(
        isEn
          ? 'Are you sure you want to delete this news article?'
          : 'Bạn có chắc muốn xóa tin tức này?'
      )
    )
      return;

    try {
      const response = await fetch(`/api/admin/news/${id}`, { method: 'DELETE' });
      const result = await response.json();

      if (result.success) {
        toast.success(isEn ? 'Deleted successfully!' : 'Xóa thành công!');
        fetchNews();
      } else {
        toast.error(result.message);
      }
    } catch (error) {
      console.error('Error deleting news:', error);
    }
  };

  const handleToggleStatus = async (id: number, currentStatus: number) => {
    try {
      const response = await fetch(`/api/admin/news/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isPublished: currentStatus === 1 ? 0 : 1 }),
      });
      if (response.ok) {
        toast.success(isEn ? 'Status updated' : 'Đã cập nhật trạng thái');
        fetchNews();
      }
    } catch (error) {
      console.error('Error toggling status:', error);
      toast.error(isEn ? 'Error updating status' : 'Lỗi khi cập nhật trạng thái');
    }
  };

  const handleBulkAction = async (action: 'delete' | 'status', value?: any) => {
    if (
      action === 'delete' &&
      !confirm(
        isEn
          ? `Are you sure you want to delete ${selectedIds.length} articles?`
          : `Bạn có chắc muốn xóa ${selectedIds.length} bài viết?`
      )
    )
      return;

    try {
      const response = await fetch('/api/admin/news/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: selectedIds, action, value }),
      });
      if (response.ok) {
        toast.success(isEn ? 'Successfully executed' : 'Thực hiện thành công');
        setSelectedIds([]);
        fetchNews();
      }
    } catch (error) {
      console.error('Error in bulk action:', error);
      toast.error(isEn ? 'Error executing bulk action' : 'Lỗi khi thực hiện hành động hàng loạt');
    }
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === news.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(news.map((n) => n.id));
    }
  };

  const toggleSelect = (id: number) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter((i) => i !== id));
    } else {
      setSelectedIds([...selectedIds, id]);
    }
  };

  const handleEdit = (newsItem: News) => {
    setEditingNews(newsItem);
    setFormData({
      title: newsItem.title,
      excerpt: newsItem.excerpt || '',
      content: newsItem.content,
      image_url: newsItem.image_url || '',
      category: newsItem.category || '',
      is_published: newsItem.is_published === 1,
    });
    setShowForm(true);
  };

  const resetForm = () => {
    setFormData({
      title: '',
      excerpt: '',
      content: '',
      image_url: '',
      category: '',
      is_published: false,
    });
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold">{isEn ? 'News Management' : 'Quản Lý Tin Tức'}</h1>
          <div className="flex items-center gap-2">
            <button
              onClick={fetchNews}
              disabled={refreshing}
              className="px-4 py-2.5 bg-white text-zinc-700 border border-zinc-200 rounded-xl hover:bg-zinc-50 transition-all font-semibold text-sm flex items-center gap-2 shadow-sm disabled:opacity-50"
              title={isEn ? 'Refresh Data' : 'Làm mới dữ liệu'}
            >
              <RefreshCw className={`w-4 h-4 text-zinc-500 ${refreshing ? 'animate-spin' : ''}`} />
              {isEn ? 'Refresh' : 'Làm mới'}
            </button>
            <HasPermission do="write:news">
              <button
                onClick={() => {
                  setEditingNews(null);
                  resetForm();
                  setShowForm(!showForm);
                }}
                className="flex items-center gap-2 px-6 py-2.5 bg-black text-white rounded-xl hover:bg-zinc-800 transition-all font-bold shadow-lg shadow-zinc-200 text-sm"
              >
                {showForm ? (isEn ? 'Cancel' : 'Hủy bỏ') : isEn ? 'Create New Post' : 'Tạo Tin Mới'}
              </button>
            </HasPermission>
          </div>
        </div>

        {/* Bulk Action Bar */}
        {selectedIds.length > 0 && (
          <div className="sticky top-4 z-40 bg-zinc-900 text-white p-4 rounded-2xl shadow-2xl flex items-center justify-between animate-in fade-in slide-in-from-top-4 duration-300">
            <div className="flex items-center gap-4">
              <span className="bg-zinc-800 px-3 py-1 rounded-lg text-sm font-bold text-zinc-400">
                {selectedIds.length} {isEn ? 'articles selected' : 'bài viết đã chọn'}
              </span>
              <div className="h-4 w-px bg-zinc-700" />
              <button
                onClick={() => handleBulkAction('status', true)}
                className="text-sm font-bold hover:text-zinc-400 transition-colors flex items-center gap-2"
              >
                <CheckSquare className="w-4 h-4" /> {isEn ? 'Publish' : 'Xuất bản'}
              </button>
              <button
                onClick={() => handleBulkAction('status', false)}
                className="text-sm font-bold hover:text-zinc-400 transition-colors flex items-center gap-2"
              >
                <Square className="w-4 h-4" /> {isEn ? 'Draft' : 'Gỡ xuống'}
              </button>
              <button
                onClick={() => handleBulkAction('delete')}
                className="text-sm font-bold text-red-400 hover:text-red-300 transition-colors flex items-center gap-2"
              >
                <Trash2 className="w-4 h-4" /> {isEn ? 'Delete selected' : 'Xóa tất cả'}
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

        {/* Form */}
        {showForm && (
          <div className="bg-white rounded-lg p-6 shadow-sm">
            <h2 className="text-xl font-bold mb-4">
              {editingNews
                ? isEn
                  ? 'Edit News Article'
                  : 'Chỉnh Sửa Tin Tức'
                : isEn
                  ? 'Create New Post'
                  : 'Tạo Tin Tức Mới'}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">
                  {isEn ? 'Title *' : 'Tiêu đề *'}
                </label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  required
                  className="w-full border border-zinc-200 rounded-lg px-3 py-2"
                  placeholder={isEn ? 'Enter article title...' : 'Nhập tiêu đề tin tức'}
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  {isEn ? 'Short Description' : 'Mô tả ngắn'}
                </label>
                <textarea
                  value={formData.excerpt}
                  onChange={(e) => setFormData({ ...formData, excerpt: e.target.value })}
                  rows={2}
                  className="w-full border border-zinc-200 rounded-lg px-3 py-2"
                  placeholder={
                    isEn ? 'Brief description about the post...' : 'Mô tả ngắn gọn về tin tức'
                  }
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  {isEn ? 'Content *' : 'Nội dung *'}
                </label>
                <textarea
                  value={formData.content}
                  onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                  required
                  rows={8}
                  className="w-full border border-zinc-200 rounded-lg px-3 py-2"
                  placeholder={
                    isEn ? 'Detailed article content...' : 'Nội dung chi tiết của tin tức'
                  }
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-2">
                    {isEn ? 'Article Thumbnail' : 'Hình ảnh tin tức'}
                  </label>
                  <div className="flex gap-2 items-center">
                    <input
                      type="text"
                      value={formData.image_url}
                      onChange={(e) => setFormData({ ...formData, image_url: e.target.value })}
                      className="flex-1 border border-zinc-200 rounded-lg px-3 py-2 text-sm"
                      placeholder={isEn ? 'Image URL or upload...' : 'URL ảnh hoặc tải lên...'}
                    />
                    <label className="cursor-pointer bg-zinc-900 hover:bg-zinc-800 text-white px-3 py-2 rounded-lg text-sm font-medium flex items-center gap-1 shrink-0">
                      {uploadingImage ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Upload className="w-4 h-4" />
                      )}
                      <span>{isEn ? 'Upload' : 'Tải ảnh'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleImageUpload}
                        disabled={uploadingImage}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">
                    {isEn ? 'Category' : 'Danh mục'}
                  </label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full border border-zinc-200 rounded-lg px-3 py-2"
                  >
                    <option value="">
                      {isEn ? '-- Select Category --' : '-- Chọn danh mục --'}
                    </option>
                    <option value="Sản Phẩm">{isEn ? 'Products' : 'Sản Phẩm'}</option>
                    <option value="Thể Thao">{isEn ? 'Sports' : 'Thể Thao'}</option>
                    <option value="Bền Vững">{isEn ? 'Sustainability' : 'Bền Vững'}</option>
                    <option value="Công Ty">{isEn ? 'Company' : 'Công Ty'}</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="is_published"
                  checked={formData.is_published}
                  onChange={(e) => setFormData({ ...formData, is_published: e.target.checked })}
                  className="mr-2"
                />
                <label htmlFor="is_published" className="text-sm font-medium">
                  {isEn ? 'Publish immediately' : 'Xuất bản ngay'}
                </label>
              </div>

              <div className="flex gap-3">
                <button
                  type="submit"
                  className="px-6 py-2 bg-black text-white rounded-lg hover:bg-gray-800"
                >
                  {editingNews ? (isEn ? 'Update' : 'Cập Nhật') : isEn ? 'Create' : 'Tạo Mới'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowForm(false);
                    setEditingNews(null);
                    resetForm();
                  }}
                  className="px-6 py-2 border border-zinc-200 rounded-lg hover:bg-gray-50"
                >
                  {isEn ? 'Cancel' : 'Hủy'}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Filters */}
        <div className="bg-white rounded-lg p-4 shadow-sm">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <input
              type="text"
              placeholder={isEn ? 'Search title...' : 'Tìm kiếm tiêu đề...'}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="border border-zinc-200 rounded-lg px-3 py-2"
            />
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="border border-zinc-200 rounded-lg px-3 py-2"
            >
              <option value="">{isEn ? 'All Categories' : 'Tất cả danh mục'}</option>
              <option value="Sản Phẩm">{isEn ? 'Products' : 'Sản Phẩm'}</option>
              <option value="Thể Thao">{isEn ? 'Sports' : 'Thể Thao'}</option>
              <option value="Bền Vững">{isEn ? 'Sustainability' : 'Bền Vững'}</option>
              <option value="Công Ty">{isEn ? 'Company' : 'Công Ty'}</option>
            </select>
            <select
              value={publishedFilter}
              onChange={(e) => setPublishedFilter(e.target.value)}
              className="border border-zinc-200 rounded-lg px-3 py-2"
            >
              <option value="">{isEn ? 'All Statuses' : 'Tất cả trạng thái'}</option>
              <option value="published">{isEn ? 'Published' : 'Đã xuất bản'}</option>
              <option value="draft">{isEn ? 'Draft' : 'Bản nháp'}</option>
            </select>
          </div>
        </div>

        {/* News Table */}
        <div className="bg-white rounded-lg shadow-sm overflow-x-auto">
          <table className="w-full min-w-[700px]">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="w-12 px-6 py-4">
                  <button
                    onClick={toggleSelectAll}
                    className="text-zinc-400 hover:text-zinc-900 transition-colors"
                  >
                    {selectedIds.length === news.length && news.length > 0 ? (
                      <CheckSquare className="w-5 h-5 text-zinc-600" />
                    ) : (
                      <Square className="w-5 h-5" />
                    )}
                  </button>
                </th>
                <th className="px-6 py-4 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                  {isEn ? 'Title' : 'Tiêu đề'}
                </th>
                <th className="px-6 py-4 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                  {isEn ? 'Category' : 'Danh mục'}
                </th>
                <th className="px-6 py-4 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                  {isEn ? 'Author' : 'Tác giả'}
                </th>
                <th className="px-6 py-4 text-center text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                  {isEn ? 'Status' : 'Trạng thái'}
                </th>
                <th className="px-6 py-4 text-center text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                  {isEn ? 'Views' : 'Lượt xem'}
                </th>
                <th className="px-6 py-4 text-center text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                  {isEn ? 'Created At' : 'Ngày tạo'}
                </th>
                <th className="px-6 py-4 text-right text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                  {isEn ? 'Actions' : 'Hành động'}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-zinc-500">
                    {isEn ? 'Loading...' : 'Đang tải...'}
                  </td>
                </tr>
              ) : !news || news.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-zinc-500">
                    {isEn ? 'No news articles found' : 'Không có tin tức nào'}
                  </td>
                </tr>
              ) : (
                news.map((item) => (
                  <tr
                    key={item.id}
                    className="hover:bg-zinc-50/50 transition-colors border-b last:border-0 border-zinc-100"
                  >
                    <td className="px-6 py-4">
                      <button
                        onClick={() => toggleSelect(item.id)}
                        className="text-zinc-300 hover:text-zinc-900 transition-colors"
                      >
                        {selectedIds.includes(item.id) ? (
                          <CheckSquare className="w-5 h-5 text-zinc-600" />
                        ) : (
                          <Square className="w-5 h-5" />
                        )}
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <NewsThumbnail src={item.image_url} alt={item.title} />
                        <div className="max-w-xs">
                          <p className="font-medium line-clamp-1">{item.title}</p>
                          <p className="text-sm text-zinc-500 line-clamp-1">{item.excerpt}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm">{item.category || '-'}</td>
                    <td className="px-4 py-3 text-sm">{item.author_name || '-'}</td>
                    <td className="px-4 py-3 text-center">
                      <button
                        onClick={() => handleToggleStatus(item.id, item.is_published)}
                        className={`flex items-center gap-2 mx-auto px-3 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all border ${
                          item.is_published === 1
                            ? 'bg-zinc-50 text-zinc-700 border-zinc-200'
                            : 'bg-zinc-100 text-zinc-500 border-zinc-200'
                        }`}
                      >
                        {item.is_published === 1 ? (
                          <>
                            <ToggleRight className="w-4 h-4" /> {isEn ? 'Published' : 'Đã xuất bản'}
                          </>
                        ) : (
                          <>
                            <ToggleLeft className="w-4 h-4" /> {isEn ? 'Draft' : 'Bản nháp'}
                          </>
                        )}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-center text-sm">{item.views}</td>
                    <td className="px-4 py-3 text-center text-sm">{formatDate(item.created_at)}</td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col items-end gap-2">
                        {/* Row 1: Status, Log, Add */}
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => handleToggleStatus(item.id, item.is_published)}
                            className={`p-2 border rounded-xl transition-all ${
                              item.is_published === 1
                                ? 'bg-emerald-50 text-emerald-600 border-emerald-100 hover:bg-emerald-100 hover:text-emerald-700'
                                : 'bg-amber-50 text-amber-600 border-amber-100 hover:bg-amber-100 hover:text-amber-700'
                            }`}
                            title={
                              item.is_published === 1
                                ? isEn
                                  ? 'Depublish article'
                                  : 'Gỡ bài viết'
                                : isEn
                                  ? 'Publish article'
                                  : 'Xuất bản bài viết'
                            }
                          >
                            {item.is_published === 1 ? (
                              <ToggleRight className="w-4 h-4" />
                            ) : (
                              <ToggleLeft className="w-4 h-4" />
                            )}
                          </button>

                          <HasPermission do="read:audit_logs">
                            <button
                              onClick={() => openLogs(item.id, item.title)}
                              className="p-2 bg-indigo-50 text-indigo-600 border border-indigo-100 rounded-xl hover:bg-indigo-100 hover:text-indigo-700 transition-all"
                              title={isEn ? 'Change history log' : 'Nhật ký thay đổi'}
                            >
                              <History className="w-4 h-4" />
                            </button>
                          </HasPermission>

                          <button
                            onClick={() => {
                              setEditingNews(null);
                              resetForm();
                              setShowForm(true);
                            }}
                            className="p-2 bg-emerald-50 text-emerald-600 border border-emerald-100 rounded-xl hover:bg-emerald-100 hover:text-emerald-700 transition-all"
                            title={isEn ? 'Create new post' : 'Thêm mới bài viết'}
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                        </div>

                        {/* Row 2: View, Edit, Delete */}
                        <div className="flex items-center justify-end gap-2">
                          <a
                            href={`/news/${item.slug}`}
                            target="_blank"
                            className="p-2 bg-sky-50 text-sky-600 border border-sky-100 rounded-xl hover:bg-sky-100 hover:text-sky-700 transition-all"
                            title={isEn ? 'View on website' : 'Xem trên website'}
                          >
                            <Eye className="w-4 h-4" />
                          </a>

                          <HasPermission do="write:news">
                            <button
                              onClick={() => handleEdit(item)}
                              className="p-2 bg-blue-50 text-blue-600 border border-blue-100 rounded-xl hover:bg-blue-100 hover:text-blue-700 transition-all"
                              title={isEn ? 'Edit' : 'Chỉnh sửa'}
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                          </HasPermission>

                          <HasPermission do="delete:news">
                            <button
                              onClick={() => handleDelete(item.id)}
                              className="p-2 bg-red-50 text-red-600 border border-red-100 rounded-xl hover:bg-red-100 hover:text-red-700 transition-all"
                              title={isEn ? 'Delete' : 'Xóa'}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </HasPermission>
                        </div>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <AuditLogModal
        isOpen={logModal.isOpen}
        onClose={() => setLogModal({ ...logModal, isOpen: false })}
        entityType="news"
        entityId={logModal.newsId || ''}
        title={logModal.newsTitle}
      />
    </AdminLayout>
  );
}
