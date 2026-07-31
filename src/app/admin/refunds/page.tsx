'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { formatDateTime, formatCurrency } from '@/lib/utils/date-utils';
import toast from 'react-hot-toast';
import AdminLayout from '@/components/admin/AdminLayout';
import { Video, Eye, CheckCircle, XCircle, History, Check, RefreshCw } from 'lucide-react';
import { HasPermission } from '@/contexts/AdminAuthContext';
import AuditLogModal from '@/components/admin/AuditLogModal';
import TableSkeleton from '@/components/admin/TableSkeleton';
import { CheckSquare, Square, X } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';

interface RefundRequest {
  id: number;
  order_id: number;
  user_id: number;
  user_name: string;
  user_email: string;
  order_number: string;
  amount: number;
  reason: string;
  images: string; // JSON string
  status: 'pending' | 'approved' | 'rejected' | 'completed';
  created_at: string;
  admin_response?: string;
}

export default function AdminRefundsPage() {
  const { language } = useLanguage();
  const isEn = language === 'en';

  const [refunds, setRefunds] = useState<RefundRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filterStatus, setFilterStatus] = useState<string>('');
  const [processingId, setProcessingId] = useState<number | null>(null);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  // Audit Log State
  const [logModal, setLogModal] = useState<{
    isOpen: boolean;
    refundId: number | null;
    orderNumber: string;
  }>({
    isOpen: false,
    refundId: null,
    orderNumber: '',
  });

  const openLogs = (id: number, orderNum: string) => {
    setLogModal({ isOpen: true, refundId: id, orderNumber: orderNum });
  };

  const fetchRefunds = async () => {
    try {
      setLoading(true);
      setRefreshing(true);
      const query = filterStatus ? `?status=${filterStatus}` : '';
      const res = await fetch(`/api/admin/refunds${query}`, { cache: 'no-store' });
      const data = await res.json();
      setRefunds(data.data?.refunds || []);
    } catch (error) {
      console.error(error);
      toast.error('Lỗi tải danh sách hoàn tiền');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchRefunds();
  }, [filterStatus]);

  const handleUpdateStatus = async (id: number, status: 'approved' | 'rejected') => {
    if (!confirm(`Bạn có chắc muốn ${status === 'approved' ? 'DUYỆT' : 'TỪ CHỐI'} yêu cầu này?`))
      return;

    try {
      setProcessingId(id);
      const res = await fetch(`/api/admin/refunds/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status,
          response:
            status === 'approved'
              ? 'Yêu cầu hoàn tiền đã được chấp nhận.'
              : 'Yêu cầu hoàn tiền bị từ chối.',
        }),
      });

      if (res.ok) {
        toast.success('Cập nhật thành công');
        fetchRefunds();
      } else {
        toast.error('Cập nhật thất bại');
      }
    } catch (error) {
      console.error(error);
      toast.error('Có lỗi xảy ra');
    } finally {
      setProcessingId(null);
    }
  };

  const handleBulkAction = async (action: 'status', value?: any) => {
    try {
      const response = await fetch('/api/admin/refunds/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: selectedIds, action, value }),
      });
      if (response.ok) {
        toast.success('Cập nhật thành công');
        setSelectedIds([]);
        fetchRefunds();
      }
    } catch (error) {
      toast.error('Lỗi khi cập nhật hàng loạt');
    }
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === refunds.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(refunds.map((r) => r.id));
    }
  };

  const toggleSelect = (id: number) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter((i) => i !== id));
    } else {
      setSelectedIds([...selectedIds, id]);
    }
  };

  const getStatusBadge = (status: string) => {
    const badges: Record<string, string> = {
      pending: 'bg-amber-50 text-amber-700 border-amber-100',
      approved: 'bg-sky-50 text-sky-700 border-sky-100',
      rejected: 'bg-rose-50 text-rose-700 border-rose-100',
      completed: 'bg-emerald-50 text-emerald-700 border-emerald-100',
    };
    const labels: Record<string, string> = {
      pending: isEn ? 'Pending' : 'Chờ xử lý',
      approved: isEn ? 'Approved' : 'Đã duyệt',
      rejected: isEn ? 'Rejected' : 'Từ chối',
      completed: isEn ? 'Completed' : 'Hoàn tất',
    };
    return (
      <span
        className={`inline-flex px-3 py-1 text-[10px] font-bold uppercase rounded-lg border ${badges[status] || 'bg-zinc-100 text-zinc-600 border-zinc-200'}`}
      >
        {labels[status] || status}
      </span>
    );
  };

  return (
    <AdminLayout>
      <div className="p-6">
        <div className="bg-white rounded-2xl shadow-sm border border-zinc-100 p-6 mb-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-3xl font-bold text-zinc-900">
                  {isEn ? 'Refunds Management' : 'Quản lý Hoàn tiền'}
                </h1>
                <button
                  onClick={() => fetchRefunds()}
                  disabled={refreshing}
                  className="flex items-center gap-2 px-4 py-2 bg-zinc-900 hover:bg-zinc-700 text-white rounded-xl transition-all font-semibold text-sm disabled:opacity-50"
                >
                  <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
                  Làm mới
                </button>
              </div>
              <p className="text-zinc-500 mt-1">
                {isEn
                  ? 'Review and process product return & refund requests from customers.'
                  : 'Duyệt và xử lý các yêu cầu trả hàng từ khách hàng.'}
              </p>
            </div>
            <div className="flex items-center gap-6">
              <label className="text-sm font-bold text-zinc-700 uppercase tracking-wide whitespace-nowrap">
                {isEn ? 'Filter Status:' : 'Lọc trạng thái:'}
              </label>
              <select
                className="px-6 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-black outline-none transition-all min-w-[200px]"
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
              >
                <option value="">{isEn ? 'All requests' : 'Tất cả yêu cầu'}</option>
                <option value="pending">{isEn ? 'Pending' : 'Chờ xử lý (Pending)'}</option>
                <option value="approved">{isEn ? 'Approved' : 'Đã duyệt (Approved)'}</option>
                <option value="rejected">{isEn ? 'Rejected' : 'Đã từ chối (Rejected)'}</option>
              </select>
            </div>
          </div>
        </div>

        {/* Bulk Action Bar */}
        {selectedIds.length > 0 && (
          <div className="sticky top-4 z-40 bg-zinc-900 text-white p-4 rounded-2xl shadow-2xl flex items-center justify-between animate-in fade-in slide-in-from-top-4 duration-300">
            <div className="flex items-center gap-4">
              <span className="bg-zinc-800 px-3 py-1 rounded-lg text-sm font-bold text-zinc-400">
                {selectedIds.length} yêu cầu đã chọn
              </span>
              <div className="h-4 w-px bg-zinc-700" />
              <button
                onClick={() => handleBulkAction('status', 'approved')}
                className="text-sm font-bold hover:text-zinc-400 transition-colors flex items-center gap-2"
              >
                <CheckCircle className="w-4 h-4" /> Duyệt tất cả
              </button>
              <button
                onClick={() => handleBulkAction('status', 'rejected')}
                className="text-sm font-bold text-zinc-400 hover:text-zinc-300 transition-colors flex items-center gap-2"
              >
                <XCircle className="w-4 h-4" /> Từ chối tất cả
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

        <div className="bg-white rounded-3xl shadow-sm border border-zinc-100 overflow-x-auto">
          {loading ? (
            <TableSkeleton columns={7} rows={5} />
          ) : (
            <table className="min-w-full divide-y divide-zinc-100">
              <thead className="bg-zinc-50/50">
                <tr>
                  <th className="w-12 px-6 py-4">
                    <button
                      onClick={toggleSelectAll}
                      className="text-zinc-400 hover:text-zinc-900 transition-colors"
                    >
                      {selectedIds.length === refunds.length && refunds.length > 0 ? (
                        <CheckSquare className="w-5 h-5 text-zinc-600" />
                      ) : (
                        <Square className="w-5 h-5" />
                      )}
                    </button>
                  </th>
                  <th className="px-6 py-4 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                    ID / Ngày tạo
                  </th>
                  <th className="px-6 py-4 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                    Khách hàng
                  </th>
                  <th className="px-6 py-4 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                    Đơn hàng
                  </th>
                  <th className="px-6 py-4 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                    Lý do & Ảnh
                  </th>
                  <th className="px-6 py-4 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                    Số tiền
                  </th>
                  <th className="px-6 py-4 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                    Trạng thái
                  </th>
                  <th className="px-6 py-4 text-right text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                    Hành động
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-zinc-100">
                {refunds.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-center py-4 text-zinc-500">
                      Không có yêu cầu nào.
                    </td>
                  </tr>
                ) : (
                  refunds.map((refund) => (
                    <tr key={refund.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 w-12">
                        <button
                          onClick={() => toggleSelect(refund.id)}
                          className="text-zinc-300 hover:text-zinc-900 transition-colors"
                        >
                          {selectedIds.includes(refund.id) ? (
                            <CheckSquare className="w-5 h-5 text-zinc-600" />
                          ) : (
                            <Square className="w-5 h-5" />
                          )}
                        </button>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-zinc-500">
                        #{refund.id}
                        <div className="text-xs text-gray-400">
                          {formatDateTime(refund.created_at)}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-zinc-900">{refund.user_name}</div>
                        <div className="text-sm text-zinc-500">{refund.user_email}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-zinc-600">
                        <Link href={`/admin/orders/${refund.order_id}`} target="_blank">
                          #{refund.order_number}
                        </Link>
                      </td>
                      <td className="px-6 py-4">
                        <p className="text-sm text-zinc-900 line-clamp-2" title={refund.reason}>
                          {refund.reason}
                        </p>
                        <div className="flex gap-1 mt-1">
                          {(() => {
                            try {
                              const rawImages = refund.images;
                              const images = Array.isArray(rawImages)
                                ? rawImages
                                : JSON.parse(rawImages || '[]');

                              return images.map((img: any, idx: number) => {
                                const url = typeof img === 'string' ? img : img.url;
                                const type = typeof img === 'string' ? 'image' : img.type;
                                return (
                                  <a key={idx} href={url} target="_blank" rel="noopener noreferrer">
                                    <div className="relative w-8 h-8 rounded border overflow-hidden bg-gray-100 flex items-center justify-center">
                                      {type === 'video' ? (
                                        <Video className="w-4 h-4 text-zinc-500" />
                                      ) : (
                                        <Image
                                          src={url}
                                          alt="Evidence"
                                          fill
                                          className="object-cover"
                                        />
                                      )}
                                    </div>
                                  </a>
                                );
                              });
                            } catch {
                              return null;
                            }
                          })()}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-zinc-900">
                        {formatCurrency(refund.amount)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex flex-col gap-1 items-end">
                          {getStatusBadge(refund.status)}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right">
                        <div className="flex flex-col items-end gap-2">
                          <div className="flex items-center justify-end gap-2">
                            <HasPermission do="view:audit_logs">
                              <button
                                onClick={() => openLogs(refund.id, refund.order_number)}
                                className="p-2 bg-indigo-50 text-indigo-600 border border-indigo-100 rounded-lg hover:bg-indigo-100 hover:text-indigo-700 transition-colors"
                                title="Lịch sử"
                              >
                                <History className="w-4 h-4" />
                              </button>
                            </HasPermission>
                            <Link href={`/admin/refunds/${refund.id}`}>
                              <button
                                className="p-2 bg-sky-50 text-sky-600 border border-sky-100 rounded-lg hover:bg-sky-100 hover:text-sky-700 transition-colors"
                                title="Chi tiết"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                            </Link>
                          </div>

                          <div className="flex items-center justify-end gap-2">
                            {refund.status === 'pending' ? (
                              <>
                                <HasPermission do="write:refunds">
                                  <button
                                    disabled={processingId === refund.id}
                                    onClick={() => handleUpdateStatus(refund.id, 'approved')}
                                    className="p-2 bg-emerald-50 text-emerald-600 border border-emerald-100 rounded-lg hover:bg-emerald-100 hover:text-emerald-700 transition-colors disabled:opacity-50"
                                    title="Duyệt"
                                  >
                                    <Check className="w-4 h-4" />
                                  </button>
                                </HasPermission>
                                <HasPermission do="write:refunds">
                                  <button
                                    disabled={processingId === refund.id}
                                    onClick={() => handleUpdateStatus(refund.id, 'rejected')}
                                    className="p-2 bg-red-50 text-red-600 border border-red-100 rounded-lg hover:bg-red-100 hover:text-red-700 transition-colors disabled:opacity-50"
                                    title="Từ chối"
                                  >
                                    <XCircle className="w-4 h-4" />
                                  </button>
                                </HasPermission>
                              </>
                            ) : (
                              <span className="text-[10px] font-bold text-zinc-400 bg-zinc-50 px-2 py-1 rounded border border-zinc-100 uppercase italic">
                                Processed
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <AuditLogModal
        isOpen={logModal.isOpen}
        onClose={() => setLogModal({ ...logModal, isOpen: false })}
        entityType="refunds"
        entityId={logModal.refundId || ''}
        title={`Hoàn tiền đơn #${logModal.orderNumber}`}
      />
    </AdminLayout>
  );
}
