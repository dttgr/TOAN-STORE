'use client';

import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Switch } from '@/components/ui/Switch';
import { Shield, Download, Trash2, ClipboardList, Send } from 'lucide-react';

interface PrivacyTabProps {
  handleExportData: () => void;
  handleDeleteAccount: () => void;
  loading: boolean;
  dataPersistence: boolean;
  setDataPersistence: (val: boolean) => void;
  publicProfile: boolean;
  setPublicProfile: (val: boolean) => void;
  showAlert: (config: any) => void;
  onSave: () => void;
}

type DataRequestType = 'export' | 'delete' | 'modify';
type SubmittableDataRequestType = Exclude<DataRequestType, 'export'>;
type DataRequestStatus = 'pending' | 'processing' | 'completed' | 'rejected';

interface DataRequest {
  id: number;
  requestType: DataRequestType;
  status: DataRequestStatus;
  reason?: string | null;
  adminNotes?: string | null;
  completedAt?: string | null;
  createdAt?: string | null;
}

const requestTypeLabels: Record<DataRequestType, string> = {
  export: 'Xuất dữ liệu',
  delete: 'Xóa dữ liệu',
  modify: 'Chỉnh sửa dữ liệu',
};

const statusLabels: Record<DataRequestStatus, string> = {
  pending: 'Chờ xử lý',
  processing: 'Đang xử lý',
  completed: 'Hoàn tất',
  rejected: 'Từ chối',
};

