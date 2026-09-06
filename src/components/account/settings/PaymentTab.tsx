'use client';

import React from 'react';
import Link from 'next/link';
import { CreditCard, Building2, Wallet } from 'lucide-react';
import { toast } from 'react-hot-toast';

interface PaymentTabProps {
  currentLang?: string;
}

export default function PaymentTab({ currentLang = 'vi' }: PaymentTabProps) {
  const isEn = currentLang === 'en';

  return (
    <div className="text-black dark:text-white">
      <h2 className="text-2xl font-semibold mb-6">{isEn ? 'Payment' : 'Thanh toán'}</h2>
      <div className="space-y-4">
        <div className="p-4 border rounded-lg border-gray-200 dark:border-zinc-700">
          <h3 className="font-medium mb-2">
            {isEn ? 'Payment Methods' : 'Phương thức thanh toán'}
          </h3>
          <p className="text-sm text-gray-600 dark:text-zinc-400 mb-4">
            {isEn ? 'Manage your payment methods' : 'Quản lý các phương thức thanh toán của bạn'}
          </p>
          <div className="space-y-2">
            <div
              onClick={() =>
                toast(
                  isEn
                    ? 'Credit card integration is coming soon.'
                    : 'Chức năng thêm thẻ tín dụng đang được phát triển.'
                )
              }
              className="p-3 border rounded bg-gray-50 flex items-center justify-between cursor-pointer hover:bg-gray-100 transition-colors dark:bg-zinc-900 dark:border-zinc-800 dark:hover:bg-zinc-800"
            >
              <div className="flex items-center gap-3">
                <CreditCard className="w-5 h-5 text-gray-600 dark:text-zinc-400" />
                <div>
                  <p className="text-sm font-medium">
                    {isEn ? 'Credit / Debit Card' : 'Thẻ tín dụng / Ghi nợ'}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-zinc-500">
                    {isEn ? 'Add or manage your cards' : 'Thêm hoặc quản lý thẻ của bạn'}
                  </p>
                </div>
              </div>
              <span className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                {isEn ? 'Coming soon' : 'Sắp ra mắt'}
              </span>
            </div>
            <div
              onClick={() =>
                toast(
                  isEn
                    ? 'Bank linking integration is coming soon.'
                    : 'Chức năng liên kết ngân hàng đang được phát triển.'
                )
              }
              className="p-3 border rounded bg-gray-50 flex items-center justify-between cursor-pointer hover:bg-gray-100 transition-colors dark:bg-zinc-900 dark:border-zinc-800 dark:hover:bg-zinc-800"
            >
              <div className="flex items-center gap-3">
                <Building2 className="w-5 h-5 text-gray-600 dark:text-zinc-400" />
                <div>
                  <p className="text-sm font-medium">
                    {isEn ? 'Bank Transfer' : 'Chuyển khoản ngân hàng'}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-zinc-500">
                    {isEn
                      ? 'Pay directly from your bank account'
                      : 'Thanh toán trực tiếp từ tài khoản ngân hàng'}
                  </p>
                </div>
              </div>
              <span className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                {isEn ? 'Coming soon' : 'Sắp ra mắt'}
              </span>
            </div>
            <div
              onClick={() =>
                toast(
                  isEn
                    ? 'E-wallet integration is coming soon.'
                    : 'Chức năng liên kết ví điện tử đang được phát triển.'
                )
              }
              className="p-3 border rounded bg-gray-50 flex items-center justify-between cursor-pointer hover:bg-gray-100 transition-colors dark:bg-zinc-900 dark:border-zinc-800 dark:hover:bg-zinc-800"
            >
              <div className="flex items-center gap-3">
                <Wallet className="w-5 h-5 text-gray-600 dark:text-zinc-400" />
                <div>
                  <p className="text-sm font-medium">{isEn ? 'E-Wallet' : 'Ví điện tử'}</p>
                  <p className="text-xs text-gray-500 dark:text-zinc-500">
                    {isEn ? 'Link your e-wallet' : 'Liên kết ví điện tử của bạn'}
                  </p>
                </div>
              </div>
              <span className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                {isEn ? 'Coming soon' : 'Sắp ra mắt'}
              </span>
            </div>
          </div>
        </div>
        <div className="p-4 border rounded-lg border-gray-200 dark:border-zinc-700">
          <h3 className="font-medium mb-2">{isEn ? 'Transaction History' : 'Lịch sử giao dịch'}</h3>
          <p className="text-sm text-gray-600 dark:text-zinc-400 mb-3">
            {isEn
              ? 'View your payment and transaction history'
              : 'Xem lịch sử thanh toán và giao dịch của bạn'}
          </p>
          <Link href="/gift-card-balance">
            <button className="px-6 py-2 border-2 border-black rounded-full font-medium hover:bg-black hover:text-white transition-colors dark:border-white dark:hover:bg-white dark:hover:text-black">
              {isEn ? 'View History' : 'Xem lịch sử'}
            </button>
          </Link>
        </div>
      </div>
    </div>
  );
}
