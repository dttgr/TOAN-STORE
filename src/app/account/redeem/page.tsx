'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import AlertModal from '@/components/ui/AlertModal';
import { Coins, Ticket, CheckCircle2 } from 'lucide-react';
import { formatDate } from '@/lib/utils/date-utils';
import { useLanguage } from '@/contexts/LanguageContext';

interface Voucher {
  id: number;
  code: string;
  value: number;
  discountType: 'fixed' | 'percent';
  description: string;
  validFrom: string;
  validUntil: string | null;
  pointsRequired: number;
}

export default function RedeemPage() {
  const { language } = useLanguage();
  const isEn = language === 'en';
  const [vouchers, setVouchers] = useState<Voucher[]>([]);
  const [currentPoints, setCurrentPoints] = useState(0);
  const [loading, setLoading] = useState(true);
  const [redeeming, setRedeeming] = useState<number | null>(null);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedVoucher, setSelectedVoucher] = useState<{ id: number; points: number } | null>(
    null
  );

  useEffect(() => {
    fetchVouchers();
  }, []);

  const fetchVouchers = async () => {
    try {
      const response = await fetch('/api/user/redeem');
      const data = await response.json();

      if (data.success && data.data) {
        setCurrentPoints(data.data.currentPoints || 0);
        setVouchers(data.data.vouchers || []);
      }
    } catch (error) {
      console.error('Error fetching vouchers:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleRedeemClick = (voucherId: number, pointsRequired: number) => {
    if (currentPoints < pointsRequired) {
      setMessage({
        type: 'error',
        text: isEn
          ? 'You do not have enough points to redeem this voucher!'
          : 'Bạn không đủ điểm để đổi voucher này!',
      });
      return;
    }
    setSelectedVoucher({ id: voucherId, points: pointsRequired });
    setModalOpen(true);
  };

  const confirmRedeem = async () => {
    if (!selectedVoucher) return;

    setModalOpen(false);
    setRedeeming(selectedVoucher.id);
    setMessage(null);

    try {
      const response = await fetch('/api/user/redeem', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ voucherId: selectedVoucher.id }),
      });
      const data = await response.json();

      if (data.success) {
        setMessage({ type: 'success', text: data.message });
        setCurrentPoints(data.data.remainingPoints);
        // Remove redeemed voucher from list
        setVouchers((prev) => prev.filter((v) => v.id !== selectedVoucher.id));
      } else {
        setMessage({ type: 'error', text: data.message });
      }
    } catch (error) {
      setMessage({
        type: 'error',
        text: isEn ? 'An error occurred, please try again!' : 'Có lỗi xảy ra, vui lòng thử lại!',
      });
    } finally {
      setRedeeming(null);
      setSelectedVoucher(null);
    }
  };

  const formatValue = (voucher: Voucher) => {
    if (voucher.discountType === 'percent') {
      return isEn ? `${voucher.value}% OFF` : `Giảm ${voucher.value}%`;
    }
    return isEn
      ? `${Number(voucher.value || 0).toLocaleString('vi-VN')}₫ OFF`
      : `Giảm ${Number(voucher.value || 0).toLocaleString('vi-VN')}₫`;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-black" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-5xl mx-auto px-4 py-10">
        {/* Header */}
        <div className="mb-8">
          <Link
            href="/account/settings"
            className="text-gray-500 hover:text-black text-sm mb-4 inline-block"
          >
            {isEn ? '← Back to Account' : '← Quay lại Tài khoản'}
          </Link>
          <h1 className="text-3xl font-bold text-gray-900">
            {isEn ? 'Redeem Reward Points' : 'Đổi Điểm Thưởng'}
          </h1>
          <p className="mt-2 text-gray-600">
            {isEn
              ? 'Use your accumulated reward points to exchange for shopping vouchers'
              : 'Sử dụng điểm tích lũy để đổi lấy voucher giảm giá'}
          </p>
        </div>

        {/* Points Card */}
        <div className="bg-gradient-to-r from-gray-900 to-gray-700 rounded-2xl p-6 mb-8 text-white shadow-lg">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <p className="text-sm text-gray-300 uppercase tracking-wider">
                {isEn ? 'Available Points' : 'Điểm hiện có'}
              </p>
              <p className="text-4xl font-bold mt-1">
                {(currentPoints || 0).toLocaleString('vi-VN')}
              </p>
              <p className="text-sm text-gray-400 mt-1">{isEn ? 'reward points' : 'điểm thưởng'}</p>
            </div>
            <div className="flex flex-col items-end gap-3">
              <div className="w-16 h-16 bg-white/10 rounded-full flex items-center justify-center">
                <Coins className="w-8 h-8" />
              </div>
              <Link
                href="/account/transactions?type=points"
                className="text-sm text-white/80 hover:text-white underline underline-offset-4 decoration-white/30 hover:decoration-white transition-all"
              >
                {isEn ? 'View points history' : 'Xem lịch sử điểm'}
              </Link>
            </div>
          </div>
        </div>

        {/* Message */}
        {message && (
          <div
            className={`mb-6 p-4 rounded-xl text-sm font-semibold transition-all border ${
              message.type === 'success'
                ? 'bg-emerald-50/80 text-emerald-800 border-emerald-200'
                : 'bg-rose-50/80 text-rose-800 border-rose-200'
            }`}
          >
            {message.text}
          </div>
        )}

        {/* Voucher Grid */}
        {vouchers.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-xl shadow-sm">
            <Ticket className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500 text-lg">
              {isEn
                ? 'No vouchers currently available to redeem'
                : 'Hiện chưa có voucher nào để đổi'}
            </p>
            <p className="text-gray-400 text-sm mt-1">
              {isEn ? 'Please check back later!' : 'Vui lòng quay lại sau!'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {vouchers.map((voucher) => {
              const canAfford = currentPoints >= voucher.pointsRequired;
              const isRedeeming = redeeming === voucher.id;

              return (
                <div
                  key={voucher.id}
                  className={`bg-white rounded-2xl shadow-sm border transition-all overflow-hidden relative ${
                    canAfford
                      ? 'border-amber-200/60 hover:border-amber-400 hover:shadow-xl hover:shadow-amber-500/5'
                      : 'border-zinc-100 opacity-60'
                  }`}
                >
                  {/* Voucher Value Header */}
                  <div
                    className={`px-6 py-5 relative overflow-hidden ${
                      voucher.discountType === 'percent'
                        ? 'bg-zinc-950 text-amber-400'
                        : 'bg-gradient-to-r from-amber-500 to-amber-600 text-black'
                    }`}
                  >
                    <p className="text-2xl font-black tracking-tight">{formatValue(voucher)}</p>
                    <span className="inline-block text-[10px] uppercase font-bold tracking-widest mt-1 opacity-70">
                      {voucher.discountType === 'percent' ? 'Discount Coupon' : 'Shopping Voucher'}
                    </span>

                    {/* Ticket notches at the bottom of header */}
                    <div className="absolute left-0 -bottom-2 w-4 h-4 bg-gray-50 rounded-full -translate-x-2 z-10" />
                    <div className="absolute right-0 -bottom-2 w-4 h-4 bg-gray-50 rounded-full translate-x-2 z-10" />
                  </div>

                  <div className="p-6">
                    {/* Description */}
                    {voucher.description ? (
                      <p className="text-zinc-600 text-xs mb-4 leading-relaxed min-h-[32px]">
                        {voucher.description}
                      </p>
                    ) : (
                      <p className="text-zinc-400 text-xs mb-4 italic min-h-[32px]">
                        {isEn
                          ? 'Applicable on orders at TOAN Store.'
                          : 'Áp dụng khi thanh toán đơn hàng tại TOAN Store.'}
                      </p>
                    )}

                    {/* Expiry */}
                    <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-4">
                      {isEn ? 'EXP:' : 'HSD:'}{' '}
                      {voucher.validUntil
                        ? formatDate(voucher.validUntil)
                        : isEn
                          ? 'No Expiry'
                          : 'Vô thời hạn'}
                    </p>

                    {/* Points & Action */}
                    <div className="flex items-center justify-between pt-4 border-t border-gray-100">
                      <div>
                        <p className="text-xs text-gray-400 uppercase">
                          {isEn ? 'Requires' : 'Cần'}
                        </p>
                        <p className="text-lg font-bold text-gray-900">
                          {(voucher.pointsRequired || 0).toLocaleString('vi-VN')}{' '}
                          <span className="text-sm font-normal">{isEn ? 'pts' : 'điểm'}</span>
                        </p>
                      </div>
                      <button
                        onClick={() => handleRedeemClick(voucher.id, voucher.pointsRequired)}
                        disabled={!canAfford || isRedeeming}
                        className={`px-5 py-2.5 rounded-lg text-sm font-semibold transition-all ${
                          canAfford
                            ? 'bg-black text-white hover:bg-gray-800 active:scale-95'
                            : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                        }`}
                      >
                        {isRedeeming ? (
                          <span className="flex items-center gap-2">
                            <span className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
                            {isEn ? 'Processing...' : 'Đang xử lý...'}
                          </span>
                        ) : canAfford ? (
                          isEn ? (
                            'Redeem Now'
                          ) : (
                            'Đổi ngay'
                          )
                        ) : isEn ? (
                          'Not enough points'
                        ) : (
                          'Không đủ điểm'
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Info Section */}
        <div className="mt-10 bg-white rounded-xl shadow-sm p-6 mb-8">
          <h3 className="text-lg font-semibold text-gray-900 mb-3">
            {isEn ? 'Redemption Guidelines' : 'Thông tin về đổi điểm'}
          </h3>
          <ul className="space-y-2 text-sm text-gray-600">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-zinc-500 mt-0.5 flex-shrink-0" />
              {isEn
                ? 'Redeemed vouchers will immediately appear under "My Vouchers".'
                : 'Voucher sau khi đổi sẽ xuất hiện trong mục "Voucher của tôi"'}
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-zinc-500 mt-0.5 flex-shrink-0" />
              {isEn
                ? 'Points are deducted instantly upon successful redemption.'
                : 'Điểm sẽ được trừ ngay khi đổi thành công'}
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-zinc-500 mt-0.5 flex-shrink-0" />
              {isEn
                ? 'Each voucher can only be redeemed once. Points are non-refundable.'
                : 'Mỗi voucher chỉ được đổi một lần. Không hoàn lại điểm'}
            </li>
          </ul>
        </div>

        <AlertModal
          isOpen={modalOpen}
          onClose={() => setModalOpen(false)}
          onConfirm={confirmRedeem}
          title={isEn ? 'Confirm Points Redemption' : 'Xác nhận đổi điểm'}
          message={
            isEn
              ? `Are you sure you want to spend ${selectedVoucher?.points} points to claim this voucher?`
              : `Bạn có chắc muốn dùng ${selectedVoucher?.points} điểm để lấy voucher này không?`
          }
          confirmText={isEn ? 'Yes, Redeem Now' : 'Đồng ý, đổi ngay'}
          cancelText={isEn ? 'Cancel' : 'Hủy bỏ'}
        />
      </div>
    </div>
  );
}
