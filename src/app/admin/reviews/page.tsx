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
  XCircle,
  Trash2,
  Eye,
  MessageSquare,
  Package,
  Check,
  Sparkles,
  Loader2,
  RefreshCw,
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
  const [refreshing, setRefreshing] = useState(false);
  const [statusFilter, setStatusFilter] = useState('pending');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [replyingTo, setReplyingTo] = useState<number | null>(null);
  const [replyText, setReplyText] = useState('');

  // AI States
  const [generatingReplyId, setGeneratingReplyId] = useState<number | null>(null);
  const [loadingSummary, setLoadingSummary] = useState(false);
  const [summaryText, setSummaryText] = useState('');
  const [isSummaryModalOpen, setIsSummaryModalOpen] = useState(false);
  const [summaryProductName, setSummaryProductName] = useState('');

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
  }, [page, statusFilter]); // eslint-disable-line react-hooks/exhaustive-deps

  const fetchReviews = async () => {
    setLoading(true);
    setRefreshing(true);
    try {
      const params = new URLSearchParams({
        status: statusFilter,
        page: page.toString(),
        limit: '20',
      });

      const response = await fetch(`/api/reviews?${params}`, { cache: 'no-store' });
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
      setRefreshing(false);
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
      console.error('Error updating review:', error);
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
      console.error('Error deleting review:', error);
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
      console.error('Error submitting reply:', error);
      toast.error('Lỗi khi gửi phản hồi');
    }
  };

  const handleAiSuggestReply = async (reviewId: number, rating: number, comment: string) => {
    try {
      setGeneratingReplyId(reviewId);
      const response = await fetch('/api/admin/ai/suggest-reply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rating, comment }),
      });
      const data = await response.json();
      if (data.success) {
        setReplyText(data.data.suggestedReply);
        toast.success('Đã gợi ý phản hồi bằng AI');
      } else {
        toast.error('Không thể lấy gợi ý từ AI');
      }
    } catch (error) {
      console.error('Error suggesting reply:', error);
      toast.error('Lỗi kết nối AI');
    } finally {
      setGeneratingReplyId(null);
    }
  };

  const handleFetchSummary = async (productId: number, productName: string) => {
    try {
      setLoadingSummary(true);
      setSummaryProductName(productName);
      setIsSummaryModalOpen(true);
      setSummaryText('');

      const response = await fetch(`/api/admin/ai/summarize-reviews?productId=${productId}`);
      const data = await response.json();
      if (data.success) {
        setSummaryText(data.data.summary);
      } else {
        setSummaryText('Không thể tải tóm tắt đánh giá từ AI.');
      }
    } catch (error) {
      console.error('Error fetching summary:', error);
      setSummaryText('Lỗi kết nối với máy chủ AI.');
    } finally {
      setLoadingSummary(false);
    }
  };

  const renderStars = (rating: number) => {
    return (
      <div className="flex text-zinc-400">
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
            <div className="flex items-center gap-3">
              <h1 className="text-3xl font-black text-zinc-900 tracking-tight">Reviews</h1>
              <button
                onClick={() => fetchReviews()}
                disabled={refreshing}
                className="flex items-center gap-2 px-4 py-2 bg-zinc-900 hover:bg-zinc-700 text-white rounded-xl transition-all font-semibold text-sm disabled:opacity-50"
              >
                <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
                Làm mới
              </button>
            </div>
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
                                    ? 'bg-zinc-50 text-zinc-700 border-zinc-100'
                                    : review.status === 'rejected'
                                      ? 'bg-zinc-50 text-zinc-700 border-zinc-100'
                                      : 'bg-zinc-50 text-zinc-700 border-zinc-100'
                                }`}
                              >
                                {review.status}
                              </span>

                              <HasPermission do="view:audit_logs">
                                <button
                                  onClick={() => openLogs(review.id, review.user_name)}
                                  className="p-2 bg-indigo-50 text-indigo-600 border border-indigo-100 rounded-lg hover:bg-indigo-100 hover:text-indigo-700 transition-colors"
                                  title="Lịch sử"
                                >
                                  <History className="w-4 h-4" />
                                </button>
                              </HasPermission>

                              <Link
                                href={`/admin/products`}
                                className="p-2 bg-purple-50 text-purple-600 border border-purple-100 rounded-lg hover:bg-purple-100 hover:text-purple-700 transition-colors"
                                title="Sản phẩm"
                              >
                                <Package className="w-4 h-4" />
                              </Link>

                              <button
                                onClick={() =>
                                  handleFetchSummary(review.product_id, review.product_name)
                                }
                                className="p-2 bg-amber-50 text-amber-600 border border-amber-100 rounded-lg hover:bg-amber-100 hover:text-amber-700 transition-colors"
                                title="Tóm tắt đánh giá bằng AI"
                              >
                                <Sparkles className="w-4 h-4 text-amber-500" />
                              </button>
                            </div>

                            {/* Row 2: Approve, Reject, Delete */}
                            <div className="flex items-center justify-end gap-2">
                              <HasPermission do="write:reviews">
                                <button
                                  onClick={() => updateReviewStatus(review.id, 'approved')}
                                  className="p-2 bg-emerald-50 text-emerald-600 border border-emerald-100 rounded-lg hover:bg-emerald-100 hover:text-emerald-700 transition-colors"
                                  disabled={review.status === 'approved'}
                                  title="Duyệt"
                                >
                                  <Check className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={() => updateReviewStatus(review.id, 'rejected')}
                                  className="p-2 bg-rose-50 text-rose-600 border border-rose-100 rounded-lg hover:bg-rose-100 hover:text-rose-700 transition-colors"
                                  disabled={review.status === 'rejected'}
                                  title="Từ chối"
                                >
                                  <XCircle className="w-4 h-4" />
                                </button>
                              </HasPermission>

                              <HasPermission do="delete:reviews">
                                <button
                                  onClick={() => deleteReview(review.id)}
                                  className="p-2 bg-red-50 text-red-600 border border-red-100 rounded-lg hover:bg-red-100 hover:text-red-700 transition-colors"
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
                                  className="p-2 bg-blue-50 text-blue-600 border border-blue-100 rounded-lg hover:bg-blue-100 hover:text-blue-700 transition-colors shadow-sm"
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
                                type="button"
                                disabled={generatingReplyId === review.id}
                                onClick={() =>
                                  handleAiSuggestReply(review.id, review.rating, review.comment)
                                }
                                className="px-6 py-2 bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-bold rounded-xl transition-all uppercase border border-zinc-700 flex items-center gap-1.5"
                              >
                                {generatingReplyId === review.id ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <Sparkles className="w-3.5 h-3.5 text-white" />
                                )}
                                Gợi ý bằng AI 🤖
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

      {/* AI Reviews Summary Modal */}
      {isSummaryModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black bg-opacity-50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl overflow-hidden max-h-[85vh] flex flex-col">
            {/* Header */}
            <div className="p-6 border-b flex justify-between items-center bg-zinc-50">
              <div>
                <h3 className="text-lg font-bold text-zinc-900 flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-zinc-900" />
                  Tóm tắt Đánh giá bằng AI Gemini
                </h3>
                <p className="text-xs text-zinc-500 mt-1">
                  Sản phẩm: <span className="font-bold text-black">{summaryProductName}</span>
                </p>
              </div>
              <button
                onClick={() => setIsSummaryModalOpen(false)}
                className="text-zinc-400 hover:text-zinc-600 transition-colors text-2xl"
              >
                &times;
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-6 bg-zinc-50/50">
              {loadingSummary ? (
                <div className="flex flex-col justify-center items-center h-48 gap-3">
                  <Loader2 className="animate-spin text-black w-8 h-8" />
                  <span className="text-sm text-zinc-500 font-medium">
                    AI đang đọc và tổng hợp đánh giá...
                  </span>
                </div>
              ) : (
                <div className="bg-white p-6 rounded-2xl border border-zinc-200 shadow-sm leading-relaxed text-sm text-zinc-700 whitespace-pre-wrap">
                  {summaryText}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="p-4 border-t bg-zinc-50 text-right">
              <button
                onClick={() => setIsSummaryModalOpen(false)}
                className="px-6 py-2 bg-black text-white rounded-xl hover:bg-zinc-800 transition-colors font-bold text-xs uppercase"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
