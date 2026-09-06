'use client';

import React, { useContext } from 'react';
import { X, LogIn, AlertCircle, CheckCircle, Info } from 'lucide-react';
import { LanguageContext } from '@/contexts/LanguageContext';

export interface AlertModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  titleEn?: string;
  message: string;
  messageEn?: string;
  confirmText?: string;
  confirmTextEn?: string;
  cancelText?: string;
  cancelTextEn?: string;
  onConfirm?: () => void;
  type?: 'auth' | 'info' | 'error' | 'success';
}

const COMMON_TRANSLATIONS: Record<string, string> = {
  // Titles
  'Xác nhận thông tin': 'Information Confirmation',
  'Thông báo': 'Notification',
  'Thành công': 'Success',
  Lỗi: 'Error',
  'Xác nhận': 'Confirmation',
  'Xác nhận xóa': 'Confirm Deletion',
  'Xác nhận xóa tài khoản': 'Confirm Account Deletion',
  'Cảnh báo': 'Warning',
  'Không thể gửi yêu cầu': 'Failed to submit request',
  'Đã gửi yêu cầu': 'Request submitted',
  'Lỗi kết nối': 'Connection error',

  // Messages
  'Vui lòng đăng nhập để thêm sản phẩm vào giỏ hàng.':
    'Please sign in to add items to your shopping cart.',
  'Vui lòng đăng nhập để thêm sản phẩm vào danh sách yêu thích của bạn.':
    'Please sign in to add items to your wishlist.',
  'Vui lòng đăng nhập để xem hoặc thêm vào danh sách yêu thích':
    'Please sign in to view or add items to your wishlist.',
  'Vui lòng đăng nhập để thực hiện chức năng này.': 'Please sign in to perform this action.',
  'Lỗi khi thêm vào giỏ hàng. Vui lòng thử lại sau.':
    'Failed to add item to cart. Please try again later.',
  'Có lỗi xảy ra khi thêm vào yêu thích. Vui lòng thử lại sau.':
    'Failed to add item to wishlist. Please try again later.',
  'Có lỗi xảy ra khi xóa khỏi yêu thích. Vui lòng thử lại sau.':
    'Failed to remove item from wishlist. Please try again later.',
  'Lỗi khi đặt lại đơn hàng. Vui lòng thử lại sau.': 'Failed to re-order. Please try again later.',
  'Bạn có chắc chắn muốn xóa địa chỉ này?': 'Are you sure you want to delete this address?',
  'Tài khoản của bạn đã được xóa thành công. Bạn sẽ được chuyển hướng về trang chủ.':
    'Your account has been deleted successfully. You will be redirected to the homepage.',
  'Đã thêm sản phẩm vào giỏ hàng!': 'Added product to cart successfully!',
  'Đã thêm vào danh sách yêu thích!': 'Added product to wishlist successfully!',
  'Đã xóa khỏi danh sách yêu thích': 'Removed product from wishlist',
};

export default function AlertModal({
  isOpen,
  onClose,
  title,
  titleEn,
  message,
  messageEn,
  confirmText,
  confirmTextEn,
  cancelText,
  cancelTextEn,
  onConfirm,
  type = 'info',
}: AlertModalProps) {
  const langCtx = useContext(LanguageContext);
  const language = langCtx?.language || 'vi';
  const isEn = language === 'en';

  if (!isOpen) return null;

  const handleConfirm = () => {
    if (onConfirm) {
      onConfirm();
    }
    onClose();
  };

  const isAuth = type === 'auth';

  // Resolve Title
  const resolvedTitle = isEn
    ? titleEn || (isAuth ? 'Sign In Required' : COMMON_TRANSLATIONS[title] || title)
    : title;

  // Resolve Message
  const resolvedMessage = isEn ? messageEn || COMMON_TRANSLATIONS[message] || message : message;

  // Resolve Buttons
  const resolvedConfirmText = isEn
    ? confirmTextEn ||
      (isAuth
        ? 'Sign In Now'
        : confirmText === 'Xác nhận' || !confirmText
          ? 'Confirm'
          : confirmText)
    : confirmText || (isAuth ? 'Đăng nhập ngay' : 'Xác nhận');

  const resolvedCancelText = isEn
    ? cancelTextEn || (cancelText === 'Hủy' || !cancelText ? 'Cancel' : cancelText)
    : cancelText || 'Hủy';

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-[2px] flex items-center justify-center z-[9999] p-4 animate-in fade-in duration-200">
      <div
        className="bg-white rounded-3xl p-8 w-full max-w-md shadow-2xl animate-in zoom-in-95 slide-in-from-bottom-4 duration-300 relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute right-6 top-6 p-1 rounded-full hover:bg-gray-100 transition-colors"
          aria-label={isEn ? 'Close' : 'Đóng'}
        >
          <X className="w-5 h-5 text-gray-400" />
        </button>

        <div className="flex flex-col items-center text-center">
          {isAuth ? (
            <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mb-6">
              <LogIn className="w-8 h-8 text-black" />
            </div>
          ) : type === 'success' ? (
            <div className="w-16 h-16 bg-emerald-50 rounded-full flex items-center justify-center mb-6">
              <CheckCircle className="w-8 h-8 text-emerald-600" />
            </div>
          ) : type === 'error' ? (
            <div className="w-16 h-16 bg-rose-50 rounded-full flex items-center justify-center mb-6">
              <AlertCircle className="w-8 h-8 text-rose-600" />
            </div>
          ) : (
            <div className="w-16 h-16 bg-blue-50 rounded-full flex items-center justify-center mb-6">
              <Info className="w-8 h-8 text-blue-600" />
            </div>
          )}

          <h2 className="text-2xl font-bold text-black mb-3">{resolvedTitle}</h2>
          <p className="text-gray-600 mb-8 leading-relaxed">{resolvedMessage}</p>

          <div className="flex flex-col w-full gap-3">
            <button
              onClick={handleConfirm}
              className="w-full py-4 bg-black text-white rounded-full font-bold hover:bg-gray-800 transition-all active:scale-[0.98]"
            >
              {resolvedConfirmText}
            </button>
            <button
              onClick={onClose}
              className="w-full py-4 bg-white text-black border border-gray-200 rounded-full font-bold hover:bg-gray-50 transition-all active:scale-[0.98]"
            >
              {resolvedCancelText}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
