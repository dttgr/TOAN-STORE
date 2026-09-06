'use client';

import { useEffect, useState } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import { formatDate } from '@/lib/utils/date-utils';
import { HasPermission } from '@/contexts/AdminAuthContext';
import AuditLogModal from '@/components/admin/AuditLogModal';
import { History, Trash2, RefreshCw, Mail, Send } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { toast } from 'react-hot-toast';

interface Contact {
  id: number;
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
  status: string;
  createdAt?: string;
  created_at?: string;
}

export default function AdminContactPage() {
  const { language } = useLanguage();
  const isEn = language === 'en';

  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [replyTexts, setReplyTexts] = useState<Record<number, string>>({});
  const [sendingEmailId, setSendingEmailId] = useState<number | null>(null);

  const [logModal, setLogModal] = useState<{
    isOpen: boolean;
    contactId: number | null;
    title: string;
  }>({
    isOpen: false,
    contactId: null,
    title: '',
  });

  useEffect(() => {
    fetchContacts();
  }, [page, search, status]); // eslint-disable-line react-hooks/exhaustive-deps

  const fetchContacts = async () => {
    try {
      setRefreshing(true);
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '20',
      });
      if (search) params.append('search', search);
      if (status !== 'all') params.append('status', status);

      const response = await fetch(`/api/admin/contact?${params}`, { cache: 'no-store' });
      const data = await response.json();

      if (data.success) {
        setContacts(data.data);
        setTotalPages(data.pagination?.totalPages || 1);
      }
    } catch (error) {
      console.error('Error fetching contacts:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleStatusChange = async (id: number, newStatus: string) => {
    try {
      const response = await fetch(`/api/admin/contact/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });

      if (response.ok) {
        toast.success(isEn ? 'Status updated' : 'Đã cập nhật trạng thái');
        fetchContacts();
      }
    } catch (error) {
      console.error('Error updating contact status:', error);
    }
  };

  const handleSendEmailReply = async (contactId: number, email: string) => {
    const text = replyTexts[contactId]?.trim();
    if (!text) {
      toast.error('Vui lòng nhập nội dung câu trả lời trước khi gửi Email');
      return;
    }
    setSendingEmailId(contactId);
    try {
      const response = await fetch(`/api/admin/contact/${contactId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'replied', replyMessage: text }),
      });
      const data = await response.json();
      if (response.ok && data.success) {
        toast.success(`Đã bắn Email phản hồi tới ${email} thành công!`);
        setReplyTexts({ ...replyTexts, [contactId]: '' });
        fetchContacts();
      } else {
        toast.error(data.message || 'Lỗi khi gửi Email phản hồi');
      }
    } catch {
      toast.error('Lỗi kết nối server');
    } finally {
      setSendingEmailId(null);
    }
  };

  const handleDelete = async (id: number) => {
    if (
      !confirm(
        isEn
          ? 'Are you sure you want to delete this contact message?'
          : 'Bạn có chắc chắn muốn xóa tin nhắn này?'
      )
    ) {
      return;
    }

    try {
      const response = await fetch(`/api/admin/contact/${id}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        toast.success(isEn ? 'Deleted successfully' : 'Xóa thành công');
        fetchContacts();
      }
    } catch (error) {
      console.error('Error deleting contact:', error);
    }
  };

  const openLogs = (contact: Contact) => {
    setLogModal({
      isOpen: true,
      contactId: contact.id,
      title: contact.subject,
    });
  };

  const getStatusLabel = (value: string) => {
    switch (value) {
      case 'new':
        return 'Mới';
      case 'read':
        return 'Đã đọc';
      case 'in_progress':
        return 'Đang xử lý';
      case 'replied':
        return 'Phản hồi';
      case 'resolved':
        return 'Đã xử lý';
      case 'closed':
        return 'Đã đóng';
      default:
        return value;
    }
  };

  const getStatusClass = (value: string) =>
    value === 'new'
      ? 'bg-amber-50 text-amber-700 border-amber-100'
      : value === 'read'
        ? 'bg-zinc-50 text-zinc-500 border-zinc-200/50'
        : value === 'in_progress'
          ? 'bg-sky-50 text-sky-700 border-sky-100'
          : value === 'resolved' || value === 'replied'
            ? 'bg-emerald-50 text-emerald-700 border-emerald-100'
            : 'bg-zinc-100 text-zinc-600 border-zinc-200';

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-zinc-900">
            {isEn ? 'Contact Messages' : 'Quản lý Tin nhắn Liên hệ'}
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            {isEn
              ? 'View and respond to customer contact inquiries'
              : 'Xem và phản hồi tin nhắn từ khách hàng'}
          </p>
        </div>

        <div className="bg-white rounded-3xl shadow-sm border border-zinc-100 p-6 space-y-4">
          <input
            type="text"
            placeholder={isEn ? 'Search name, email...' : 'Tìm kiếm tên, email...'}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="w-full px-4 py-2 border border-zinc-200 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent"
          />
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className="w-full px-4 py-2 border border-zinc-200 rounded-lg"
          >
            <option value="all">{isEn ? 'All statuses' : 'Tất cả trạng thái'}</option>
            <option value="new">{isEn ? 'New' : 'Mới'}</option>
            <option value="read">{isEn ? 'Read' : 'Đã đọc'}</option>
            <option value="in_progress">{isEn ? 'In Progress' : 'Đang xử lý'}</option>
            <option value="replied">{isEn ? 'Replied' : 'Đã trả lời'}</option>
            <option value="resolved">{isEn ? 'Resolved' : 'Đã xử lý'}</option>
            <option value="closed">{isEn ? 'Closed' : 'Đã đóng'}</option>
          </select>
        </div>

        <div className="bg-white rounded-3xl shadow-sm border border-zinc-100 overflow-hidden">
          {loading ? (
            <div className="flex justify-center p-8">Đang tải...</div>
          ) : (
            <div className="divide-y">
              {contacts.map((contact) => (
                <div
                  key={contact.id}
                  className="p-6 hover:bg-gray-50 cursor-pointer"
                  onClick={() => setSelectedId(selectedId === contact.id ? null : contact.id)}
                >
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold text-zinc-900">{contact.subject}</h3>
                      <p className="text-sm text-gray-600 mt-1">
                        {contact.name} ({contact.email})
                      </p>
                      <p className="text-xs text-zinc-500 mt-1">
                        {formatDate(contact.createdAt || contact.created_at || '')}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <HasPermission do="view:audit_logs">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            openLogs(contact);
                          }}
                          className="p-2 bg-indigo-50 text-indigo-600 border border-indigo-100 rounded-lg hover:bg-indigo-100 hover:text-indigo-700 transition-colors"
                          title="Lịch sử xử lý"
                        >
                          <History className="w-4 h-4" />
                        </button>
                      </HasPermission>

                      <HasPermission do="delete:contact">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDelete(contact.id);
                          }}
                          className="p-2 bg-red-50 text-red-600 border border-red-100 rounded-lg hover:bg-red-100 hover:text-red-700 transition-colors"
                          title="Xóa tin nhắn"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </HasPermission>

                      <HasPermission
                        do="write:contact"
                        fallback={
                          <span
                            className={`px-3 py-1.5 border rounded-lg text-xs font-bold uppercase tracking-wider ${getStatusClass(contact.status)}`}
                          >
                            {getStatusLabel(contact.status)}
                          </span>
                        }
                      >
                        <select
                          value={contact.status}
                          onChange={(e) => handleStatusChange(contact.id, e.target.value)}
                          onClick={(e) => e.stopPropagation()}
                          className={`px-3 py-1.5 border rounded-lg text-xs font-bold uppercase tracking-wider transition-all ${getStatusClass(contact.status)}`}
                        >
                          <option value="new">Mới</option>
                          <option value="read">Đã đọc</option>
                          <option value="in_progress">Đang xử lý</option>
                          <option value="replied">Phản hồi</option>
                          <option value="resolved">Đã xử lý</option>
                          <option value="closed">Đã đóng</option>
                        </select>
                      </HasPermission>
                    </div>
                  </div>

                  {selectedId === contact.id && (
                    <div
                      className="mt-4 pt-4 border-t border-zinc-100 space-y-4"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div>
                        <div className="text-xs font-bold text-zinc-400 uppercase tracking-wider mb-1">
                          Nội dung tin nhắn khách hàng gửi:
                        </div>
                        <p className="text-sm text-zinc-800 whitespace-pre-wrap bg-zinc-50 p-4 rounded-2xl border border-zinc-100">
                          {contact.message}
                        </p>
                        {contact.phone && (
                          <p className="text-xs font-medium text-zinc-500 mt-2">
                            📞 Số điện thoại:{' '}
                            <span className="text-zinc-900 font-bold">{contact.phone}</span>
                          </p>
                        )}
                      </div>

                      {/* Email Reply Section */}
                      <HasPermission do="write:contact">
                        <div className="bg-sky-50/60 p-4 rounded-2xl border border-sky-100 space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-sky-900 uppercase tracking-wider flex items-center gap-1.5">
                              <Mail className="w-4 h-4 text-sky-600" />
                              Trả lời qua Email cho khách hàng ({contact.email})
                            </span>
                          </div>
                          <textarea
                            rows={3}
                            value={replyTexts[contact.id] || ''}
                            onChange={(e) =>
                              setReplyTexts({ ...replyTexts, [contact.id]: e.target.value })
                            }
                            placeholder="Nhập nội dung câu trả lời gửi đến Email của khách hàng..."
                            className="w-full p-3 bg-white border border-sky-200 rounded-xl text-sm focus:ring-2 focus:ring-sky-500 outline-none transition-all"
                          />
                          <div className="flex justify-end">
                            <button
                              onClick={() => handleSendEmailReply(contact.id, contact.email)}
                              disabled={sendingEmailId === contact.id}
                              className="flex items-center gap-2 px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold rounded-xl shadow-xs transition-all disabled:opacity-50"
                            >
                              <Send className="w-3.5 h-3.5" />
                              <span>
                                {sendingEmailId === contact.id
                                  ? 'Đang gửi Email...'
                                  : 'Bắn Email phản hồi ngay'}
                              </span>
                            </button>
                          </div>
                        </div>
                      </HasPermission>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {totalPages > 1 && (
          <div className="flex justify-center gap-2">
            <button
              onClick={() => setPage(Math.max(1, page - 1))}
              disabled={page === 1}
              className="px-4 py-2 bg-zinc-50 text-zinc-700 border border-zinc-200 rounded-xl hover:bg-zinc-100 transition-all font-bold disabled:opacity-50 disabled:hover:bg-zinc-50 text-sm"
            >
              Trước
            </button>
            <span className="px-4 py-2 text-sm text-zinc-600">
              Trang {page} / {totalPages}
            </span>
            <button
              onClick={() => setPage(Math.min(totalPages, page + 1))}
              disabled={page === totalPages}
              className="px-4 py-2 bg-zinc-50 text-zinc-700 border border-zinc-200 rounded-xl hover:bg-zinc-100 transition-all font-bold disabled:opacity-50 disabled:hover:bg-zinc-50 text-sm"
            >
              Sau
            </button>
          </div>
        )}

        <AuditLogModal
          isOpen={logModal.isOpen}
          onClose={() => setLogModal({ ...logModal, isOpen: false })}
          entityType="contact_messages"
          entityId={logModal.contactId || ''}
          title={`Yêu cầu liên hệ: ${logModal.title}`}
        />
      </div>
    </AdminLayout>
  );
}
