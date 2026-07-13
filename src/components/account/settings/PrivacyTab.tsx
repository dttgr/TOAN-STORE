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
  currentLang?: string;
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
  currentLang = 'vi',
}: PrivacyTabProps) {
  const [dataRequests, setDataRequests] = useState<DataRequest[]>([]);
  const [loadingRequests, setLoadingRequests] = useState(true);
  const [requestType, setRequestType] = useState<SubmittableDataRequestType>('delete');
  const [requestReason, setRequestReason] = useState('');
  const [submittingRequest, setSubmittingRequest] = useState(false);

  const isEn = currentLang === 'en';

  const requestTypeLabels: Record<DataRequestType, string> = {
    export: isEn ? 'Export data' : 'Xuất dữ liệu',
    delete: isEn ? 'Delete data' : 'Xóa dữ liệu',
    modify: isEn ? 'Modify data' : 'Chỉnh sửa dữ liệu',
  };

  const statusLabels: Record<DataRequestStatus, string> = {
    pending: isEn ? 'Pending' : 'Chờ xử lý',
    processing: isEn ? 'Processing' : 'Đang xử lý',
    completed: isEn ? 'Completed' : 'Hoàn tất',
    rejected: isEn ? 'Rejected' : 'Từ chối',
  };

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
          title: isEn ? 'Failed to submit request' : 'Không thể gửi yêu cầu',
          message:
            data?.error ||
            data?.message ||
            (isEn ? 'Please try again later.' : 'Vui lòng thử lại sau.'),
          type: 'error',
        });
        return;
      }

      setRequestReason('');
      await fetchDataRequests();
      showAlert({
        title: isEn ? 'Request submitted' : 'Đã gửi yêu cầu',
        message:
          data.message ||
          (isEn
            ? 'The admin will process your request as soon as possible.'
            : 'Admin sẽ xử lý yêu cầu của bạn trong thời gian sớm nhất.'),
        type: 'success',
      });
    } catch (error) {
      console.error('Error submitting data request:', error);
      showAlert({
        title: isEn ? 'Connection error' : 'Lỗi kết nối',
        message: isEn
          ? 'Failed to submit data request. Please try again later.'
          : 'Không thể gửi yêu cầu dữ liệu. Vui lòng thử lại sau.',
        type: 'error',
      });
    } finally {
      setSubmittingRequest(false);
    }
  };

  const getStatusClass = (value: DataRequestStatus) =>
    value === 'pending'
      ? 'bg-white text-gray-900 border-gray-300 dark:bg-zinc-900 dark:text-white dark:border-zinc-700'
      : value === 'processing'
        ? 'bg-gray-100 text-gray-900 border-gray-400 dark:bg-zinc-800 dark:text-white dark:border-zinc-600'
        : value === 'completed'
          ? 'bg-black text-white border-black dark:bg-white dark:text-black dark:border-white'
          : 'bg-gray-900 text-white border-gray-900 dark:bg-zinc-950 dark:text-zinc-300 dark:border-zinc-950';

  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={containerVariants}
      className="max-w-2xl text-black dark:text-white"
    >
      <h2 className="text-2xl font-bold mb-8">{isEn ? 'Privacy' : 'Quyền riêng tư'}</h2>

      <div className="space-y-6">
        {/* Data Visibility & Persistence */}
        <motion.div
          variants={itemVariants}
          className="group overflow-hidden bg-white border border-gray-100 rounded-3xl p-6 shadow-sm hover:shadow-md transition-shadow dark:bg-black dark:border-zinc-800"
        >
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2.5 bg-gray-50 rounded-xl text-black group-hover:bg-black group-hover:text-white transition-colors dark:bg-zinc-900 dark:text-white dark:group-hover:bg-white dark:group-hover:text-black">
              <Shield size={20} />
            </div>
            <h3 className="text-lg font-bold">
              {isEn ? 'Visibility & Data Preferences' : 'Tùy chọn hiển thị & Dữ liệu'}
            </h3>
          </div>

          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-semibold text-gray-900 dark:text-white">
                  {isEn ? 'Personalize experience' : 'Cá nhân hóa trải nghiệm'}
                </p>
                <p className="text-sm text-gray-500 dark:text-zinc-400">
                  {isEn
                    ? 'Allow using data to recommend suitable products'
                    : 'Cho phép sử dụng dữ liệu để gợi ý sản phẩm phù hợp'}
                </p>
              </div>
              <Switch checked={dataPersistence} onChange={setDataPersistence} />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <p className="font-semibold text-gray-900 dark:text-white">
                  {isEn ? 'Public account' : 'Tài khoản công khai'}
                </p>
                <p className="text-sm text-gray-500 dark:text-zinc-400">
                  {isEn
                    ? 'Allow others to find your profile'
                    : 'Cho phép người khác tìm thấy hồ sơ của bạn'}
                </p>
              </div>
              <Switch checked={publicProfile} onChange={setPublicProfile} />
            </div>
          </div>

          <div className="pt-6 flex justify-end border-t border-gray-50 dark:border-zinc-800 mt-6">
            <button
              onClick={onSave}
              disabled={loading}
              className="px-8 py-3 bg-black text-white rounded-full font-bold hover:bg-gray-800 transition-all active:scale-95 disabled:bg-gray-400 shadow-md dark:bg-white dark:text-black dark:hover:bg-zinc-200"
            >
              {loading
                ? isEn
                  ? 'Saving...'
                  : 'Đang lưu...'
                : isEn
                  ? 'Save changes'
                  : 'Lưu thay đổi'}
            </button>
          </div>
        </motion.div>

        {/* Personal Data Export */}
        <motion.div
          variants={itemVariants}
          className="group overflow-hidden bg-white border border-gray-100 rounded-3xl p-6 shadow-sm hover:shadow-md transition-shadow dark:bg-black dark:border-zinc-800"
        >
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2.5 bg-gray-50 rounded-xl text-black group-hover:bg-black group-hover:text-white transition-colors dark:bg-zinc-900 dark:text-white dark:group-hover:bg-white dark:group-hover:text-black">
              <Download size={20} />
            </div>
            <h3 className="text-lg font-bold">{isEn ? 'Personal Data' : 'Dữ liệu cá nhân'}</h3>
          </div>

          <p className="text-sm text-gray-500 mb-6">
            {isEn
              ? 'Download all your personal information in accordance with GDPR standard. The file will be in JSON format.'
              : 'Tải xuống toàn bộ thông tin cá nhân của bạn theo tiêu chuẩn GDPR. Tệp sẽ ở định dạng JSON.'}
          </p>

          <button
            onClick={handleExportData}
            disabled={loading}
            className="w-full sm:w-auto px-6 py-4 border-2 border-black rounded-full font-bold hover:bg-black hover:text-white transition-all disabled:border-gray-200 disabled:text-gray-400 active:scale-95 dark:border-white dark:hover:bg-white dark:hover:text-black"
          >
            {loading
              ? isEn
                ? 'Preparing...'
                : 'Đang chuẩn bị...'
              : isEn
                ? 'Export personal data (JSON)'
                : 'Xuất dữ liệu cá nhân (JSON)'}
          </button>
        </motion.div>

        {/* Data Requests */}
        <motion.div
          variants={itemVariants}
          className="group overflow-hidden bg-white border border-gray-100 rounded-3xl p-6 shadow-sm hover:shadow-md transition-shadow dark:bg-black dark:border-zinc-800"
        >
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2.5 bg-gray-50 rounded-xl text-black group-hover:bg-black group-hover:text-white transition-colors dark:bg-zinc-900 dark:text-white dark:group-hover:bg-white dark:group-hover:text-black">
              <ClipboardList size={20} />
            </div>
            <h3 className="text-lg font-bold">
              {isEn
                ? 'Data requests requiring admin processing'
                : 'Yêu cầu dữ liệu cần admin xử lý'}
            </h3>
          </div>
          <p className="text-sm text-gray-500 mb-4">
            {isEn
              ? 'For data exporting, use the button above. This section is only for requests requiring admin intervention, such as deleting or modifying data.'
              : 'Xuất dữ liệu đã có nút tự tải ở phía trên. Khu vực này chỉ dùng cho yêu cầu cần admin can thiệp như xóa hoặc chỉnh sửa dữ liệu.'}
          </p>

          <div className="space-y-4">
            <select
              value={requestType}
              onChange={(e) => setRequestType(e.target.value as SubmittableDataRequestType)}
              className="w-full px-4 py-3 border border-gray-200 rounded-2xl bg-white font-semibold focus:ring-2 focus:ring-black focus:border-transparent dark:bg-zinc-900 dark:border-zinc-800 dark:focus:ring-white text-black dark:text-white"
            >
              <option value="delete">{isEn ? 'Delete data' : 'Xóa dữ liệu'}</option>
              <option value="modify">{isEn ? 'Modify data' : 'Chỉnh sửa dữ liệu'}</option>
            </select>

            <textarea
              value={requestReason}
              onChange={(e) => setRequestReason(e.target.value)}
              maxLength={1000}
              rows={4}
              placeholder={
                isEn
                  ? 'Reason or details for admin to process...'
                  : 'Lý do hoặc nội dung cần admin xử lý...'
              }
              className="w-full px-4 py-3 border border-gray-200 rounded-2xl resize-none focus:ring-2 focus:ring-black focus:border-transparent dark:bg-zinc-900 dark:border-zinc-800 dark:focus:ring-white text-black dark:text-white"
            />

            <button
              onClick={submitDataRequest}
              disabled={submittingRequest}
              className="w-full sm:w-auto px-6 py-4 bg-black text-white rounded-full font-bold hover:bg-gray-800 transition-all disabled:bg-gray-400 active:scale-95 inline-flex items-center justify-center gap-2 dark:bg-white dark:text-black dark:hover:bg-zinc-200"
            >
              <Send className="w-4 h-4" />
              {submittingRequest
                ? isEn
                  ? 'Submitting...'
                  : 'Đang gửi...'
                : isEn
                  ? 'Submit request'
                  : 'Gửi yêu cầu'}
            </button>
          </div>

          <div className="mt-6 border-t border-gray-50 dark:border-zinc-800 pt-5">
            <p className="text-sm font-bold text-gray-900 dark:text-white">
              {isEn ? 'Recent requests' : 'Yêu cầu gần đây'}
            </p>
            {loadingRequests ? (
              <div className="text-sm text-gray-500 dark:text-zinc-400">
                {isEn ? 'Loading...' : 'Đang tải...'}
              </div>
            ) : dataRequests.length === 0 ? (
              <div className="text-sm text-gray-500 dark:text-zinc-400">
                {isEn ? 'No requests yet.' : 'Chưa có yêu cầu nào.'}
              </div>
            ) : (
              <div className="space-y-3">
                {dataRequests.slice(0, 5).map((request) => (
                  <div
                    key={request.id}
                    className="rounded-2xl border border-gray-100 bg-gray-50 p-4 dark:border-zinc-800 dark:bg-zinc-900"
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
                      <p className="mt-2 text-sm text-gray-600 dark:text-zinc-400 line-clamp-2">
                        {request.reason}
                      </p>
                    )}
                    {request.adminNotes && (
                      <p className="mt-2 text-sm text-gray-700 dark:text-zinc-300">
                        <span className="font-semibold">
                          {isEn ? 'Admin response:' : 'Phản hồi admin:'}
                        </span>{' '}
                        {request.adminNotes}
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
          className="group overflow-hidden bg-white border border-gray-100 rounded-3xl p-6 shadow-sm hover:shadow-md transition-shadow dark:bg-black dark:border-zinc-800"
        >
          <div className="flex items-center gap-3 mb-4 text-black dark:text-white">
            <div className="p-2.5 bg-gray-50 rounded-xl group-hover:bg-black group-hover:text-white transition-colors dark:bg-zinc-900 dark:group-hover:bg-white dark:group-hover:text-black">
              <Trash2 size={20} />
            </div>
            <h3 className="text-lg font-bold">{isEn ? 'Delete account' : 'Xóa tài khoản'}</h3>
          </div>

          <p className="text-sm text-gray-500 mb-6 font-medium dark:text-zinc-400">
            {isEn
              ? 'Note: This action will permanently delete your account and entire purchase history. This cannot be undone.'
              : 'Lưu ý: Hành động này sẽ xóa vĩnh viễn tài khoản và toàn bộ lịch sử mua hàng của bạn. Không thể hoàn tác.'}
          </p>

          <button
            onClick={() => {
              showAlert({
                title: isEn ? 'Confirm account deletion' : 'Xác nhận xóa tài khoản',
                message: isEn
                  ? 'Are you sure you want to permanently delete your account? All your data will be removed from the system.'
                  : 'Bạn có chắc chắn muốn xóa tài khoản vĩnh viễn không? Toàn bộ dữ liệu của bạn sẽ bị gỡ bỏ khỏi hệ thống.',
                confirmText: isEn ? 'Confirm delete' : 'Xác nhận xóa',
                cancelText: isEn ? 'Cancel' : 'Hủy',
                danger: true,
                onConfirm: () => handleDeleteAccount(),
              });
            }}
            className="w-full sm:w-auto px-6 py-4 bg-red-600 text-white rounded-full font-bold hover:bg-red-700 transition-all active:scale-95 flex items-center justify-center gap-2 shadow-md shadow-red-100 hover:shadow-lg dark:shadow-none"
          >
            <span>{isEn ? 'Permanently delete account' : 'Xóa tài khoản vĩnh viễn'}</span>
          </button>
        </motion.div>
      </div>
    </motion.div>
  );
}
