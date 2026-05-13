'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import AdminLayout from '@/components/admin/AdminLayout';
import { formatDate } from '@/lib/utils/date-utils';
import { HasPermission } from '@/contexts/AdminAuthContext';
import AuditLogModal from '@/components/admin/AuditLogModal';
import {
  History,
  Star,
  CheckCircle,
  XCircle,
  Trash2,
  Eye,
  Plus,
  MessageSquare,
  Package,
  Check,
} from 'lucide-react';
import { toast } from 'react-hot-toast';

interface Review {
  id: number;
  product_id: number;
  product_name: string;
  product_image: string;
  user_id: number;
  user_name: string;
  rating: number;
  title: string;
  comment: string;
  admin_reply?: string;
  status: string;
  created_at: string;
  media?: {
    id: number;
    media_url: string;
    media_type: 'image' | 'video';
  }[];
}

export default function AdminReviewsPage() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('pending');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [replyingTo, setReplyingTo] = useState<number | null>(null);
  const [replyText, setReplyText] = useState('');

  // Audit Log State
  const [logModal, setLogModal] = useState<{
    isOpen: boolean;
    reviewId: number | null;
    reviewerName: string;
  }>({
    isOpen: false,
    reviewId: null,
    reviewerName: '',
  });

  const openLogs = (id: number, name: string) => {
    setLogModal({ isOpen: true, reviewId: id, reviewerName: name });
  };

  useEffect(() => {
    fetchReviews();
  }, [page, statusFilter]);

  const fetchReviews = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        status: statusFilter,
        page: page.toString(),
        limit: '20',
      });

      const response = await fetch(`/api/reviews?${params}`);
      const data = await response.json();

      if (data.success) {
        setReviews(data.data || data.reviews || []);
        const totalCount = data.pagination?.total || data.total || 0;
        setTotalPages(Math.ceil(totalCount / 20));
        setTotal(totalCount);
      }
    } catch (error) {
      console.error('Error fetching reviews:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateReviewStatus = async (reviewId: number, newStatus: string) => {
    try {
      const response = await fetch('/api/reviews', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: reviewId, status: newStatus }),
      });

      if (response.ok) {
        toast.success(`Đã ${newStatus === 'approved' ? 'duyệt' : 'từ chối'} đánh giá`);
        fetchReviews();
      }
    } catch (error) {
      toast.error('Lỗi khi cập nhật trạng thái');
    }
  };

  const deleteReview = async (reviewId: number) => {
    if (!confirm('Bạn có chắc muốn xóa đánh giá này?')) return;

    try {
      const response = await fetch(`/api/reviews?id=${reviewId}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        toast.success('Đã xóa đánh giá');
        fetchReviews();
      }
    } catch (error) {
      toast.error('Lỗi khi xóa đánh giá');
    }
  };

  const submitReply = async (reviewId: number) => {
    if (!replyText.trim()) return;

    try {
      const response = await fetch(`/api/admin/reviews/${reviewId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ admin_reply: replyText }),
      });

      if (response.ok) {
        toast.success('Đã gửi phản hồi');
        setReplyingTo(null);
        setReplyText('');
        fetchReviews();
      }
    } catch (error) {
      toast.error('Lỗi khi gửi phản hồi');
    }
  };

  const renderStars = (rating: number) => {
    return (
      <div className="flex text-yellow-400">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`w-3 h-3 ${star <= rating ? 'fill-current' : 'text-gray-300'}`}
          />
        ))}
      </div>
    );
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex justify-between items-end">
          <div>
            <h1 className="text-3xl font-black text-zinc-900 tracking-tight">Reviews</h1>
            <p className="mt-1 text-sm font-medium text-zinc-500">Moderate product reviews</p>
          </div>
          <div className="text-sm font-bold bg-zinc-100 text-zinc-900 px-4 py-2 rounded-xl shadow-sm border border-zinc-200">
            Total: <span className="text-lg ml-1">{total}</span>
          </div>
        </div>

        {/* Filter */}
        <div className="bg-white rounded-3xl shadow-sm border border-zinc-100 p-8">
          <div className="flex items-center gap-4">
            <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest px-1">
              Filter by status:
            </span>
            <div className="flex gap-2">
              {['pending', 'approved', 'rejected'].map((status) => (
                <button
                  key={status}
                  onClick={() => {
                    setStatusFilter(status);
                    setPage(1);
                  }}
                  className={`px-6 py-2 rounded-xl text-sm font-bold transition-all ${
                    statusFilter === status
                      ? 'bg-black text-white shadow-lg'
                      : 'bg-zinc-50 text-zinc-500 hover:bg-zinc-100 border border-zinc-100'
                  }`}
                >
                  {status.charAt(0).toUpperCase() + status.slice(1)}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Reviews List */}
        <div className="bg-white rounded-3xl shadow-sm border border-zinc-100 overflow-hidden">
          {loading ? (
            <div className="p-20 flex justify-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-black" />
            </div>
          ) : (
            <div className="divide-y divide-zinc-100">
              {reviews.length === 0 ? (
                <div className="p-20 text-center text-zinc-500 font-medium italic">
                  No {statusFilter} reviews found
                </div>
              ) : (
                reviews.map((review) => (
                  <div key={review.id} className="p-8 hover:bg-zinc-50/50 transition-colors">
                    <div className="flex items-start gap-6">
                      {/* Product Image */}
                      <div className="w-24 h-24 relative flex-shrink-0">
                        <img
                          src={review.product_image || '/placeholder.png'}
                          alt={review.product_name}
                          className="w-full h-full object-cover rounded-2xl border border-zinc-100 shadow-sm"
                        />
                      </div>

                      {/* Review Content */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <h3 className="text-lg font-black text-zinc-900 truncate">
                              {review.product_name}
                            </h3>
                            <div className="flex items-center gap-2 mt-1">
                              <span className="text-xs font-bold text-zinc-400">
                                By {review.user_name}
                              </span>
                              <span className="w-1 h-1 bg-zinc-300 rounded-full" />
                              <span className="text-xs font-medium text-zinc-400">
                                {formatDate(review.created_at)}
                              </span>
                            </div>
                            <div className="mt-2">{renderStars(review.rating)}</div>
                          </div>

                          <div className="flex flex-col items-end gap-2">
                            {/* Row 1: Status, History, Web */}
                            <div className="flex items-center justify-end gap-2">
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 border rounded-md uppercase tracking-widest ${
                                  review.status === 'approved'
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-100'
                                    : review.status === 'rejected'
                                      ? 'bg-red-50 text-red-700 border-red-100'
                                      : 'bg-amber-50 text-amber-700 border-amber-100'
                                }`}
                              >
                                {review.status}
                              </span>

                              <HasPermission do="view:audit_logs">
                                <button
                                  onClick={() => openLogs(review.id, review.user_name)}
                                  className="p-2 bg-zinc-50 text-zinc-500 border border-zinc-100 rounded-lg hover:bg-zinc-200 transition-colors"
                                  title="Lịch sử"
                                >
                                  <History className="w-4 h-4" />
                                </button>
                              </HasPermission>

                              <Link
                                href={`/admin/products`}
                                className="p-2 bg-zinc-50 text-zinc-500 border border-zinc-100 rounded-lg hover:bg-zinc-200 transition-colors"
                                title="Sản phẩm"
                              >
                                <Package className="w-4 h-4" />
                              </Link>
                            </div>

                            {/* Row 2: Approve, Reject, Delete */}
                            <div className="flex items-center justify-end gap-2">
                              <HasPermission do="write:reviews">
                                <button
                                  onClick={() => updateReviewStatus(review.id, 'approved')}
                                  className="p-2 bg-emerald-50 text-emerald-600 border border-emerald-100 rounded-lg hover:bg-emerald-100 transition-colors disabled:opacity-50"
                                  disabled={review.status === 'approved'}
                                  title="Duyệt"
                                >
                                  <Check className="w-4 h-4" />
                                </button>
                              </HasPermission>

                              <HasPermission do="write:reviews">
                                <button
                                  onClick={() => updateReviewStatus(review.id, 'rejected')}
                                  className="p-2 bg-amber-50 text-amber-600 border-amber-100 rounded-lg hover:bg-amber-100 transition-colors disabled:opacity-50"
                                  disabled={review.status === 'rejected'}
                                  title="Từ chối"
                                >
                                  <XCircle className="w-4 h-4" />
                                </button>
                              </HasPermission>

                              <HasPermission do="delete:reviews">
                                <button
                                  onClick={() => deleteReview(review.id)}
                                  className="p-2 bg-red-50 text-red-500 border border-red-100 rounded-lg hover:bg-red-100 transition-colors"
                                  title="Xóa"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </HasPermission>
                            </div>

                            {/* Reply Button Row */}
                            <div className="flex items-center justify-end gap-2">
                              <HasPermission do="write:reviews">
                                <button
                                  onClick={() => {
                                    setReplyingTo(replyingTo === review.id ? null : review.id);
                                    setReplyText(review.admin_reply || '');
                                  }}
                                  className="p-2 bg-zinc-900 text-white border border-black rounded-lg hover:bg-zinc-800 transition-colors shadow-sm"
                                  title={review.admin_reply ? 'Sửa phản hồi' : 'Phản hồi'}
                                >
                                  <MessageSquare className="w-4 h-4" />
                                </button>
                              </HasPermission>
                            </div>
                          </div>
                        </div>

                        {review.title && (
                          <h4 className="mt-4 font-black text-zinc-900">{review.title}</h4>
                        )}

                        <p className="mt-2 text-zinc-600 text-sm leading-relaxed">
                          {review.comment}
                        </p>

                        {/* Review Media */}
                        {review.media && review.media.length > 0 && (
                          <div className="flex gap-3 mt-4 overflow-x-auto pb-2">
                            {review.media.map((item) => (
                              <div
                                key={item.id}
                                className="relative w-24 h-24 flex-shrink-0 rounded-2xl overflow-hidden bg-zinc-100 border border-zinc-200"
                              >
                                {item.media_type === 'image' ? (
                                  <img
                                    src={item.media_url}
                                    alt="Review"
                                    className="w-full h-full object-cover cursor-pointer hover:scale-110 transition-transform duration-500"
                                    onClick={() => window.open(item.media_url, '_blank')}
                                  />
                                ) : (
                                  <video
                                    src={item.media_url}
                                    className="w-full h-full object-cover cursor-pointer"
                                    onClick={() => window.open(item.media_url, '_blank')}
                                  />
                                )}
                              </div>
                            ))}
                          </div>
                        )}

                        {review.admin_reply && replyingTo !== review.id && (
                          <div className="mt-4 p-4 bg-zinc-50 rounded-2xl border border-zinc-200 relative">
                            <div className="absolute -top-2 left-4 px-2 bg-zinc-50 text-[9px] font-black uppercase text-zinc-400">
                              Admin Response
                            </div>
                            <p className="text-sm text-zinc-700 leading-relaxed italic">
                              "{review.admin_reply}"
                            </p>
                          </div>
                        )}

                        {/* Reply Form */}
                        {replyingTo === review.id && (
                          <div className="mt-4 p-6 bg-zinc-900 rounded-3xl border border-black shadow-xl animate-in slide-in-from-top-2 duration-300">
                            <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-3">
                              Write your response:
                            </label>
                            <textarea
                              value={replyText}
                              onChange={(e) => setReplyText(e.target.value)}
                              placeholder="Type your response here..."
                              className="w-full px-5 py-4 bg-zinc-800 border border-zinc-700 text-white rounded-2xl text-sm focus:ring-2 focus:ring-zinc-600 outline-none transition-all placeholder:text-zinc-500"
                              rows={3}
                            />
                            <div className="flex items-center gap-3 mt-4">
                              <button
                                onClick={() => submitReply(review.id)}
                                className="px-6 py-2 bg-white text-black text-xs font-bold rounded-xl hover:bg-zinc-200 transition-all uppercase"
                              >
                                Send Response
                              </button>
                              <button
                                onClick={() => {
                                  setReplyingTo(null);
                                  setReplyText('');
                                }}
                                className="px-6 py-2 bg-zinc-800 text-zinc-400 text-xs font-bold rounded-xl hover:bg-zinc-700 transition-all uppercase border border-zinc-700"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* Pagination */}
          {!loading && totalPages > 1 && (
            <div className="px-8 py-6 bg-zinc-50/50 border-t border-zinc-100 flex items-center justify-between">
              <button
                onClick={() => setPage(page - 1)}
                disabled={page === 1}
                className="px-6 py-2.5 bg-white border border-zinc-200 text-zinc-900 rounded-xl hover:bg-zinc-50 font-bold text-sm transition-all disabled:opacity-50 shadow-sm"
              >
                Previous
              </button>
              <span className="text-sm font-black text-zinc-900 uppercase tracking-widest">
                Page {page} / {totalPages}
              </span>
              <button
                onClick={() => setPage(page + 1)}
                disabled={page === totalPages}
                className="px-6 py-2.5 bg-white border border-zinc-200 text-zinc-900 rounded-xl hover:bg-zinc-50 font-bold text-sm transition-all disabled:opacity-50 shadow-sm"
              >
                Next
              </button>
            </div>
          )}
        </div>
      </div>

      <AuditLogModal
        isOpen={logModal.isOpen}
        onClose={() => setLogModal({ ...logModal, isOpen: false })}
        entityType="reviews"
        entityId={logModal.reviewId || ''}
        title={`Review by: ${logModal.reviewerName}`}
      />
    </AdminLayout>
  );
}
