'use client';

import React, { useEffect, useState, useCallback } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import { useLanguage } from '@/contexts/LanguageContext';
import { HasPermission } from '@/contexts/AdminAuthContext';
import { formatDateTime } from '@/lib/utils/date-utils';
import TableSkeleton from '@/components/admin/TableSkeleton';
import toast from 'react-hot-toast';
import {
  Bot,
  BookOpen,
  MessageSquare,
  Plus,
  Pencil,
  Trash2,
  X,
  Search,
  ChevronDown,
  RefreshCw,
  Eye,
  PhoneCall,
  MessageCircle,
  ToggleLeft,
  ToggleRight,
  FileText,
  Headphones,
  Star,
  Clock,
  CheckCircle,
  UserCheck,
  User,
} from 'lucide-react';

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

type ContentType = 'policy' | 'faq' | 'product_guide' | 'size_guide' | 'promotion' | 'custom';
type SessionStatus = 'active' | 'closed' | 'taken_over';

interface KnowledgeDoc {
  id: number;
  title: string;
  titleEn?: string;
  contentType: ContentType;
  isActive: number;
  createdAt: string;
  updatedAt: string;
  contentPreview: string;
}

interface ChatSession {
  id: number;
  sessionId: string;
  status: SessionStatus;
  satisfactionScore?: number;
  totalMessages: number;
  lastMessageAt?: string;
  createdAt: string;
  takenOverAt?: string;
  userName?: string;
  userEmail?: string;
  guestName?: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// Configs
// ─────────────────────────────────────────────────────────────────────────────

const CONTENT_TYPE_CONFIG: Record<ContentType, { label: string; labelEn: string; color: string }> =
  {
    policy: {
      label: 'Chính sách',
      labelEn: 'Policy',
      color: 'bg-blue-50 text-blue-700 border-blue-200',
    },
    faq: {
      label: 'Câu hỏi thường gặp',
      labelEn: 'FAQ',
      color: 'bg-violet-50 text-violet-700 border-violet-200',
    },
    product_guide: {
      label: 'Hướng dẫn sản phẩm',
      labelEn: 'Product Guide',
      color: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    },
    size_guide: {
      label: 'Bảng quy đổi size',
      labelEn: 'Size Guide',
      color: 'bg-teal-50 text-teal-700 border-teal-200',
    },
    promotion: {
      label: 'Khuyến mãi',
      labelEn: 'Promotion',
      color: 'bg-amber-50 text-amber-700 border-amber-200',
    },
    custom: {
      label: 'Tùy chỉnh',
      labelEn: 'Custom',
      color: 'bg-zinc-50 text-zinc-700 border-zinc-200',
    },
  };

const SESSION_STATUS_CONFIG: Record<
  SessionStatus,
  { label: string; labelEn: string; color: string; icon: React.ElementType }
> = {
  active: {
    label: 'Đang hoạt động',
    labelEn: 'Active',
    color: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    icon: MessageCircle,
  },
  closed: {
    label: 'Đã đóng',
    labelEn: 'Closed',
    color: 'bg-zinc-100 text-zinc-500 border-zinc-200',
    icon: CheckCircle,
  },
  taken_over: {
    label: 'Nhân viên tiếp quản',
    labelEn: 'Taken Over',
    color: 'bg-blue-50 text-blue-700 border-blue-200',
    icon: UserCheck,
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// Knowledge Doc Form Modal
// ─────────────────────────────────────────────────────────────────────────────

function DocFormModal({
  isEn,
  initial,
  onClose,
  onSaved,
}: {
  isEn: boolean;
  initial?: KnowledgeDoc | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [title, setTitle] = useState(initial?.title || '');
  const [titleEn, setTitleEn] = useState(initial?.titleEn || '');
  const [content, setContent] = useState('');
  const [contentType, setContentType] = useState<ContentType>(initial?.contentType || 'custom');
  const [saving, setSaving] = useState(false);

  // If editing, fetch full content
  useEffect(() => {
    if (initial) {
      // Content preview is truncated; for edit we'd need to fetch full content
      // For now use preview as placeholder
      setContent(initial.contentPreview || '');
    }
  }, [initial]);

  const handleSubmit = async () => {
    if (!title || !content) {
      toast.error(isEn ? 'Title and content are required' : 'Tiêu đề và nội dung là bắt buộc');
      return;
    }
    setSaving(true);
    try {
      if (initial) {
        await fetch('/api/admin/ai/knowledge-base', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: initial.id, title, titleEn, content, contentType }),
        });
      } else {
        await fetch('/api/admin/ai/knowledge-base', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title, titleEn, content, contentType }),
        });
      }
      toast.success(
        initial ? (isEn ? 'Updated' : 'Đã cập nhật') : isEn ? 'Document added' : 'Đã thêm tài liệu'
      );
      onSaved();
      onClose();
    } catch {
      toast.error(isEn ? 'Save failed' : 'Lỗi lưu tài liệu');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b border-zinc-100">
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-zinc-600" />
            <h2 className="text-lg font-bold text-zinc-900">
              {initial
                ? isEn
                  ? 'Edit Document'
                  : 'Sửa tài liệu AI'
                : isEn
                  ? 'Add AI Knowledge Document'
                  : 'Thêm tài liệu cho AI'}
            </h2>
          </div>
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-zinc-100 transition-colors">
            <X className="w-5 h-5 text-zinc-500" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-600 mb-1.5">
                {isEn ? 'Title (VI)' : 'Tiêu đề (VI)'} *
              </label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full border border-zinc-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
                placeholder={isEn ? 'e.g. Return Policy' : 'Ví dụ: Chính sách đổi trả'}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-600 mb-1.5">
                {isEn ? 'Title (EN)' : 'Tiêu đề (EN)'}
              </label>
              <input
                value={titleEn}
                onChange={(e) => setTitleEn(e.target.value)}
                className="w-full border border-zinc-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
                placeholder="e.g. Return Policy"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-600 mb-1.5">
              {isEn ? 'Content Type' : 'Loại tài liệu'}
            </label>
            <div className="relative">
              <select
                value={contentType}
                onChange={(e) => setContentType(e.target.value as ContentType)}
                className="w-full appearance-none border border-zinc-200 rounded-xl px-3 py-2.5 pr-8 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
              >
                {Object.entries(CONTENT_TYPE_CONFIG).map(([k, v]) => (
                  <option key={k} value={k}>
                    {isEn ? v.labelEn : v.label}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-zinc-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-600 mb-1.5">
              {isEn ? 'Content' : 'Nội dung'} *
            </label>
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={10}
              className="w-full border border-zinc-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900 resize-none font-mono"
              placeholder={
                isEn
                  ? 'Paste full policy text, FAQ content, size guide etc. AI will use this to answer customer questions.'
                  : 'Dán nội dung chính sách, FAQ, bảng quy đổi size vào đây. AI sẽ dùng để trả lời khách hàng.'
              }
            />
            <p className="text-xs text-zinc-400 mt-1.5">
              {isEn ? `${content.length} characters` : `${content.length} ký tự`}
            </p>
          </div>

          <div className="flex gap-3 pt-2 border-t border-zinc-100">
            <button
              onClick={onClose}
              className="flex-1 py-2.5 border border-zinc-200 text-zinc-700 text-sm font-semibold rounded-xl hover:bg-zinc-50 transition-colors"
            >
              {isEn ? 'Cancel' : 'Hủy'}
            </button>
            <button
              onClick={handleSubmit}
              disabled={saving}
              className="flex-1 py-2.5 bg-zinc-900 text-white text-sm font-semibold rounded-xl hover:bg-zinc-700 transition-colors disabled:opacity-60"
            >
              {saving
                ? isEn
                  ? 'Saving...'
                  : 'Đang lưu...'
                : isEn
                  ? 'Save Document'
                  : 'Lưu tài liệu'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Chat History Detail Modal
// ─────────────────────────────────────────────────────────────────────────────

interface ChatMessageItem {
  id: number;
  role: 'user' | 'assistant' | 'admin';
  content: string;
  isRead: number;
  createdAt: string;
}

function ChatHistoryModal({
  sessionId,
  isEn,
  onClose,
  onAction,
}: {
  sessionId: string;
  isEn: boolean;
  onClose: () => void;
  onAction?: (sessionId: string, action: 'takeover' | 'close') => void;
}) {
  const [session, setSession] = useState<ChatSession | null>(null);
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchChatDetail = async () => {
      try {
        setLoading(true);
        const res = await fetch(`/api/admin/ai/chat-sessions?session_id=${sessionId}`, {
          cache: 'no-store',
        });
        const data = await res.json();
        if (data.success) {
          setSession(data.data.session);
          setMessages(data.data.messages || []);
        } else {
          toast.error(
            data.message || (isEn ? 'Failed to load conversation' : 'Lỗi tải cuộc hội thoại')
          );
        }
      } catch {
        toast.error(isEn ? 'Error loading chat history' : 'Lỗi khi tải lịch sử chat');
      } finally {
        setLoading(false);
      }
    };

    fetchChatDetail();
  }, [sessionId, isEn]);

  const displayName =
    session?.userName || session?.guestName || (isEn ? 'Guest' : 'Khách vãng lai');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden border border-zinc-100">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-zinc-100 bg-zinc-50/80">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-black text-white rounded-2xl">
              <MessageSquare className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-zinc-900 text-base">{displayName}</h3>
                {session?.status && (
                  <span
                    className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${SESSION_STATUS_CONFIG[session.status]?.color}`}
                  >
                    {isEn
                      ? SESSION_STATUS_CONFIG[session.status]?.labelEn
                      : SESSION_STATUS_CONFIG[session.status]?.label}
                  </span>
                )}
              </div>
              <p className="text-xs text-zinc-500 font-mono mt-0.5">
                Session: {sessionId} {session?.userEmail ? `• ${session.userEmail}` : ''}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl hover:bg-zinc-200/60 transition-colors"
          >
            <X className="w-5 h-5 text-zinc-500" />
          </button>
        </div>

        {/* Messages Stream */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-zinc-50/40">
          {loading ? (
            <div className="py-16 text-center">
              <RefreshCw className="w-8 h-8 animate-spin text-zinc-400 mx-auto mb-2" />
              <p className="text-xs text-zinc-500">
                {isEn ? 'Loading chat history...' : 'Đang tải lịch sử tin nhắn...'}
              </p>
            </div>
          ) : messages.length === 0 ? (
            <div className="py-16 text-center text-zinc-400">
              <MessageCircle className="w-10 h-10 mx-auto mb-2 text-zinc-300" />
              <p className="text-sm font-medium">
                {isEn ? 'No messages recorded yet.' : 'Chưa có tin nhắn nào trong phiên này.'}
              </p>
            </div>
          ) : (
            messages.map((msg) => {
              const isUser = msg.role === 'user';
              const isAdmin = msg.role === 'admin';

              return (
                <div
                  key={msg.id}
                  className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  {!isUser && (
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                        isAdmin ? 'bg-blue-600 text-white' : 'bg-zinc-900 text-white'
                      }`}
                    >
                      {isAdmin ? <UserCheck className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                    </div>
                  )}
                  <div
                    className={`max-w-[78%] rounded-2xl p-4 text-sm ${
                      isUser
                        ? 'bg-zinc-950 text-white rounded-br-xs'
                        : isAdmin
                          ? 'bg-blue-50 border border-blue-200 text-zinc-900 rounded-bl-xs'
                          : 'bg-white border border-zinc-200 text-zinc-800 rounded-bl-xs shadow-xs'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-4 mb-1">
                      <span
                        className={`text-[11px] font-bold ${
                          isUser ? 'text-zinc-400' : isAdmin ? 'text-blue-700' : 'text-zinc-600'
                        }`}
                      >
                        {isUser
                          ? isEn
                            ? 'Customer'
                            : 'Khách hàng'
                          : isAdmin
                            ? isEn
                              ? 'Support Staff'
                              : 'Nhân viên CSKH'
                            : isEn
                              ? 'AI Assistant'
                              : 'Trợ lý ảo AI'}
                      </span>
                      <span className="text-[10px] text-zinc-400">
                        {formatDateTime(msg.createdAt)}
                      </span>
                    </div>
                    <p className="whitespace-pre-wrap leading-relaxed break-words">{msg.content}</p>
                  </div>
                  {isUser && (
                    <div className="w-8 h-8 rounded-full bg-zinc-200 text-zinc-700 flex items-center justify-center shrink-0">
                      <User className="w-4 h-4" />
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Footer actions */}
        <div className="p-4 border-t border-zinc-100 bg-white flex items-center justify-between gap-3">
          <div className="text-xs text-zinc-500">
            {isEn ? `Total ${messages.length} messages` : `Tổng cộng ${messages.length} tin nhắn`}
          </div>
          <div className="flex items-center gap-2">
            {session?.status === 'active' && onAction && (
              <button
                onClick={() => {
                  onAction(sessionId, 'takeover');
                  onClose();
                }}
                className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl transition-colors"
              >
                <PhoneCall className="w-3.5 h-3.5" />
                {isEn ? 'Takeover Chat' : 'Tiếp quản phiên chat'}
              </button>
            )}
            {session?.status !== 'closed' && onAction && (
              <button
                onClick={() => {
                  onAction(sessionId, 'close');
                  onClose();
                }}
                className="flex items-center gap-1.5 px-4 py-2 bg-zinc-100 hover:bg-zinc-200 text-zinc-700 text-xs font-bold rounded-xl transition-colors"
              >
                <X className="w-3.5 h-3.5" />
                {isEn ? 'Close Session' : 'Đóng phiên'}
              </button>
            )}
            <button
              onClick={onClose}
              className="px-4 py-2 bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-bold rounded-xl transition-colors"
            >
              {isEn ? 'Done' : 'Đóng'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Knowledge Base Tab
// ─────────────────────────────────────────────────────────────────────────────

function KnowledgeBaseTab({ isEn }: { isEn: boolean }) {
  const [docs, setDocs] = useState<KnowledgeDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [showForm, setShowForm] = useState(false);
  const [editingDoc, setEditingDoc] = useState<KnowledgeDoc | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const fetchDocs = useCallback(async () => {
    setRefreshing(true);
    try {
      setLoading(true);
      const params = new URLSearchParams({ page: String(page), limit: '15' });
      if (search) params.set('search', search);
      if (typeFilter) params.set('content_type', typeFilter);

      const res = await fetch(`/api/admin/ai/knowledge-base?${params}`, { cache: 'no-store' });
      const data = await res.json();
      setDocs(data.data?.docs || []);
      setTotal(data.pagination?.total || 0);
      setTotalPages(data.pagination?.totalPages || 1);
    } catch {
      toast.error(isEn ? 'Failed to load documents' : 'Lỗi tải danh sách tài liệu');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [page, search, typeFilter, isEn]);

  useEffect(() => {
    fetchDocs();
  }, [fetchDocs]);

  const handleDelete = async (id: number) => {
    if (!confirm(isEn ? 'Delete this document?' : 'Xóa tài liệu này?')) return;
    await fetch(`/api/admin/ai/knowledge-base?id=${id}`, { method: 'DELETE' });
    toast.success(isEn ? 'Deleted' : 'Đã xóa');
    fetchDocs();
  };

  const handleToggleActive = async (doc: KnowledgeDoc) => {
    await fetch('/api/admin/ai/knowledge-base', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: doc.id, isActive: doc.isActive === 1 ? 0 : 1 }),
    });
    fetchDocs();
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap gap-3">
        <div className="flex items-center gap-2 flex-1 min-w-[200px] bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-2">
          <Search className="w-4 h-4 text-zinc-400 flex-shrink-0" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder={isEn ? 'Search documents...' : 'Tìm tài liệu...'}
            className="bg-transparent text-sm flex-1 outline-none"
          />
        </div>
        <div className="relative">
          <select
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value);
              setPage(1);
            }}
            className="appearance-none bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2 pr-8 text-sm font-medium text-zinc-700 focus:outline-none focus:ring-2 focus:ring-zinc-900"
          >
            <option value="">{isEn ? 'All Types' : 'Tất cả loại'}</option>
            {Object.entries(CONTENT_TYPE_CONFIG).map(([k, v]) => (
              <option key={k} value={k}>
                {isEn ? v.labelEn : v.label}
              </option>
            ))}
          </select>
          <ChevronDown className="w-4 h-4 text-zinc-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>
        <button
          onClick={() => fetchDocs()}
          disabled={refreshing}
          className="flex items-center gap-2 px-4 py-2 bg-zinc-900 hover:bg-zinc-700 text-white rounded-xl transition-all font-semibold text-sm disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
          Làm mới
        </button>
        <HasPermission do="write:ai_knowledge">
          <button
            onClick={() => {
              setEditingDoc(null);
              setShowForm(true);
            }}
            className="flex items-center gap-2 px-4 py-2 bg-zinc-900 text-white text-sm font-semibold rounded-xl hover:bg-zinc-700 transition-colors"
          >
            <Plus className="w-4 h-4" />
            {isEn ? 'Add Document' : 'Thêm tài liệu'}
          </button>
        </HasPermission>
      </div>

      {/* Docs list */}
      {loading ? (
        <TableSkeleton rows={5} columns={4} />
      ) : docs.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-2xl border border-zinc-200">
          <BookOpen className="w-10 h-10 text-zinc-200 mx-auto mb-3" />
          <p className="text-zinc-500 font-medium">
            {isEn ? 'No documents yet' : 'Chưa có tài liệu nào'}
          </p>
          <p className="text-zinc-400 text-sm mt-1">
            {isEn
              ? 'Add policies, FAQs, and guides for AI to learn from.'
              : 'Thêm chính sách, FAQ, hướng dẫn để AI học.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {docs.map((doc) => {
            const cfg = CONTENT_TYPE_CONFIG[doc.contentType];
            return (
              <div
                key={doc.id}
                className="bg-white border border-zinc-200 rounded-2xl p-4 hover:border-zinc-300 transition-colors"
              >
                <div className="flex items-start gap-3">
                  <div className={`flex-shrink-0 p-2 rounded-xl border ${cfg.color}`}>
                    <FileText className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold text-zinc-900 truncate">
                        {isEn && doc.titleEn ? doc.titleEn : doc.title}
                      </h3>
                      <span
                        className={`flex-shrink-0 px-2 py-0.5 rounded-md text-xs font-semibold border ${cfg.color}`}
                      >
                        {isEn ? cfg.labelEn : cfg.label}
                      </span>
                      <span
                        className={`flex-shrink-0 px-2 py-0.5 rounded-md text-xs font-semibold ${doc.isActive === 1 ? 'bg-emerald-50 text-emerald-700' : 'bg-zinc-100 text-zinc-400'}`}
                      >
                        {doc.isActive === 1
                          ? isEn
                            ? 'Active'
                            : 'Hoạt động'
                          : isEn
                            ? 'Inactive'
                            : 'Tắt'}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-500 line-clamp-2">{doc.contentPreview}</p>
                    <p className="text-xs text-zinc-400 mt-1">
                      {isEn ? 'Updated' : 'Cập nhật'}: {formatDateTime(doc.updatedAt)}
                    </p>
                  </div>
                  <div className="flex-shrink-0 flex items-center gap-1.5 ml-2">
                    <button
                      onClick={() => handleToggleActive(doc)}
                      className="p-1.5 rounded-lg hover:bg-zinc-100 transition-colors"
                      title={isEn ? 'Toggle active' : 'Bật/tắt'}
                    >
                      {doc.isActive === 1 ? (
                        <ToggleRight className="w-4 h-4 text-emerald-600" />
                      ) : (
                        <ToggleLeft className="w-4 h-4 text-zinc-400" />
                      )}
                    </button>
                    <HasPermission do="write:ai_knowledge">
                      <button
                        onClick={() => {
                          setEditingDoc(doc);
                          setShowForm(true);
                        }}
                        className="p-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-600 border border-blue-200 transition-colors"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDelete(doc.id)}
                        className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </HasPermission>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showForm && (
        <DocFormModal
          isEn={isEn}
          initial={editingDoc}
          onClose={() => setShowForm(false)}
          onSaved={fetchDocs}
        />
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Conversation Monitor Tab
// ─────────────────────────────────────────────────────────────────────────────

function ConversationMonitorTab({ isEn }: { isEn: boolean }) {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);

  const fetchSessions = useCallback(async () => {
    setRefreshing(true);
    try {
      setLoading(true);
      const params = new URLSearchParams({ page: String(page), limit: '20' });
      if (statusFilter) params.set('status', statusFilter);
      const res = await fetch(`/api/admin/ai/chat-sessions?${params}`, { cache: 'no-store' });
      const data = await res.json();
      setSessions(data.data?.sessions || []);
      setTotal(data.pagination?.total || 0);
      setTotalPages(data.pagination?.totalPages || 1);
    } catch {
      toast.error(isEn ? 'Failed to load sessions' : 'Lỗi tải danh sách phiên chat');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [page, statusFilter, isEn]);

  useEffect(() => {
    fetchSessions();
  }, [fetchSessions]);

  const handleAction = async (sessionId: string, action: 'takeover' | 'close') => {
    setActionLoading(sessionId);
    try {
      const res = await fetch('/api/admin/ai/chat-sessions', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId, action }),
      });
      if (!res.ok) throw new Error();
      toast.success(
        action === 'takeover'
          ? isEn
            ? 'You are now managing this chat'
            : 'Bạn đã tiếp quản phiên chat'
          : isEn
            ? 'Session closed'
            : 'Đã đóng phiên chat'
      );
      fetchSessions();
    } catch {
      toast.error(isEn ? 'Action failed' : 'Lỗi thao tác');
    } finally {
      setActionLoading(null);
    }
  };

  // Session stats
  const activeCount = sessions.filter((s) => s.status === 'active').length;
  const takenOverCount = sessions.filter((s) => s.status === 'taken_over').length;

  return (
    <div className="space-y-4">
      {/* Mini stats */}
      <div className="grid grid-cols-3 gap-4">
        {[
          {
            label: isEn ? 'Total Sessions' : 'Tổng phiên',
            value: total,
            color: 'bg-zinc-50',
            iconColor: 'text-zinc-600',
            icon: MessageSquare,
          },
          {
            label: isEn ? 'Active (AI)' : 'AI đang chat',
            value: activeCount,
            color: 'bg-emerald-50',
            iconColor: 'text-emerald-600',
            icon: Bot,
          },
          {
            label: isEn ? 'Taken Over' : 'Nhân viên tiếp quản',
            value: takenOverCount,
            color: 'bg-blue-50',
            iconColor: 'text-blue-600',
            icon: UserCheck,
          },
        ].map((s) => {
          const Icon = s.icon;
          return (
            <div
              key={s.label}
              className={`${s.color} border border-zinc-200 rounded-2xl p-4 flex items-center gap-3`}
            >
              <div className="p-2.5 bg-white rounded-xl shadow-sm">
                <Icon className={`w-5 h-5 ${s.iconColor}`} />
              </div>
              <div>
                <p className="text-xs text-zinc-500">{s.label}</p>
                <p className="text-2xl font-black text-zinc-900">{s.value}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Filters + refresh */}
      <div className="flex flex-wrap gap-3">
        <div className="relative">
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="appearance-none bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2 pr-8 text-sm font-medium text-zinc-700 focus:outline-none focus:ring-2 focus:ring-zinc-900"
          >
            <option value="">{isEn ? 'All Statuses' : 'Tất cả trạng thái'}</option>
            {Object.entries(SESSION_STATUS_CONFIG).map(([k, v]) => (
              <option key={k} value={k}>
                {isEn ? v.labelEn : v.label}
              </option>
            ))}
          </select>
          <ChevronDown className="w-4 h-4 text-zinc-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>
        <button
          onClick={() => fetchSessions()}
          disabled={refreshing}
          className="flex items-center gap-2 px-4 py-2 bg-zinc-900 hover:bg-zinc-700 text-white rounded-xl transition-all font-semibold text-sm disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
          {isEn ? 'Refresh' : 'Làm mới'}
        </button>
      </div>

      {/* Sessions table */}
      <div className="bg-white rounded-2xl border border-zinc-200 overflow-hidden">
        {loading ? (
          <TableSkeleton rows={6} columns={5} />
        ) : sessions.length === 0 ? (
          <div className="text-center py-12">
            <MessageSquare className="w-10 h-10 text-zinc-200 mx-auto mb-3" />
            <p className="text-zinc-500 font-medium">
              {isEn ? 'No chat sessions' : 'Chưa có phiên chat nào'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-zinc-100 bg-zinc-50">
                  {[
                    isEn ? 'Customer' : 'Khách hàng',
                    isEn ? 'Status' : 'Trạng thái',
                    isEn ? 'Messages' : 'Tin nhắn',
                    isEn ? 'Satisfaction' : 'Đánh giá',
                    isEn ? 'Last Activity' : 'Hoạt động cuối',
                    isEn ? 'Actions' : 'Thao tác',
                  ].map((h) => (
                    <th
                      key={h}
                      className="text-left text-xs font-bold text-zinc-500 uppercase tracking-wide px-4 py-3"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-50">
                {sessions.map((session) => {
                  const cfg = SESSION_STATUS_CONFIG[session.status];
                  const StatusIcon = cfg.icon;
                  const displayName =
                    session.userName || session.guestName || (isEn ? 'Guest' : 'Khách vãng lai');
                  return (
                    <tr key={session.id} className="hover:bg-zinc-50/60 transition-colors">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-zinc-800">{displayName}</p>
                        {session.userEmail && (
                          <p className="text-xs text-zinc-400 mt-0.5">{session.userEmail}</p>
                        )}
                        <p className="text-xs text-zinc-400 font-mono mt-0.5 truncate max-w-[120px]">
                          {session.sessionId}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border ${cfg.color}`}
                        >
                          <StatusIcon className="w-3 h-3" />
                          {isEn ? cfg.labelEn : cfg.label}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-semibold text-zinc-800">{session.totalMessages}</span>
                      </td>
                      <td className="px-4 py-3">
                        {session.satisfactionScore ? (
                          <div className="flex items-center gap-1">
                            {Array.from({ length: 5 }).map((_, i) => (
                              <Star
                                key={i}
                                className={`w-3.5 h-3.5 ${i < session.satisfactionScore! ? 'text-amber-400 fill-amber-400' : 'text-zinc-200'}`}
                              />
                            ))}
                          </div>
                        ) : (
                          <span className="text-xs text-zinc-400">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-zinc-500">
                        {session.lastMessageAt ? formatDateTime(session.lastMessageAt) : '—'}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => setSelectedSessionId(session.sessionId)}
                            className="flex items-center gap-1 px-3 py-1.5 bg-zinc-100 hover:bg-zinc-200 text-zinc-800 text-xs font-semibold rounded-lg transition-colors"
                            title={isEn ? 'View Chat History' : 'Xem lịch sử tin nhắn'}
                          >
                            <Eye className="w-3.5 h-3.5 text-zinc-600" />
                            <span>{isEn ? 'View' : 'Xem'}</span>
                          </button>

                          <HasPermission do="write:ai_knowledge">
                            {session.status === 'active' && (
                              <button
                                onClick={() => handleAction(session.sessionId, 'takeover')}
                                disabled={actionLoading === session.sessionId}
                                className="flex items-center gap-1 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg transition-colors disabled:opacity-60"
                              >
                                <PhoneCall className="w-3 h-3" />
                                {isEn ? 'Takeover' : 'Tiếp quản'}
                              </button>
                            )}
                            {session.status !== 'closed' && (
                              <button
                                onClick={() => handleAction(session.sessionId, 'close')}
                                disabled={actionLoading === session.sessionId}
                                className="flex items-center gap-1 px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-semibold rounded-lg transition-colors disabled:opacity-60"
                              >
                                <X className="w-3 h-3" />
                                {isEn ? 'Close' : 'Đóng'}
                              </button>
                            )}
                          </HasPermission>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Chat History Detail Modal */}
      {selectedSessionId && (
        <ChatHistoryModal
          sessionId={selectedSessionId}
          isEn={isEn}
          onClose={() => setSelectedSessionId(null)}
          onAction={handleAction}
        />
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Main Page
// ─────────────────────────────────────────────────────────────────────────────

export default function AdminAIMonitorPage() {
  const { language } = useLanguage();
  const isEn = language === 'en';
  const [activeTab, setActiveTab] = useState<'knowledge' | 'conversations'>('knowledge');

  const tabs = [
    {
      key: 'knowledge',
      label: isEn ? 'AI Knowledge Base' : 'Tài liệu huấn luyện AI',
      icon: BookOpen,
    },
    {
      key: 'conversations',
      label: isEn ? 'Conversation Monitor' : 'Giám sát hội thoại',
      icon: MessageSquare,
    },
  ] as const;

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-black text-zinc-900 flex items-center gap-2.5">
            <Bot className="w-7 h-7 text-zinc-700" />
            {isEn ? 'AI Chatbot Management' : 'Quản Lý AI Chatbot'}
          </h1>
          <p className="text-sm text-zinc-500 mt-0.5">
            {isEn
              ? 'Train the AI with knowledge documents and monitor live customer conversations'
              : 'Huấn luyện AI từ tài liệu và giám sát các cuộc hội thoại với khách hàng'}
          </p>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 bg-zinc-100 rounded-xl p-1 w-fit">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold transition-all ${
                  activeTab === tab.key
                    ? 'bg-white text-zinc-900 shadow-sm'
                    : 'text-zinc-500 hover:text-zinc-700'
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Tab content */}
        {activeTab === 'knowledge' && <KnowledgeBaseTab isEn={isEn} />}
        {activeTab === 'conversations' && <ConversationMonitorTab isEn={isEn} />}
      </div>
    </AdminLayout>
  );
}
