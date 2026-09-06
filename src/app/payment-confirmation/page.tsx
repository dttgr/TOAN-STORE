'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Clock, HelpCircle, Search, ShieldCheck } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';

export default function PaymentConfirmationPage() {
  const { language } = useLanguage();
  const isEn = language === 'en';

  const bankId = process.env.NEXT_PUBLIC_BANK_ID || 'MB';
  const bankAccountNumber =
    process.env.NEXT_PUBLIC_BANK_ACCOUNT_NUMBER || (isEn ? 'Not configured' : 'Chưa cấu hình');
  const bankAccountName = process.env.NEXT_PUBLIC_BANK_ACCOUNT_NAME || 'TOAN Store';
  const [orderNumber, setOrderNumber] = useState('');
  const cleanOrderNumber = orderNumber.trim();

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="toan-container py-12">
        <div className="mx-auto max-w-2xl">
          <Link href="/help" className="mb-4 inline-block text-gray-600 hover:text-black">
            {isEn ? '← Back to Help Center' : '← Quay lại Trung Tâm Trợ Giúp'}
          </Link>

          <h1 className="mb-4 text-4xl font-bold">
            {isEn ? 'Automatic Bank Transfer Confirmation' : 'Thanh Toán Chuyển Khoản Tự Động'}
          </h1>
          <p className="mb-8 text-gray-600">
            {isEn
              ? 'TOAN Store uses SePay for automated bank transfer reconciliation. You do not need to manually enter the amount, take payment screenshots, or upload transaction receipts.'
              : 'TOAN Store dùng SePay để tự động đối soát chuyển khoản. Bạn không cần nhập số tiền đã chuyển, không cần chụp bill và không cần gửi chứng từ thanh toán.'}
          </p>

          <div className="space-y-6 rounded-lg bg-white p-8 shadow-sm">
            <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-5">
              <div className="mb-3 flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-zinc-700" />
                <h2 className="font-helvetica-medium text-lg">
                  {isEn
                    ? 'Automated Payment Verification via SePay'
                    : 'SePay tự xác nhận thanh toán'}
                </h2>
              </div>
              <p className="text-sm leading-6 text-gray-700">
                {isEn
                  ? 'Once the bank records the transaction, SePay webhook will automatically verify the order number in the transfer description and update the order status. This process typically takes a few moments.'
                  : 'Sau khi ngân hàng ghi nhận giao dịch, webhook SePay sẽ tự kiểm tra mã đơn hàng trong nội dung chuyển khoản và cập nhật trạng thái đơn. Thông thường quá trình này mất vài phút tùy ngân hàng.'}
              </p>
            </div>

            <div className="rounded-lg border border-zinc-200 p-5">
              <h3 className="mb-3 font-helvetica-medium">
                {isEn ? 'Bank Transfer Details' : 'Thông tin chuyển khoản'}
              </h3>
              <div className="space-y-2 text-sm">
                <p>
                  <strong>{isEn ? 'Bank:' : 'Ngân hàng:'}</strong> {bankId}
                </p>
                <p>
                  <strong>{isEn ? 'Account Number:' : 'Số tài khoản:'}</strong> {bankAccountNumber}
                </p>
                <p>
                  <strong>{isEn ? 'Account Holder:' : 'Chủ tài khoản:'}</strong> {bankAccountName}
                </p>
                <p>
                  <strong>{isEn ? 'Transfer Content:' : 'Nội dung:'}</strong>{' '}
                  {isEn
                    ? 'Enter the exact order code shown on the payment QR.'
                    : 'Chuyển đúng mã đơn hàng hiển thị trong QR.'}
                </p>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-lg border border-zinc-200 p-4">
                <div className="mb-2 flex h-8 w-8 items-center justify-center rounded-full bg-black text-sm font-bold text-white">
                  1
                </div>
                <p className="text-sm font-medium">
                  {isEn ? 'Scan QR on checkout page' : 'Quét QR ở trang thanh toán'}
                </p>
              </div>
              <div className="rounded-lg border border-zinc-200 p-4">
                <div className="mb-2 flex h-8 w-8 items-center justify-center rounded-full bg-black text-sm font-bold text-white">
                  2
                </div>
                <p className="text-sm font-medium">
                  {isEn ? 'Transfer exact amount and memo' : 'Chuyển đúng số tiền và nội dung'}
                </p>
              </div>
              <div className="rounded-lg border border-zinc-200 p-4">
                <div className="mb-2 flex h-8 w-8 items-center justify-center rounded-full bg-black text-sm font-bold text-white">
                  3
                </div>
                <p className="text-sm font-medium">
                  {isEn ? 'Automatic order confirmation' : 'SePay tự cập nhật đơn hàng'}
                </p>
              </div>
            </div>

            <div className="rounded-lg border border-zinc-200 p-5">
              <label className="mb-2 block text-sm font-medium">
                {isEn ? 'Order code to check status' : 'Mã đơn hàng để xem trạng thái'}
              </label>
              <div className="flex flex-col gap-3 sm:flex-row">
                <input
                  suppressHydrationWarning
                  type="text"
                  value={orderNumber}
                  onChange={(event) => setOrderNumber(event.target.value)}
                  placeholder={isEn ? 'e.g. NK202605270001' : 'VD: NK202605270001'}
                  className="min-w-0 flex-1 rounded-lg border border-gray-300 px-4 py-2 focus:border-transparent focus:ring-2 focus:ring-black"
                />
                <Link
                  href={
                    cleanOrderNumber ? `/orders/${encodeURIComponent(cleanOrderNumber)}` : '/orders'
                  }
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-black px-5 py-2 text-sm font-medium text-white transition hover:bg-gray-800"
                >
                  <Search className="h-4 w-4" />
                  {isEn ? 'Check Status' : 'Xem trạng thái'}
                </Link>
              </div>
            </div>

            <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-5">
              <div className="mb-2 flex items-center gap-2">
                <Clock className="h-5 w-5 text-zinc-700" />
                <h3 className="font-helvetica-medium">
                  {isEn
                    ? 'Transferred but order not yet updated?'
                    : 'Nếu đã chuyển nhưng đơn chưa cập nhật'}
                </h3>
              </div>
              <p className="text-sm leading-6 text-gray-700">
                {isEn
                  ? 'Please wait a few moments and refresh. If it takes longer than expected, contact our support team with your order number for verification.'
                  : 'Vui lòng chờ thêm ít phút rồi kiểm tra lại trạng thái đơn. Nếu quá lâu chưa cập nhật, liên hệ hỗ trợ và cung cấp mã đơn hàng để nhân viên đối chiếu giao dịch SePay.'}
              </p>
              <div className="mt-4 flex flex-col gap-3 sm:flex-row">
                <Link
                  href="/order-lookup"
                  className="inline-flex items-center justify-center rounded-lg border border-zinc-300 px-5 py-2 text-sm font-medium text-zinc-800 transition hover:bg-white"
                >
                  {isEn ? 'Order Lookup' : 'Tra cứu đơn hàng'}
                </Link>
                <Link
                  href="/help/contact"
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-zinc-300 px-5 py-2 text-sm font-medium text-zinc-800 transition hover:bg-white"
                >
                  <HelpCircle className="h-4 w-4" />
                  {isEn ? 'Contact Support' : 'Liên hệ hỗ trợ'}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
