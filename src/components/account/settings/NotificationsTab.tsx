'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { Switch } from '@/components/ui/Switch';
import { Mail, Smartphone, Bell } from 'lucide-react';

interface NotificationsTabProps {
  emailNotifications: boolean;
  setEmailNotifications: (val: boolean) => void;
  promoNotifications: boolean;
  setPromoNotifications: (val: boolean) => void;
  orderNotifications: boolean;
  setOrderNotifications: (val: boolean) => void;
  smsNotifications: boolean;
  setSmsNotifications: (val: boolean) => void;
  smsOrderNotifications: boolean;
  setSmsOrderNotifications: (val: boolean) => void;
  pushNotifications: boolean;
  setPushNotifications: (val: boolean) => void;
  onSave: () => void;
  loading?: boolean;
  currentLang?: string;
}

export default function NotificationsTab({
  emailNotifications,
  setEmailNotifications,
  promoNotifications,
  setPromoNotifications,
  orderNotifications,
  setOrderNotifications,
  smsNotifications,
  setSmsNotifications,
  smsOrderNotifications,
  setSmsOrderNotifications,
  pushNotifications,
  setPushNotifications,
  onSave,
  loading,
  currentLang = 'vi',
}: NotificationsTabProps) {
  const isEn = currentLang === 'en';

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

  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={containerVariants}
      className="max-w-2xl text-black dark:text-white"
    >
      <h2 className="text-2xl font-bold mb-8">{isEn ? 'Notifications' : 'Thông báo'}</h2>

      <div className="space-y-6">
        {/* Email Notifications Segment */}
        <motion.div
          variants={itemVariants}
          className="group overflow-hidden bg-white border border-gray-100 rounded-3xl p-6 shadow-sm hover:shadow-md transition-shadow dark:bg-black dark:border-zinc-800"
        >
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2.5 bg-gray-50 rounded-xl text-black group-hover:bg-black group-hover:text-white transition-colors dark:bg-zinc-900 dark:text-white dark:group-hover:bg-white dark:group-hover:text-black">
              <Mail size={20} />
            </div>
            <h3 className="text-lg font-bold">
              {isEn ? 'Email Notifications' : 'Thông báo Email'}
            </h3>
          </div>

          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-semibold text-gray-900 dark:text-white">
                  {isEn ? 'General Email' : 'Email tổng quát'}
                </p>
                <p className="text-sm text-gray-500 dark:text-zinc-400">
                  {isEn
                    ? 'Receive key updates from your account'
                    : 'Nhận thông tin cập nhật chính từ tài khoản'}
                </p>
              </div>
              <Switch checked={emailNotifications} onChange={setEmailNotifications} />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <p className="font-semibold text-gray-900 dark:text-white">
                  {isEn ? 'Promotional Email' : 'Email Khuyến mãi'}
                </p>
                <p className="text-sm text-gray-500 dark:text-zinc-400">
                  {isEn
                    ? 'Notifications about great deals and new collections'
                    : 'Thông báo về deal hời và bộ sưu tập mới'}
                </p>
              </div>
              <Switch checked={promoNotifications} onChange={setPromoNotifications} />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <p className="font-semibold text-gray-900 dark:text-white">
                  {isEn ? 'Order Email' : 'Email Đơn hàng'}
                </p>
                <p className="text-sm text-gray-500 dark:text-zinc-400">
                  {isEn
                    ? 'Shipping status and payment confirmation'
                    : 'Trạng thái vận chuyển và xác nhận thanh toán'}
                </p>
              </div>
              <Switch checked={orderNotifications} onChange={setOrderNotifications} />
            </div>
          </div>
        </motion.div>

        {/* SMS Notifications Segment */}
        <motion.div
          variants={itemVariants}
          className="group overflow-hidden bg-white border border-gray-100 rounded-3xl p-6 shadow-sm hover:shadow-md transition-shadow dark:bg-black dark:border-zinc-800"
        >
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2.5 bg-gray-50 rounded-xl text-black group-hover:bg-black group-hover:text-white transition-colors dark:bg-zinc-900 dark:text-white dark:group-hover:bg-white dark:group-hover:text-black">
              <Smartphone size={20} />
            </div>
            <h3 className="text-lg font-bold">{isEn ? 'SMS Notifications' : 'Thông báo SMS'}</h3>
          </div>

          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-semibold text-gray-900 dark:text-white">
                  {isEn ? 'Regular Messages' : 'Tin nhắn định kỳ'}
                </p>
                <p className="text-sm text-gray-500 dark:text-zinc-400">
                  {isEn
                    ? 'Receive important notifications via SMS'
                    : 'Nhận các thông báo quan trọng qua SMS'}
                </p>
              </div>
              <Switch checked={smsNotifications} onChange={setSmsNotifications} />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <p className="font-semibold text-gray-900 dark:text-white">
                  {isEn ? 'Order SMS' : 'SMS Đơn hàng'}
                </p>
                <p className="text-sm text-gray-500 dark:text-zinc-400">
                  {isEn
                    ? 'Real-time order location updates'
                    : 'Cập nhật vị trí đơn hàng thời gian thực'}
                </p>
              </div>
              <Switch checked={smsOrderNotifications} onChange={setSmsOrderNotifications} />
            </div>
          </div>
        </motion.div>

        {/* Push Notifications Segment */}
        <motion.div
          variants={itemVariants}
          className="group overflow-hidden bg-white border border-gray-100 rounded-3xl p-6 shadow-sm hover:shadow-md transition-shadow dark:bg-black dark:border-zinc-800"
        >
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2.5 bg-gray-50 rounded-xl text-black group-hover:bg-black group-hover:text-white transition-colors dark:bg-zinc-900 dark:text-white dark:group-hover:bg-white dark:group-hover:text-black">
              <Bell size={20} />
            </div>
            <h3 className="text-lg font-bold">{isEn ? 'Push Notifications' : 'Thông báo Đẩy'}</h3>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <p className="font-semibold text-gray-900 dark:text-white">
                {isEn ? 'Browser Notifications' : 'Thông báo từ trình duyệt'}
              </p>
              <p className="text-sm text-gray-500 dark:text-zinc-400">
                {isEn
                  ? 'Get updates even when you do not open the web'
                  : 'Nhận cập nhật ngay cả khi bạn không mở web'}
              </p>
            </div>
            <Switch checked={pushNotifications} onChange={setPushNotifications} />
          </div>
        </motion.div>

        <motion.div variants={itemVariants} className="pt-6 flex justify-end">
          <button
            onClick={onSave}
            disabled={loading}
            className="px-10 py-4 bg-black text-white rounded-full font-bold hover:bg-gray-800 transition-all active:scale-95 disabled:bg-gray-400 shadow-lg dark:bg-white dark:text-black dark:hover:bg-zinc-200"
          >
            {loading ? (
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin dark:border-black/30 dark:border-t-black" />
                <span>{isEn ? 'Saving...' : 'Đang lưu...'}</span>
              </div>
            ) : isEn ? (
              'Save changes'
            ) : (
              'Lưu thay đổi'
            )}
          </button>
        </motion.div>
      </div>
    </motion.div>
  );
}
