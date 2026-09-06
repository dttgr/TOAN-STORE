'use client';

import { useEffect, useState } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import { toast } from 'react-hot-toast';
import { useLanguage } from '@/contexts/LanguageContext';
import {
  Package,
  Download,
  History,
  Edit,
  Trash2,
  Plus,
  ToggleLeft,
  ToggleRight,
  Globe,
  RefreshCw,
  FolderTree,
} from 'lucide-react';
import AuditLogModal from '@/components/admin/AuditLogModal';

interface FAQ {
  id: number;
  question: string;
  answer: string;
  categoryId: number;
  position: number;
  isActive: number;
  created_at: string;
  updated_at: string;
}

export default function AdminFAQsPage() {
  const { language } = useLanguage();
  const isEn = language === 'en';

  const [faqs, setFaqs] = useState<FAQ[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState({
    question: '',
    answer: '',
    categoryId: 1,
    position: 0,
    isActive: true,
  });

  // Audit Log State
  const [logModal, setLogModal] = useState<{
    isOpen: boolean;
    faqId: number | null;
    faqQuestion: string;
  }>({
    isOpen: false,
    faqId: null,
    faqQuestion: '',
  });

  const openLogs = (id: number, question: string) => {
    setLogModal({ isOpen: true, faqId: id, faqQuestion: question });
  };

  useEffect(() => {
    fetchFAQs();
    fetchCategories();
  }, [page]);

  const fetchCategories = async () => {
    try {
      const resp = await fetch('/api/admin/faqs/categories');
      const data = await resp.json();
      if (data.success) {
        setCategories(data.data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchFAQs = async () => {
    try {
      setLoading(true);
      setRefreshing(true);
      const response = await fetch(`/api/admin/faqs?page=${page}&limit=20&t=${Date.now()}`, {
        cache: 'no-store',
      });
      const data = await response.json();

      if (data.success) {
        setFaqs(data.data);
        setTotalPages(data.pagination?.totalPages || 1);
      }
    } catch (error) {
      console.error('Error fetching FAQs:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.question.trim() || !formData.answer.trim()) {
      toast.error(isEn ? 'Please fill in all fields' : 'Vui lòng điền đầy đủ thông tin');
      return;
    }

    try {
      const method = editingId ? 'PUT' : 'POST';
      const response = await fetch('/api/admin/faqs', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          ...(editingId && { id: editingId }),
        }),
      });

      const data = await response.json();

      if (data.success) {
        toast.success(
          editingId
            ? isEn
              ? 'Updated successfully'
              : 'Cập nhật thành công'
            : isEn
              ? 'Created successfully'
              : 'Tạo thành công'
        );
        setFormData({ question: '', answer: '', categoryId: 1, position: 0, isActive: true });
        setEditingId(null);
        setShowForm(false);
        fetchFAQs();
      }
    } catch (error) {
      console.error('Error saving FAQ:', error);
      toast.error(isEn ? 'Error saving FAQ' : 'Lỗi khi lưu');
    }
  };

  const handleEdit = (faq: FAQ) => {
    setFormData({
      question: faq.question,
      answer: faq.answer,
      categoryId: faq.categoryId || 1,
      position: faq.position,
      isActive: faq.isActive === 1,
    });
    setEditingId(faq.id);
    setShowForm(true);
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Bạn có chắc chắn muốn xóa?')) return;

    try {
      const response = await fetch(`/api/admin/faqs?id=${id}`, {
        method: 'DELETE',
      });

      const data = await response.json();

      if (data.success) {
        toast.success(isEn ? 'Deleted successfully' : 'Xóa thành công');
        fetchFAQs();
      }
    } catch (error) {
      console.error('Error deleting FAQ:', error);
      toast.error(isEn ? 'Error deleting FAQ' : 'Lỗi khi xóa');
    }
  };

  const handleToggleStatus = async (id: number, currentStatus: number) => {
    try {
      const response = await fetch('/api/admin/faqs', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, isActive: currentStatus === 1 ? false : true }),
      });
      if (response.ok) {
        toast.success('Đã cập nhật trạng thái');
        fetchFAQs();
      }
    } catch (error) {
      console.error('Error toggling status:', error);
      toast.error('Lỗi khi cập nhật trạng thái');
    }
  };

  const handleCancel = () => {
    setShowForm(false);
    setEditingId(null);
    setFormData({ question: '', answer: '', categoryId: 1, position: 0, isActive: true });
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-black text-zinc-900 tracking-tight">
              {isEn ? 'FAQs Management' : 'Quản lý FAQs'}
            </h1>
            <p className="mt-1 text-sm font-medium text-zinc-500">
              {isEn ? 'Manage frequently asked questions' : 'Quản lý các câu hỏi thường gặp'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={fetchFAQs}
              disabled={refreshing}
              className="px-4 py-2.5 bg-white text-zinc-700 border border-zinc-200 rounded-xl hover:bg-zinc-50 transition-all font-semibold text-sm flex items-center gap-2 shadow-sm disabled:opacity-50"
              title={isEn ? 'Refresh Data' : 'Làm mới dữ liệu'}
            >
              <RefreshCw className={`w-4 h-4 text-zinc-500 ${refreshing ? 'animate-spin' : ''}`} />
              {isEn ? 'Refresh' : 'Làm mới'}
            </button>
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
                  const res = await fetch('/api/admin/faqs/import', {
                    method: 'POST',
                    body: formData,
                  });
                  const data = await res.json();
                  if (res.ok && data.success) {
                    toast.success(data.message || 'Nhập dữ liệu thành công', { id: toastId });
                    fetchFAQs();
                  } else {
                    toast.error(data.error || 'Lỗi nhập dữ liệu', { id: toastId });
                  }
                } catch (err) {
                  console.error('Error importing FAQs:', err);
                  toast.error('Lỗi hệ thống', { id: toastId });
                } finally {
                  e.target.value = ''; // Reset
                }
              }}
            />
            <button
              onClick={() => document.getElementById('import-csv')?.click()}
              className="px-5 py-2.5 bg-white border border-zinc-200 text-zinc-700 rounded-xl hover:bg-gray-50 transition-all font-bold text-sm shadow-sm flex items-center gap-2"
            >
              <Package className="w-4 h-4" /> Import CSV
            </button>
            <button
              onClick={() => {
                window.location.href = '/api/admin/faqs/export';
              }}
              className="px-5 py-2.5 bg-white border border-zinc-200 text-zinc-700 rounded-xl hover:bg-gray-50 transition-all font-bold text-sm shadow-sm flex items-center gap-2"
            >
              <Download className="w-4 h-4" /> Export
            </button>
            <a
              href="/admin/faqs/categories"
              className="px-5 py-2.5 bg-white border border-zinc-200 text-zinc-700 rounded-xl hover:bg-gray-50 transition-all font-bold text-sm shadow-sm flex items-center gap-2"
            >
              <FolderTree className="w-4 h-4 text-zinc-500" />
              Quản lý danh mục
            </a>
            <button
              onClick={() => setShowForm(true)}
              className="px-6 py-2.5 bg-black text-white rounded-xl hover:bg-zinc-800 transition-all font-bold text-sm shadow-md shadow-zinc-200 flex items-center gap-2"
            >
              + Thêm FAQ
            </button>
          </div>
        </div>

        {showForm && (
          <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-8">
            <h2 className="text-xl font-black text-zinc-900 mb-6">
              {editingId ? 'Chỉnh sửa FAQ' : 'Thêm FAQ mới'}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2 px-1">
                  Câu hỏi *
                </label>
                <input
                  type="text"
                  value={formData.question}
                  onChange={(e) => setFormData({ ...formData, question: e.target.value })}
                  className="w-full px-5 py-3 border border-zinc-200 rounded-2xl bg-zinc-50 focus:bg-white focus:ring-2 focus:ring-black outline-none transition-all font-medium"
                  placeholder="Nhập câu hỏi"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2 px-1">
                  Câu trả lời *
                </label>
                <textarea
                  value={formData.answer}
                  onChange={(e) => setFormData({ ...formData, answer: e.target.value })}
                  rows={5}
                  className="w-full px-5 py-3 border border-zinc-200 rounded-2xl bg-zinc-50 focus:bg-white focus:ring-2 focus:ring-black outline-none transition-all font-medium"
                  placeholder="Nhập câu trả lời"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2 px-1">
                    Danh mục
                  </label>
                  <select
                    value={formData.categoryId}
                    onChange={(e) =>
                      setFormData({ ...formData, categoryId: parseInt(e.target.value) })
                    }
                    className="w-full px-5 py-3 border border-zinc-200 rounded-2xl bg-zinc-50 focus:bg-white focus:ring-2 focus:ring-black outline-none transition-all font-medium"
                  >
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2 px-1">
                    Vị trí
                  </label>
                  <input
                    type="number"
                    value={formData.position}
                    onChange={(e) =>
                      setFormData({ ...formData, position: parseInt(e.target.value) })
                    }
                    className="w-full px-5 py-3 border border-zinc-200 rounded-2xl bg-zinc-50 focus:bg-white focus:ring-2 focus:ring-black outline-none transition-all font-medium"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2 px-1">
                    Trạng thái
                  </label>
                  <select
                    value={formData.isActive ? '1' : '0'}
                    onChange={(e) => setFormData({ ...formData, isActive: e.target.value === '1' })}
                    className="w-full px-5 py-3 border border-zinc-200 rounded-2xl bg-zinc-50 focus:bg-white focus:ring-2 focus:ring-black outline-none transition-all font-medium"
                  >
                    <option value="1">Hoạt động</option>
                    <option value="0">Vô hiệu</option>
                  </select>
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="submit"
                  className="px-6 py-3 bg-black text-white rounded-2xl hover:bg-zinc-800 font-bold shadow-md shadow-zinc-200 transition-all"
                >
                  {editingId ? 'Cập nhật' : 'Tạo FAQ'}
                </button>
                <button
                  type="button"
                  onClick={handleCancel}
                  className="px-6 py-3 bg-white border border-zinc-200 text-zinc-700 rounded-2xl hover:bg-gray-50 font-bold transition-all"
                >
                  Hủy
                </button>
              </div>
            </form>
          </div>
        )}

        <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
          {loading ? (
            <div className="flex justify-center p-12 text-gray-400 font-medium">Đang tải...</div>
          ) : faqs.length === 0 ? (
            <div className="text-center p-12 text-gray-400 italic font-medium">
              Chưa có FAQs nào
            </div>
          ) : (
            <>
              <div className="divide-y divide-gray-100">
                {faqs.map((faq) => (
                  <div key={faq.id} className="p-6 hover:bg-zinc-50/50 transition-colors">
                    <div className="flex justify-between items-start">
                      <div className="flex-1 pr-6">
                        <h3 className="font-bold text-zinc-900 text-lg">{faq.question}</h3>
                        <p className="mt-2 text-zinc-500 font-medium leading-relaxed">
                          {faq.answer}
                        </p>
                        <div className="mt-4 flex gap-3 items-center">
                          <span className="inline-block px-3 py-1 bg-zinc-100 text-zinc-700 text-[10px] font-bold uppercase tracking-widest rounded-full">
                            Vị trí: {faq.position}
                          </span>
                          <span
                            className={`inline-block px-3 py-1 text-[10px] font-bold uppercase tracking-widest rounded-full ${faq.isActive === 1 ? 'bg-zinc-50 text-zinc-600' : 'bg-zinc-50 text-zinc-600'}`}
                          >
                            {faq.isActive === 1 ? 'Hoạt động' : 'Vô hiệu'}
                          </span>
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-2">
                        {/* Row 1: Status, Log, Add */}
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => handleToggleStatus(faq.id, faq.isActive)}
                            className={`p-2 border rounded-xl transition-all ${
                              faq.isActive === 1
                                ? 'bg-emerald-50 text-emerald-600 border-emerald-100 hover:bg-emerald-100 hover:text-emerald-700'
                                : 'bg-amber-50 text-amber-600 border-amber-100 hover:bg-amber-100 hover:text-amber-700'
                            }`}
                            title={faq.isActive === 1 ? 'Ẩn FAQ' : 'Hiện FAQ'}
                          >
                            {faq.isActive === 1 ? (
                              <ToggleRight className="w-4 h-4" />
                            ) : (
                              <ToggleLeft className="w-4 h-4" />
                            )}
                          </button>

                          <button
                            onClick={() => openLogs(faq.id, faq.question)}
                            className="p-2 bg-indigo-50 text-indigo-600 border border-indigo-100 rounded-xl hover:bg-indigo-100 hover:text-indigo-700 transition-all"
                            title="Lịch sử"
                          >
                            <History className="w-4 h-4" />
                          </button>

                          <button
                            onClick={() => setShowForm(true)}
                            className="p-2 bg-emerald-50 text-emerald-600 border border-emerald-100 rounded-xl hover:bg-emerald-100 hover:text-emerald-700 transition-all"
                            title="Thêm mới"
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                        </div>

                        {/* Row 2: View, Edit, Delete */}
                        <div className="flex items-center justify-end gap-2">
                          <a
                            href="/support/faqs"
                            target="_blank"
                            className="p-2 bg-sky-50 text-sky-600 border border-sky-100 rounded-xl hover:bg-sky-100 hover:text-sky-700 transition-all"
                            title="Xem trên Web"
                          >
                            <Globe className="w-4 h-4" />
                          </a>

                          <button
                            onClick={() => handleEdit(faq)}
                            className="p-2 bg-blue-50 text-blue-600 border border-blue-100 rounded-xl hover:bg-blue-100 hover:text-blue-700 transition-all"
                            title="Chỉnh sửa"
                          >
                            <Edit className="w-4 h-4" />
                          </button>

                          <button
                            onClick={() => handleDelete(faq.id)}
                            className="p-2 bg-red-50 text-red-600 border border-red-100 rounded-xl hover:bg-red-100 hover:text-red-700 transition-all"
                            title="Xóa"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {totalPages > 1 && (
                <div className="px-6 py-4 bg-zinc-50/50 border-t border-gray-100 flex items-center justify-between">
                  <button
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page === 1}
                    className="px-5 py-2.5 bg-zinc-50 border border-zinc-200 text-zinc-700 rounded-xl hover:bg-zinc-100 font-bold text-sm transition-all disabled:opacity-50 disabled:hover:bg-zinc-50"
                  >
                    Trước
                  </button>
                  <span className="text-sm font-bold text-zinc-500 tracking-widest uppercase">
                    Trang {page} / {totalPages}
                  </span>
                  <button
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={page === totalPages}
                    className="px-5 py-2.5 bg-zinc-50 border border-zinc-200 text-zinc-700 rounded-xl hover:bg-zinc-100 font-bold text-sm transition-all disabled:opacity-50 disabled:hover:bg-zinc-50"
                  >
                    Tiếp
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      <AuditLogModal
        isOpen={logModal.isOpen}
        onClose={() => setLogModal({ ...logModal, isOpen: false })}
        entityType="faqs"
        entityId={logModal.faqId || ''}
        title={logModal.faqQuestion}
      />
    </AdminLayout>
  );
}
