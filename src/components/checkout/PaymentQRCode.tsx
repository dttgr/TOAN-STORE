'use client';

import React from 'react';
import Image from 'next/image';
import { useLanguage } from '@/contexts/LanguageContext';
import { formatCurrency } from '@/lib/utils/date-utils';

interface PaymentQRCodeProps {
  amount: number;
  description: string;
  accountName?: string;
  accountNumber?: string;
  bankId?: string; // VietQR Bank ID (e.g., 970436 - Vietcombank, MB, etc.)
}

export default function PaymentQRCode({
  amount,
  description,
  accountName = process.env.NEXT_PUBLIC_BANK_ACCOUNT_NAME || 'TOAN Store',
  accountNumber = process.env.NEXT_PUBLIC_BANK_ACCOUNT_NUMBER || '',
  bankId = process.env.NEXT_PUBLIC_BANK_ID || 'MB',
}: PaymentQRCodeProps) {
  const { language } = useLanguage();
  const isEn = language === 'en';

  if (!accountNumber || !bankId) {
    return (
      <div className="p-4 bg-zinc-50 border border-zinc-200 rounded-lg text-sm text-zinc-700">
        {isEn ? 'Bank transfer details not configured.' : 'Chưa cấu hình thông tin chuyển khoản.'}
      </div>
    );
  }

  // Securely generate URL via server proxy to hide API KEY
  const params = new URLSearchParams({
    acc: accountNumber,
    bank: bankId,
    amount: amount.toString(),
    des: description,
    accountName: accountName,
  });
  const qrUrl = `/api/payment/qr?${params.toString()}`;

  return (
    <div className="flex flex-col items-center justify-center p-6 bg-white border-2 border-dashed border-gray-300 rounded-lg">
      <div className="relative w-64 h-64 mb-4">
        <Image
          src={qrUrl}
          alt="Payment QR Code"
          fill
          className="object-contain"
          unoptimized // VietQR images might not be optimizable by Next.js default loader
        />
      </div>
      <p className="text-sm text-gray-500 mb-2">
        {isEn ? 'Scan QR to pay' : 'Quét mã để thanh toán'}
      </p>
      <div className="text-center text-sm space-y-1">
        <p>
          <strong>{isEn ? 'Bank:' : 'Ngân hàng:'}</strong> {bankId}
        </p>
        <p>
          <strong>{isEn ? 'Account Number:' : 'Số tài khoản:'}</strong> {accountNumber}
        </p>
        <p>
          <strong>{isEn ? 'Account Holder:' : 'Chủ tài khoản:'}</strong> {accountName}
        </p>
        <p>
          <strong>{isEn ? 'Amount:' : 'Số tiền:'}</strong> {formatCurrency(amount)}
        </p>
        <p>
          <strong>{isEn ? 'Memo / Content:' : 'Nội dung:'}</strong> {description}
        </p>
      </div>
      {process.env.NODE_ENV !== 'production' && (
        <div className="mt-4 p-3 bg-zinc-50 text-zinc-800 text-xs rounded border border-zinc-200">
          {isEn
            ? 'Note: This is a demo QR code. Do not transfer real funds!'
            : 'Lưu ý: Đây là mã demo. Không chuyển tiền thật!'}
        </div>
      )}
    </div>
  );
}
