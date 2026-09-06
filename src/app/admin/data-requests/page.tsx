'use client';

import { useEffect, useState } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import AuditLogModal from '@/components/admin/AuditLogModal';
import { HasPermission } from '@/contexts/AdminAuthContext';
import { formatDate } from '@/lib/utils/date-utils';
import { ClipboardList, History, Save, RefreshCw, Mail } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { toast } from 'react-hot-toast';

type RequestType = 'export' | 'delete' | 'modify';
type RequestStatus = 'pending' | 'processing' | 'completed' | 'rejected';

interface DataRequest {
  id: number;
  userId: number;
  requestType: RequestType;
  status: RequestStatus;
  reason?: string | null;
  adminNotes?: string | null;
  completedAt?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
  userEmail?: string | null;
  userName?: string | null;
  userFirstName?: string | null;
  userLastName?: string | null;
}

export default function AdminDataRequestsPage() {
  const { language } = useLanguage();
  const isEn = language === 'en';

  const [requests, setRequests] = useState<DataRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [requestType, setRequestType] = useState('all');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [notesDrafts, setNotesDrafts] = useState<Record<number, string>>({});
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [logModal, setLogModal] = useState<{
    isOpen: boolean;
    requestId: number | null;
    title: string;
  }>({
    isOpen: false,
    requestId: null,
    title: '',
  });

  const requestTypeLabels: Record<RequestType, string> = {
    export: isEn ? 'Export Data' : 'Xuất dữ liệu',
    delete: isEn ? 'Delete Data' : 'Xóa dữ liệu',
    modify: isEn ? 'Modify Data' : 'Chỉnh sửa dữ liệu',
  };

  const statusLabels: Record<RequestStatus, string> = {
    pending: isEn ? 'Pending' : 'Chờ xử lý',
    processing: isEn ? 'Processing' : 'Đang xử lý',
    completed: isEn ? 'Completed' : 'Hoàn tất',
    rejected: isEn ? 'Rejected' : 'Từ chối',
  };

  useEffect(() => {
    fetchRequests();
  }, [page, search, status, requestType]);

  const fetchRequests = async () => {
    setLoading(true);
    setRefreshing(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: '20',
      });
      if (search) params.set('search', search);
      if (status !== 'all') params.set('status', status);
      if (requestType !== 'all') params.set('type', requestType);

      const response = await fetch(`/api/admin/data-requests?${params}`, { cache: 'no-store' });
      const data = await response.json();

      if (data.success) {
        setRequests(data.data || []);
        setTotalPages(data.pagination?.totalPages || 1);
      } else {
        toast.error(
          data.error ||
            data.message ||
            (isEn ? 'Failed to fetch requests' : 'Không thể tải yêu cầu dữ liệu')
        );
      }
    } catch (error) {
      console.error('Error fetching data requests:', error);
      toast.error(isEn ? 'Failed to fetch requests' : 'Lỗi khi tải yêu cầu dữ liệu');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const updateRequest = async (id: number, body: { status?: string; adminNotes?: string }) => {
    setUpdatingId(id);
    try {
      const response = await fetch(`/api/admin/data-requests/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await response.json().catch(() => null);

      if (!response.ok || !data?.success) {
        toast.error(
          data?.error ||
            data?.message ||
            (isEn ? 'Failed to update request' : 'Không thể cập nhật yêu cầu dữ liệu')
        );
        return;
      }

      await fetchRequests();
    } catch (error) {
      console.error('Error updating data request:', error);
      toast.error(isEn ? 'Failed to update request' : 'Lỗi khi cập nhật yêu cầu dữ liệu');
    } finally {
      setUpdatingId(null);
    }
  };

  const toggleDetail = (request: DataRequest) => {
    setSelectedId(selectedId === request.id ? null : request.id);
    setNotesDrafts((current) => ({
      ...current,
      [request.id]: current[request.id] ?? request.adminNotes ?? '',
    }));
  };

  const openLogs = (request: DataRequest) => {
    setLogModal({
      isOpen: true,
      requestId: request.id,
      title: `${requestTypeLabels[request.requestType]} - ${getUserLabel(request)}`,
    });
  };

  const getUserLabel = (request: DataRequest) => {
    const name =
      request.userName ||
      [request.userFirstName, request.userLastName].filter(Boolean).join(' ').trim();
    return name || request.userEmail || `User #${request.userId}`;
  };

  const getStatusClass = (value: string) =>
    value === 'pending'
      ? 'bg-amber-50 text-amber-700 border border-amber-100'
      : value === 'processing'
        ? 'bg-sky-50 text-sky-700 border border-sky-100'
        : value === 'completed'
          ? 'bg-emerald-50 text-emerald-700 border border-emerald-100'
          : 'bg-rose-50 text-rose-700 border border-rose-100';

  const getTypeClass = (value: string) =>
    value === 'delete'
      ? 'bg-rose-50 text-rose-700 border border-rose-100/50'
      : value === 'modify'
        ? 'bg-amber-50 text-amber-700 border border-amber-100/50'
        : 'bg-sky-50 text-sky-700 border border-sky-100/50';

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-zinc-900">
            {isEn ? 'Personal Data Requests' : 'Yêu cầu dữ liệu cá nhân'}
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            {isEn
              ? 'Receive and process deletion or modification requests of customer data. Export personal data downloaded by users in their accounts.'
              : 'Tiếp nhận và xử lý các yêu cầu xóa hoặc chỉnh sửa dữ liệu từ khách hàng. Xuất dữ liệu cá nhân đã được khách tự tải trong phần tài khoản.'}
          </p>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-zinc-100 p-5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input
              type="text"
              placeholder={isEn ? 'Search name, email, reason...' : 'Tìm tên, email, lý do...'}
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="w-full px-4 py-2 border border-zinc-200 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent"
            />
            <select
              value={requestType}
              onChange={(e) => {
                setRequestType(e.target.value);
                setPage(1);
              }}
              className="w-full px-4 py-2 border border-zinc-200 rounded-lg"
            >
              <option value="all">{isEn ? 'All request types' : 'Tất cả loại yêu cầu'}</option>
              <option value="export">{isEn ? 'Export Data' : 'Xuất dữ liệu'}</option>
              <option value="delete">{isEn ? 'Delete Data' : 'Xóa dữ liệu'}</option>
              <option value="modify">{isEn ? 'Modify Data' : 'Chỉnh sửa dữ liệu'}</option>
            </select>
            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
              className="w-full px-4 py-2 border border-zinc-200 rounded-lg"
            >
              <option value="all">{isEn ? 'All statuses' : 'Tất cả trạng thái'}</option>
              <option value="pending">{isEn ? 'Pending' : 'Chờ xử lý'}</option>
              <option value="processing">{isEn ? 'Processing' : 'Đang xử lý'}</option>
              <option value="completed">{isEn ? 'Completed' : 'Hoàn tất'}</option>
              <option value="rejected">{isEn ? 'Rejected' : 'Từ chối'}</option>
            </select>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-zinc-100 overflow-hidden">
          {loading ? (
            <div className="flex justify-center p-8">{isEn ? 'Loading...' : 'Đang tải...'}</div>
          ) : requests.length === 0 ? (
            <div className="p-10 text-center text-zinc-500">
              <ClipboardList className="w-10 h-10 mx-auto mb-3 text-zinc-300" />
              {isEn ? 'No matching data requests found.' : 'Chưa có yêu cầu dữ liệu phù hợp.'}
            </div>
          ) : (
            <div className="divide-y divide-zinc-100">
              {requests.map((request) => (
                <div key={request.id} className="p-5 hover:bg-zinc-50 transition-colors">
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => toggleDetail(request)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') toggleDetail(request);
                    }}
                    className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between cursor-pointer"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`px-2.5 py-1 border rounded-lg text-xs font-bold ${getTypeClass(request.requestType)}`}
                        >
                          {requestTypeLabels[request.requestType]}
                        </span>
                        <span
                          className={`px-2.5 py-1 border rounded-lg text-xs font-bold ${getStatusClass(request.status)}`}
                        >
                          {statusLabels[request.status]}
                        </span>
                      </div>
                      <h2 className="mt-3 text-base font-bold text-zinc-900">
                        {getUserLabel(request)}
                      </h2>
                      <p className="text-sm text-zinc-500">{request.userEmail}</p>
                      <p className="mt-1 text-xs text-zinc-400">
                        {isEn ? 'Submitted at' : 'Gửi lúc'}{' '}
                        {request.createdAt ? formatDate(request.createdAt) : 'N/A'}
                        {request.completedAt
                          ? ` · ${isEn ? 'Completed at' : 'Hoàn tất lúc'} ${formatDate(request.completedAt)}`
                          : ''}
                      </p>
                    </div>

                    <div
                      className="flex flex-wrap items-center gap-2"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <HasPermission do="view:audit_logs">
                        <button
                          onClick={() => openLogs(request)}
                          className="p-2 hover:bg-zinc-100 rounded-lg text-zinc-400 hover:text-zinc-600 transition-colors"
                          title={isEn ? 'Audit history' : 'Lịch sử xử lý'}
                        >
                          <History className="w-4 h-4" />
                        </button>
                      </HasPermission>

                      <HasPermission do="write:data_requests">
                        <button
                          onClick={() => {
                            const draft = notesDrafts[request.id] ?? request.adminNotes ?? '';
                            updateRequest(request.id, { adminNotes: draft });
                            toast.success(`Đang bắn Email thông báo tới ${request.userEmail}...`);
                          }}
                          className="flex items-center gap-1.5 px-3 py-1.5 bg-sky-50 hover:bg-sky-100 text-sky-700 text-xs font-bold rounded-lg transition-colors border border-sky-200"
                          title={
                            isEn
                              ? 'Send email notification to customer'
                              : 'Bắn Email thông báo cho khách hàng'
                          }
                        >
                          <Mail className="w-3.5 h-3.5" />
                          <span>{isEn ? 'Send Email' : 'Gửi Email'}</span>
                        </button>
                      </HasPermission>

                      <HasPermission
                        do="write:data_requests"
                        fallback={
                          <span
                            className={`px-3 py-2 border rounded-lg text-xs font-bold ${getStatusClass(request.status)}`}
                          >
                            {statusLabels[request.status]}
                          </span>
                        }
                      >
                        {['completed', 'rejected'].includes(request.status) ? (
                          <span
                            className={`px-3 py-2 border rounded-lg text-xs font-bold ${getStatusClass(request.status)}`}
                            title={
                              isEn
                                ? 'Terminal status - cannot be modified'
                                : 'Trạng thái cuối - không thể thay đổi'
                            }
                          >
                            {statusLabels[request.status]}
                          </span>
                        ) : (
                          <select
                            value={request.status}
                            disabled={updatingId === request.id}
                            onChange={(e) => updateRequest(request.id, { status: e.target.value })}
                            className={`px-3 py-2 border rounded-lg text-xs font-bold ${getStatusClass(request.status)}`}
                          >
                            <option value="pending">{isEn ? 'Pending' : 'Chờ xử lý'}</option>
                            <option value="processing">{isEn ? 'Processing' : 'Đang xử lý'}</option>
                            <option value="completed">{isEn ? 'Completed' : 'Hoàn tất'}</option>
                            <option value="rejected">{isEn ? 'Rejected' : 'Từ chối'}</option>
                          </select>
                        )}
                      </HasPermission>
                    </div>
                  </div>

                  {selectedId === request.id && (
                    <div className="mt-5 grid grid-cols-1 lg:grid-cols-2 gap-4 border-t border-zinc-100 pt-5">
                      <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                          {isEn ? 'Reason from customer' : 'Lý do từ khách hàng'}
                        </p>
                        <div className="mt-2 min-h-28 rounded-xl border border-zinc-100 bg-zinc-50 p-4 text-sm text-zinc-700 whitespace-pre-wrap">
                          {request.reason ||
                            (isEn ? 'No notes from customer.' : 'Không có ghi chú từ khách hàng.')}
                        </div>
                      </div>

                      <div>
                        <div className="flex items-center justify-between gap-3">
                          <p className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                            {isEn ? 'Admin notes' : 'Ghi chú admin'}
                          </p>
                          <HasPermission do="write:data_requests">
                            <button
                              onClick={() =>
                                updateRequest(request.id, {
                                  adminNotes: notesDrafts[request.id] ?? '',
                                })
                              }
                              disabled={updatingId === request.id}
                              className="inline-flex items-center gap-2 px-3 py-1.5 bg-black text-white rounded-lg text-xs font-bold hover:bg-zinc-800 disabled:bg-zinc-400 transition-colors"
                            >
                              <Save className="w-3.5 h-3.5" />
                              {isEn ? 'Save Notes' : 'Lưu ghi chú'}
                            </button>
                          </HasPermission>
                        </div>
                        <textarea
                          value={notesDrafts[request.id] ?? request.adminNotes ?? ''}
                          onChange={(e) =>
                            setNotesDrafts((current) => ({
                              ...current,
                              [request.id]: e.target.value,
                            }))
                          }
                          rows={5}
                          className="mt-2 w-full rounded-xl border border-zinc-200 p-4 text-sm focus:ring-2 focus:ring-black focus:border-transparent"
                          placeholder={
                            isEn
                              ? 'Enter processing notes for this request...'
                              : 'Nhập ghi chú xử lý cho yêu cầu này...'
                          }
                        />
                      </div>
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
              {isEn ? 'Previous' : 'Trước'}
            </button>
            <span className="px-4 py-2 text-sm text-zinc-600">
              {isEn ? 'Page' : 'Trang'} {page} / {totalPages}
            </span>
            <button
              onClick={() => setPage(Math.min(totalPages, page + 1))}
              disabled={page === totalPages}
              className="px-4 py-2 bg-zinc-50 text-zinc-700 border border-zinc-200 rounded-xl hover:bg-zinc-100 transition-all font-bold disabled:opacity-50 disabled:hover:bg-zinc-50 text-sm"
            >
              {isEn ? 'Next' : 'Sau'}
            </button>
          </div>
        )}

        <AuditLogModal
          isOpen={logModal.isOpen}
          onClose={() => setLogModal({ ...logModal, isOpen: false })}
          entityType="data_requests"
          entityId={logModal.requestId || ''}
          title={logModal.title}
        />
      </div>
    </AdminLayout>
  );
}
