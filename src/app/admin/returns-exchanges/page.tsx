'use client';

import React, { useEffect, useState, useCallback } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import { useLanguage } from '@/contexts/LanguageContext';
import { HasPermission } from '@/contexts/AdminAuthContext';
import { formatDateTime, formatCurrency } from '@/lib/utils/date-utils';
import TableSkeleton from '@/components/admin/TableSkeleton';
import toast from 'react-hot-toast';
import {
  RotateCcw,
  RefreshCw,
  Eye,
  CheckCircle2,
  XCircle,
  Package,
  ChevronDown,
  X,
  ArrowRightLeft,
  ShieldCheck,
  Truck,
  Clock,
  Search,
} from 'lucide-react';

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

type RMAStatus =
  | 'pending'
  | 'approved'
  | 'received_original'
  | 'processing'
  | 'shipped_replacement'
  | 'completed'
  | 'rejected';

type RMAType = 'return_refund' | 'exchange_size' | 'exchange_color' | 'warranty';

interface RMARequest {
  id: number;
  requestCode: string;
  orderId: number;
  userId: number;
  type: RMAType;
  status: RMAStatus;
  reason: string;
  adminResponse?: string;
  createdAt: string;
  updatedAt: string;
  orderNumber: string;
  orderTotal: string;
  userName: string;
  userEmail: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// Status / Type configs
// ─────────────────────────────────────────────────────────────────────────────

const STATUS_CONFIG: Record<
  RMAStatus,
  { label: string; labelEn: string; color: string; icon: React.ElementType }
> = {
  pending: {
    label: 'Chờ duyệt',
    labelEn: 'Pending',
    color: 'bg-amber-100 text-amber-700 border-amber-200',
    icon: Clock,
  },
  approved: {
    label: 'Đã duyệt',
    labelEn: 'Approved',
    color: 'bg-blue-100 text-blue-700 border-blue-200',
    icon: CheckCircle2,
  },
  received_original: {
    label: 'Đã nhận hàng cũ',
    labelEn: 'Received',
    color: 'bg-purple-100 text-purple-700 border-purple-200',
    icon: Package,
  },
  processing: {
    label: 'Đang xử lý',
    labelEn: 'Processing',
    color: 'bg-indigo-100 text-indigo-700 border-indigo-200',
    icon: RefreshCw,
  },
  shipped_replacement: {
    label: 'Đã giao hàng mới',
    labelEn: 'Shipped',
    color: 'bg-cyan-100 text-cyan-700 border-cyan-200',
    icon: Truck,
  },
  completed: {
    label: 'Hoàn thành',
    labelEn: 'Completed',
    color: 'bg-emerald-100 text-emerald-700 border-emerald-200',
    icon: ShieldCheck,
  },
  rejected: {
    label: 'Từ chối',
    labelEn: 'Rejected',
    color: 'bg-rose-100 text-rose-700 border-rose-200',
    icon: XCircle,
  },
};

const TYPE_CONFIG: Record<RMAType, { label: string; labelEn: string; color: string }> = {
  return_refund: {
    label: 'Trả hàng & Hoàn tiền',
    labelEn: 'Return & Refund',
    color: 'bg-rose-50 text-rose-600 border-rose-200',
  },
  exchange_size: {
    label: 'Đổi size',
    labelEn: 'Exchange Size',
    color: 'bg-blue-50 text-blue-600 border-blue-200',
  },
  exchange_color: {
    label: 'Đổi màu',
    labelEn: 'Exchange Color',
    color: 'bg-violet-50 text-violet-600 border-violet-200',
  },
  warranty: {
    label: 'Bảo hành',
    labelEn: 'Warranty',
    color: 'bg-amber-50 text-amber-600 border-amber-200',
  },
};

const FLOW_STEPS: { status: RMAStatus; label: string; labelEn: string }[] = [
  { status: 'pending', label: 'Chờ duyệt', labelEn: 'Pending' },
  { status: 'approved', label: 'Duyệt', labelEn: 'Approved' },
  { status: 'received_original', label: 'Nhận hàng', labelEn: 'Received' },
  { status: 'processing', label: 'Xử lý', labelEn: 'Processing' },
  { status: 'shipped_replacement', label: 'Giao hàng mới', labelEn: 'Shipped' },
  { status: 'completed', label: 'Hoàn thành', labelEn: 'Done' },
];

const STEP_ORDER: Record<RMAStatus, number> = {
  pending: 0,
  approved: 1,
  received_original: 2,
  processing: 3,
  shipped_replacement: 4,
  completed: 5,
  rejected: -1,
};

// ─────────────────────────────────────────────────────────────────────────────
// Detail Modal
// ─────────────────────────────────────────────────────────────────────────────

function RMADetailModal({
  rma,
  isEn,
  onClose,
  onStatusUpdate,
}: {
  rma: RMARequest;
  isEn: boolean;
  onClose: () => void;
  onStatusUpdate: (id: number, status: RMAStatus, response?: string) => Promise<void>;
}) {
  const [adminResponse, setAdminResponse] = useState(rma.adminResponse || '');
  const [saving, setSaving] = useState(false);
  const currentStep = STEP_ORDER[rma.status];

  const statusCfg = STATUS_CONFIG[rma.status];
  const StatusIcon = statusCfg.icon;
  const typeCfg = TYPE_CONFIG[rma.type];

  const handleStatusChange = async (newStatus: RMAStatus) => {
    setSaving(true);
    await onStatusUpdate(rma.id, newStatus, adminResponse);
    setSaving(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-zinc-100">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <ArrowRightLeft className="w-5 h-5 text-zinc-600" />
              <h2 className="text-lg font-bold text-zinc-900">
                {isEn ? 'RMA Details' : 'Chi tiết đổi/trả hàng'}
              </h2>
            </div>
            <p className="text-sm text-zinc-500">{rma.requestCode}</p>
          </div>
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-zinc-100 transition-colors">
            <X className="w-5 h-5 text-zinc-500" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Progress stepper */}
          {rma.status !== 'rejected' && (
            <div className="overflow-x-auto">
              <div className="flex items-center min-w-max">
                {FLOW_STEPS.map((step, i) => {
                  const stepIdx = STEP_ORDER[step.status];
                  const isDone = currentStep >= stepIdx;
                  const isActive = currentStep === stepIdx;
                  return (
                    <React.Fragment key={step.status}>
                      <div className="flex flex-col items-center gap-1">
                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                            isDone ? 'bg-emerald-500 text-white' : 'bg-zinc-100 text-zinc-400'
                          } ${isActive ? 'ring-2 ring-emerald-300 ring-offset-2' : ''}`}
                        >
                          {isDone ? '✓' : i + 1}
                        </div>
                        <span
                          className={`text-[10px] font-medium whitespace-nowrap ${isDone ? 'text-emerald-600' : 'text-zinc-400'}`}
                        >
                          {isEn ? step.labelEn : step.label}
                        </span>
                      </div>
                      {i < FLOW_STEPS.length - 1 && (
                        <div
                          className={`h-0.5 w-12 mx-1 mb-4 ${currentStep > stepIdx ? 'bg-emerald-400' : 'bg-zinc-200'}`}
                        />
                      )}
                    </React.Fragment>
                  );
                })}
              </div>
            </div>
          )}

          {/* Info grid */}
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-zinc-50 rounded-xl p-4">
              <p className="text-xs text-zinc-500 mb-1">{isEn ? 'Request Type' : 'Loại yêu cầu'}</p>
              <span
                className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-semibold border ${typeCfg.color}`}
              >
                {isEn ? typeCfg.labelEn : typeCfg.label}
              </span>
            </div>
            <div className="bg-zinc-50 rounded-xl p-4">
              <p className="text-xs text-zinc-500 mb-1">{isEn ? 'Status' : 'Trạng thái'}</p>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border ${statusCfg.color}`}
              >
                <StatusIcon className="w-3 h-3" />
                {isEn ? statusCfg.labelEn : statusCfg.label}
              </span>
            </div>
            <div className="bg-zinc-50 rounded-xl p-4">
              <p className="text-xs text-zinc-500 mb-1">{isEn ? 'Customer' : 'Khách hàng'}</p>
              <p className="text-sm font-semibold text-zinc-800">{rma.userName || '—'}</p>
              <p className="text-xs text-zinc-500 mt-0.5">{rma.userEmail || '—'}</p>
            </div>
            <div className="bg-zinc-50 rounded-xl p-4">
              <p className="text-xs text-zinc-500 mb-1">{isEn ? 'Order' : 'Đơn hàng'}</p>
              <p className="text-sm font-semibold text-zinc-800">#{rma.orderNumber}</p>
              <p className="text-xs text-zinc-500 mt-0.5">
                {formatCurrency(Number(rma.orderTotal))}
              </p>
            </div>
          </div>

          {/* Reason */}
          <div>
            <p className="text-sm font-semibold text-zinc-700 mb-2">
              {isEn ? 'Reason' : 'Lý do khách hàng'}
            </p>
            <div className="bg-zinc-50 rounded-xl p-4 text-sm text-zinc-700 leading-relaxed">
              {rma.reason}
            </div>
          </div>

          {/* Admin response */}
          <div>
            <label className="block text-sm font-semibold text-zinc-700 mb-2">
              {isEn ? 'Admin Response (sent to customer)' : 'Phản hồi admin (gửi cho khách)'}
            </label>
            <textarea
              value={adminResponse}
              onChange={(e) => setAdminResponse(e.target.value)}
              rows={3}
              className="w-full border border-zinc-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900 resize-none"
              placeholder={
                isEn ? 'Write a response to the customer...' : 'Nhập phản hồi cho khách hàng...'
              }
            />
          </div>

          {/* Action buttons */}
          {rma.status !== 'completed' && rma.status !== 'rejected' && (
            <HasPermission do="write:returns_exchanges">
              <div className="flex flex-wrap gap-2 pt-2 border-t border-zinc-100">
                {rma.status === 'pending' && (
                  <>
                    <button
                      onClick={() => handleStatusChange('approved')}
                      disabled={saving}
                      className="flex items-center gap-2 px-4 py-2.5 bg-emerald-600 text-white text-sm font-semibold rounded-xl hover:bg-emerald-700 transition-colors disabled:opacity-60"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      {isEn ? 'Approve' : 'Duyệt yêu cầu'}
                    </button>
                    <button
                      onClick={() => handleStatusChange('rejected')}
                      disabled={saving}
                      className="flex items-center gap-2 px-4 py-2.5 bg-rose-600 text-white text-sm font-semibold rounded-xl hover:bg-rose-700 transition-colors disabled:opacity-60"
                    >
                      <XCircle className="w-4 h-4" />
                      {isEn ? 'Reject' : 'Từ chối'}
                    </button>
                  </>
                )}
                {rma.status === 'approved' && (
                  <button
                    onClick={() => handleStatusChange('received_original')}
                    disabled={saving}
                    className="flex items-center gap-2 px-4 py-2.5 bg-purple-600 text-white text-sm font-semibold rounded-xl hover:bg-purple-700 transition-colors disabled:opacity-60"
                  >
                    <Package className="w-4 h-4" />
                    {isEn ? 'Mark as Received' : 'Đã nhận hàng cũ'}
                  </button>
                )}
                {rma.status === 'received_original' && (
                  <button
                    onClick={() => handleStatusChange('processing')}
                    disabled={saving}
                    className="flex items-center gap-2 px-4 py-2.5 bg-indigo-600 text-white text-sm font-semibold rounded-xl hover:bg-indigo-700 transition-colors disabled:opacity-60"
                  >
                    <RefreshCw className="w-4 h-4" />
                    {isEn ? 'Start Processing' : 'Bắt đầu xử lý'}
                  </button>
                )}
                {rma.status === 'processing' && (
                  <button
                    onClick={() => handleStatusChange('shipped_replacement')}
                    disabled={saving}
                    className="flex items-center gap-2 px-4 py-2.5 bg-cyan-600 text-white text-sm font-semibold rounded-xl hover:bg-cyan-700 transition-colors disabled:opacity-60"
                  >
                    <Truck className="w-4 h-4" />
                    {isEn ? 'Mark as Shipped' : 'Đã giao hàng mới'}
                  </button>
                )}
                {rma.status === 'shipped_replacement' && (
                  <button
                    onClick={() => handleStatusChange('completed')}
                    disabled={saving}
                    className="flex items-center gap-2 px-4 py-2.5 bg-emerald-600 text-white text-sm font-semibold rounded-xl hover:bg-emerald-700 transition-colors disabled:opacity-60"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    {isEn ? 'Mark as Completed' : 'Hoàn thành'}
                  </button>
                )}
              </div>
            </HasPermission>
          )}
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Main Page
// ─────────────────────────────────────────────────────────────────────────────

export default function AdminReturnsExchangesPage() {
  const { language } = useLanguage();
  const isEn = language === 'en';

  const [requests, setRequests] = useState<RMARequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [selectedRMA, setSelectedRMA] = useState<RMARequest | null>(null);

  const fetchRequests = useCallback(async () => {
    try {
      setLoading(true);
      setRefreshing(true);
      const params = new URLSearchParams({ page: String(page), limit: '20' });
      if (statusFilter) params.set('status', statusFilter);
      if (typeFilter) params.set('type', typeFilter);
      if (search) params.set('search', search);

      const res = await fetch(`/api/admin/returns-exchanges?${params}`, { cache: 'no-store' });
      const data = await res.json();
      setRequests(data.data?.requests || []);
      setTotal(data.pagination?.total || 0);
      setTotalPages(data.pagination?.totalPages || 1);
    } catch {
      toast.error(isEn ? 'Failed to load requests' : 'Lỗi tải danh sách yêu cầu');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [page, statusFilter, typeFilter, search, isEn]);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  const handleStatusUpdate = async (id: number, status: RMAStatus, adminResponse?: string) => {
    try {
      const res = await fetch(`/api/admin/returns-exchanges/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, adminResponse }),
      });
      if (!res.ok) throw new Error();
      toast.success(isEn ? 'Updated successfully' : 'Cập nhật thành công');
      setSelectedRMA(null);
      fetchRequests();
    } catch {
      toast.error(isEn ? 'Failed to update' : 'Lỗi cập nhật trạng thái');
    }
  };