export default function PrivacyTab({
  handleExportData,
  handleDeleteAccount,
  loading,
  dataPersistence,
  setDataPersistence,
  publicProfile,
  setPublicProfile,
  showAlert,
  onSave,
}: PrivacyTabProps) {
  const [dataRequests, setDataRequests] = useState<DataRequest[]>([]);
  const [loadingRequests, setLoadingRequests] = useState(true);
  const [requestType, setRequestType] = useState<SubmittableDataRequestType>('delete');
  const [requestReason, setRequestReason] = useState('');
  const [submittingRequest, setSubmittingRequest] = useState(false);

  const containerVariants = {
    hidden: { opacity: 0, y: 10 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.4,
        staggerChildren: 0.1,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, x: -10 },
    visible: { opacity: 1, x: 0 },
  };

  useEffect(() => {
    fetchDataRequests();
  }, []);

  const fetchDataRequests = async () => {
    setLoadingRequests(true);
    try {
      const response = await fetch('/api/account/data-requests');
      const data = await response.json();

      if (data.success) {
        setDataRequests(data.data || []);
      }
    } catch (error) {
      console.error('Error fetching data requests:', error);
    } finally {
      setLoadingRequests(false);
    }
  };

  const submitDataRequest = async () => {
    setSubmittingRequest(true);
    try {
      const response = await fetch('/api/account/data-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requestType,
          reason: requestReason,
        }),
      });
      const data = await response.json().catch(() => null);

      if (!response.ok || !data?.success) {
        showAlert({
          title: 'Không thể gửi yêu cầu',
          message: data?.error || data?.message || 'Vui lòng thử lại sau.',
          type: 'error',
        });
        return;
      }

      setRequestReason('');
      await fetchDataRequests();
      showAlert({
        title: 'Đã gửi yêu cầu',
        message: data.message || 'Admin sẽ xử lý yêu cầu của bạn trong thời gian sớm nhất.',
        type: 'success',
      });
    } catch (error) {
      console.error('Error submitting data request:', error);
      showAlert({
        title: 'Lỗi kết nối',
        message: 'Không thể gửi yêu cầu dữ liệu. Vui lòng thử lại sau.',
        type: 'error',
      });
    } finally {
      setSubmittingRequest(false);
    }
  };

  const getStatusClass = (value: DataRequestStatus) =>
    value === 'pending'
      ? 'bg-white text-gray-900 border-gray-300'
      : value === 'processing'
        ? 'bg-gray-100 text-gray-900 border-gray-400'
        : value === 'completed'
          ? 'bg-black text-white border-black'
          : 'bg-gray-900 text-white border-gray-900';

  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={containerVariants}
      className="max-w-2xl"
    >
      <h2 className="text-2xl font-bold mb-8">Quyền riêng tư</h2>

      <div className="space-y-6">
        {/* Data Visibility & Persistence */}
        <motion.div
          variants={itemVariants}
          className="group overflow-hidden bg-white border border-gray-100 rounded-3xl p-6 shadow-sm hover:shadow-md transition-shadow"
        >
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2.5 bg-gray-50 rounded-xl text-black group-hover:bg-black group-hover:text-white transition-colors">
              <Shield size={20} />
            </div>
            <h3 className="text-lg font-bold">Tùy chọn hiển thị & Dữ liệu</h3>
          </div>

          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-semibold text-gray-900">Cá nhân hóa trải nghiệm</p>
                <p className="text-sm text-gray-500">
                  Cho phép sử dụng dữ liệu để gợi ý sản phẩm phù hợp
                </p>
              </div>
              <Switch checked={dataPersistence} onChange={setDataPersistence} />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <p className="font-semibold text-gray-900">Tài khoản công khai</p>
                <p className="text-sm text-gray-500">Cho phép người khác tìm thấy hồ sơ của bạn</p>
              </div>
              <Switch checked={publicProfile} onChange={setPublicProfile} />
            </div>
          </div>

          <div className="pt-6 flex justify-end border-t border-gray-50 mt-6">
            <button
              onClick={onSave}
              disabled={loading}
              className="px-8 py-3 bg-black text-white rounded-full font-bold hover:bg-gray-800 transition-all active:scale-95 disabled:bg-gray-400 shadow-md"
            >
              {loading ? 'Đang lưu...' : 'Lưu thay đổi'}
            </button>
          </div>
        </motion.div>

        {/* Personal Data Export */}
        <motion.div
          variants={itemVariants}
          className="group overflow-hidden bg-white border border-gray-100 rounded-3xl p-6 shadow-sm hover:shadow-md transition-shadow"
        >
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2.5 bg-gray-50 rounded-xl text-black group-hover:bg-black group-hover:text-white transition-colors">
              <Download size={20} />
            </div>
            <h3 className="text-lg font-bold">Dữ liệu cá nhân</h3>
          </div>

          <p className="text-sm text-gray-500 mb-6">
            Tải xuống toàn bộ thông tin cá nhân của bạn theo tiêu chuẩn GDPR. Tệp sẽ ở định dạng
            JSON.
          </p>

          <button
            onClick={handleExportData}
            disabled={loading}
            className="w-full sm:w-auto px-6 py-4 border-2 border-black rounded-full font-bold hover:bg-black hover:text-white transition-all disabled:border-gray-200 disabled:text-gray-400 active:scale-95"
          >
            {loading ? 'Đang chuẩn bị...' : 'Xuất dữ liệu cá nhân (JSON)'}
          </button>
        </motion.div>

        {/* Data Requests */}
        <motion.div
          variants={itemVariants}
          className="group overflow-hidden bg-white border border-gray-100 rounded-3xl p-6 shadow-sm hover:shadow-md transition-shadow"
        >
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2.5 bg-gray-50 rounded-xl text-black group-hover:bg-black group-hover:text-white transition-colors">
              <ClipboardList size={20} />
            </div>
            <h3 className="text-lg font-bold">Yêu cầu dữ liệu cần admin xử lý</h3>
          </div>
          <p className="text-sm text-gray-500 mb-4">
            Xuất dữ liệu đã có nút tự tải ở phía trên. Khu vực này chỉ dùng cho yêu cầu cần admin
            can thiệp như xóa hoặc chỉnh sửa dữ liệu.
          </p>

          <div className="space-y-4">
            <select
              value={requestType}
              onChange={(e) => setRequestType(e.target.value as SubmittableDataRequestType)}
              className="w-full px-4 py-3 border border-gray-200 rounded-2xl bg-white font-semibold focus:ring-2 focus:ring-black focus:border-transparent"
            >
              <option value="delete">Xóa dữ liệu</option>
              <option value="modify">Chỉnh sửa dữ liệu</option>
            </select>

            <textarea
              value={requestReason}
              onChange={(e) => setRequestReason(e.target.value)}
              maxLength={1000}
              rows={4}
              placeholder="Lý do hoặc nội dung cần admin xử lý..."
              className="w-full px-4 py-3 border border-gray-200 rounded-2xl resize-none focus:ring-2 focus:ring-black focus:border-transparent"
            />

            <button
              onClick={submitDataRequest}
              disabled={submittingRequest}
              className="w-full sm:w-auto px-6 py-4 bg-black text-white rounded-full font-bold hover:bg-gray-800 transition-all disabled:bg-gray-400 active:scale-95 inline-flex items-center justify-center gap-2"
            >
              <Send className="w-4 h-4" />
              {submittingRequest ? 'Đang gửi...' : 'Gửi yêu cầu'}
            </button>
          </div>

          <div className="mt-6 border-t border-gray-50 pt-5">
            <p className="text-sm font-bold text-gray-900 mb-3">Yêu cầu gần đây</p>
            {loadingRequests ? (
              <div className="text-sm text-gray-500">Đang tải...</div>
            ) : dataRequests.length === 0 ? (
              <div className="text-sm text-gray-500">Chưa có yêu cầu nào.</div>
            ) : (
              <div className="space-y-3">
                {dataRequests.slice(0, 5).map((request) => (
                  <div
                    key={request.id}
                    className="rounded-2xl border border-gray-100 bg-gray-50 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-sm">
                        {requestTypeLabels[request.requestType]}
                      </span>
                      <span
                        className={`px-2.5 py-1 border rounded-lg text-xs font-bold ${getStatusClass(request.status)}`}
                      >
                        {statusLabels[request.status]}
                      </span>
                    </div>
                    {request.reason && (
                      <p className="mt-2 text-sm text-gray-600 line-clamp-2">{request.reason}</p>
                    )}
                    {request.adminNotes && (
                      <p className="mt-2 text-sm text-gray-700">
                        <span className="font-semibold">Phản hồi admin:</span> {request.adminNotes}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </motion.div>

        {/* Data Deletion */}
        <motion.div
          variants={itemVariants}
          className="group overflow-hidden bg-white border border-gray-100 rounded-3xl p-6 shadow-sm hover:shadow-md transition-shadow"
        >
          <div className="flex items-center gap-3 mb-4 text-black">
            <div className="p-2.5 bg-gray-50 rounded-xl group-hover:bg-black group-hover:text-white transition-colors">
              <Trash2 size={20} />
            </div>
            <h3 className="text-lg font-bold">Xóa tài khoản</h3>
          </div>

          <p className="text-sm text-gray-500 mb-6 font-medium">
            Lưu ý: Hành động này sẽ xóa vĩnh viễn tài khoản và toàn bộ lịch sử mua hàng của bạn.
            Không thể hoàn tác.
          </p>

          <button
            onClick={() => {
              showAlert({
                title: 'Xác nhận xóa tài khoản',
                message:
                  'Bạn có chắc chắn muốn xóa tài khoản vĩnh viễn không? Toàn bộ dữ liệu của bạn sẽ bị gỡ bỏ khỏi hệ thống.',
                confirmText: 'Xác nhận xóa',
                cancelText: 'Hủy',
                danger: true,
                onConfirm: () => handleDeleteAccount(),
              });
            }}
            className="w-full sm:w-auto px-6 py-4 bg-red-600 text-white rounded-full font-bold hover:bg-red-700 transition-all active:scale-95 flex items-center justify-center gap-2 shadow-md shadow-red-100 hover:shadow-lg"
          >
            <span>Xóa tài khoản vĩnh viễn</span>
          </button>
        </motion.div>
      </div>
    </motion.div>
  );
}
