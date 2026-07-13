'use client';

import React from 'react';
import Link from 'next/link';

interface OrdersTabProps {
  currentLang?: string;
}

export default function OrdersTab({ currentLang = 'vi' }: OrdersTabProps) {
  const isEn = currentLang === 'en';

  return (
    <div className="text-black dark:text-white">
      <h2 className="text-2xl font-semibold mb-6">
        {isEn ? 'Order Settings' : 'Cài đặt đơn hàng'}
      </h2>
      <div className="space-y-4">
        <div className="p-4 border rounded-lg border-gray-200 dark:border-zinc-700">
          <h3 className="font-medium mb-2">
            {isEn ? 'Order Status Notifications' : 'Thông báo trạng thái đơn hàng'}
          </h3>
          <p className="text-sm text-gray-600 dark:text-zinc-400 mb-3">
            {isEn
              ? 'Get notified when your order is updated'
              : 'Nhận thông báo khi đơn hàng của bạn được cập nhật'}
          </p>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" defaultChecked className="w-4 h-4" />
            <span className="text-sm">
              {isEn ? 'Enable email notifications' : 'Bật thông báo email'}
            </span>
          </label>
        </div>
        <div className="p-4 border rounded-lg border-gray-200 dark:border-zinc-700">
          <h3 className="font-medium mb-2">{isEn ? 'Manage Orders' : 'Quản lý đơn hàng'}</h3>
          <p className="text-sm text-gray-600 dark:text-zinc-400 mb-3">
            {isEn ? 'View and manage all your orders' : 'Xem và quản lý tất cả đơn hàng của bạn'}
          </p>
          <Link href="/orders">
            <button className="px-6 py-2 border-2 border-black rounded-full font-medium hover:bg-black hover:text-white transition-colors dark:border-white dark:hover:bg-white dark:hover:text-black">
              {isEn ? 'View Orders' : 'Xem đơn hàng'}
            </button>
          </Link>
        </div>
      </div>
    </div>
  );
}