  // Stats
  const stats = {
    total,
    pending: requests.filter((r) => r.status === 'pending').length,
    approved: requests.filter((r) => r.status === 'approved').length,
    completed: requests.filter((r) => r.status === 'completed').length,
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-black text-zinc-900">
              {isEn ? 'Returns & Exchanges' : 'Quản Lý Đổi Trả Hàng'}
            </h1>
            <p className="text-sm text-zinc-500 mt-0.5">
              {isEn
                ? 'Handle customer return and exchange requests (RMA)'
                : 'Xử lý các yêu cầu đổi trả hàng của khách hàng (RMA)'}
            </p>
          </div>
          <button
            onClick={() => fetchRequests()}
            disabled={refreshing}
            className="flex items-center gap-2 px-4 py-2 bg-zinc-900 hover:bg-zinc-700 text-white rounded-xl transition-all font-semibold text-sm disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            Làm mới
          </button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            {
              label: isEn ? 'Total Requests' : 'Tổng yêu cầu',
              value: total,
              color: 'bg-zinc-50 border-zinc-200',
              icon: ArrowRightLeft,
              iconColor: 'text-zinc-600',
            },
            {
              label: isEn ? 'Pending' : 'Chờ duyệt',
              value: stats.pending,
              color: 'bg-amber-50 border-amber-200',
              icon: Clock,
              iconColor: 'text-amber-600',
            },
            {
              label: isEn ? 'In Progress' : 'Đang xử lý',
              value: stats.approved,
              color: 'bg-blue-50 border-blue-200',
              icon: RefreshCw,
              iconColor: 'text-blue-600',
            },
            {
              label: isEn ? 'Completed' : 'Hoàn thành',
              value: stats.completed,
              color: 'bg-emerald-50 border-emerald-200',
              icon: ShieldCheck,
              iconColor: 'text-emerald-600',
            },
          ].map((stat) => {
            const Icon = stat.icon;
            return (
              <div
                key={stat.label}
                className={`${stat.color} border rounded-2xl p-4 flex items-center gap-3`}
              >
                <div className={`p-2.5 bg-white rounded-xl shadow-sm`}>
                  <Icon className={`w-5 h-5 ${stat.iconColor}`} />
                </div>
                <div>
                  <p className="text-xs text-zinc-500">{stat.label}</p>
                  <p className="text-2xl font-black text-zinc-900">{stat.value}</p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Filters */}
        <div className="bg-white rounded-2xl border border-zinc-200 p-4">
          <div className="flex flex-wrap gap-3">
            {/* Search */}
            <div className="flex items-center gap-2 flex-1 min-w-[200px] bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-2">
              <Search className="w-4 h-4 text-zinc-400 flex-shrink-0" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder={
                  isEn ? 'Search by code, customer, order...' : 'Tìm theo mã, khách, đơn hàng...'
                }
                className="bg-transparent text-sm flex-1 outline-none"
              />
            </div>

            {/* Status filter */}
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
                {Object.entries(STATUS_CONFIG).map(([k, v]) => (
                  <option key={k} value={k}>
                    {isEn ? v.labelEn : v.label}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-zinc-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>

            {/* Type filter */}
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
                {Object.entries(TYPE_CONFIG).map(([k, v]) => (
                  <option key={k} value={k}>
                    {isEn ? v.labelEn : v.label}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-zinc-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="bg-white rounded-2xl border border-zinc-200 overflow-hidden">
          {loading ? (
            <TableSkeleton rows={8} columns={6} />
          ) : requests.length === 0 ? (
            <div className="text-center py-16">
              <RotateCcw className="w-12 h-12 text-zinc-200 mx-auto mb-4" />
              <p className="text-zinc-500 font-medium">
                {isEn ? 'No requests found' : 'Không có yêu cầu nào'}
              </p>
              <p className="text-zinc-400 text-sm mt-1">
                {isEn
                  ? 'Requests will appear here once customers submit them.'
                  : 'Yêu cầu sẽ hiển thị khi khách hàng gửi.'}
              </p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-zinc-100 bg-zinc-50">
                      {[
                        isEn ? 'Code' : 'Mã',
                        isEn ? 'Type' : 'Loại',
                        isEn ? 'Customer' : 'Khách hàng',
                        isEn ? 'Order' : 'Đơn hàng',
                        isEn ? 'Status' : 'Trạng thái',
                        isEn ? 'Date' : 'Ngày tạo',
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
                    {requests.map((rma) => {
                      const statusCfg = STATUS_CONFIG[rma.status];
                      const typeCfg = TYPE_CONFIG[rma.type];
                      const StatusIcon = statusCfg.icon;
                      return (
                        <tr key={rma.id} className="hover:bg-zinc-50/60 transition-colors">
                          <td className="px-4 py-3">
                            <span className="font-mono text-xs font-bold text-zinc-800">
                              {rma.requestCode}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-lg text-xs font-semibold border ${typeCfg.color}`}
                            >
                              {isEn ? typeCfg.labelEn : typeCfg.label}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-semibold text-zinc-800">{rma.userName || '—'}</p>
                            <p className="text-xs text-zinc-400 mt-0.5">{rma.userEmail || ''}</p>
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-medium text-zinc-700">#{rma.orderNumber}</p>
                            <p className="text-xs text-zinc-400 mt-0.5">
                              {formatCurrency(Number(rma.orderTotal))}
                            </p>
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border ${statusCfg.color}`}
                            >
                              <StatusIcon className="w-3 h-3" />
                              {isEn ? statusCfg.labelEn : statusCfg.label}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-xs text-zinc-500">
                            {formatDateTime(rma.createdAt)}
                          </td>
                          <td className="px-4 py-3">
                            <button
                              onClick={() => setSelectedRMA(rma)}
                              className="flex items-center gap-1.5 px-3 py-1.5 bg-zinc-100 hover:bg-zinc-200 text-zinc-700 text-xs font-semibold rounded-lg transition-colors"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              {isEn ? 'View' : 'Xem'}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between px-4 py-3 border-t border-zinc-100">
                  <p className="text-sm text-zinc-500">
                    {isEn
                      ? `Showing ${requests.length} of ${total}`
                      : `Hiển thị ${requests.length} / ${total}`}
                  </p>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setPage(Math.max(1, page - 1))}
                      disabled={page === 1}
                      className="px-3 py-1.5 text-sm font-medium bg-zinc-100 rounded-lg disabled:opacity-40 hover:bg-zinc-200 transition-colors"
                    >
                      {isEn ? 'Previous' : 'Trước'}
                    </button>
                    <span className="px-3 py-1.5 text-sm font-medium">
                      {page} / {totalPages}
                    </span>
                    <button
                      onClick={() => setPage(Math.min(totalPages, page + 1))}
                      disabled={page === totalPages}
                      className="px-3 py-1.5 text-sm font-medium bg-zinc-100 rounded-lg disabled:opacity-40 hover:bg-zinc-200 transition-colors"
                    >
                      {isEn ? 'Next' : 'Tiếp'}
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Detail Modal */}
      {selectedRMA && (
        <RMADetailModal
          rma={selectedRMA}
          isEn={isEn}
          onClose={() => setSelectedRMA(null)}
          onStatusUpdate={handleStatusUpdate}
        />
      )}
    </AdminLayout>
  );
}
