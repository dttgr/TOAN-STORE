'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import AlertModal from '@/components/ui/AlertModal';
import { Coins, Ticket, CheckCircle2 } from 'lucide-react';

interface Voucher {
  id: number;
  code: string;
  value: number;
  discount_type: 'fixed' | 'percent';
  description: string;
  valid_from: string;
  valid_until: string | null;
  points_required: number;
}

export default function RedeemPage() {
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
      setMessage({ type: 'error', text: 'Bạn không đủ điểm để đổi voucher này!' });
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
      setMessage({ type: 'error', text: 'Có lỗi xảy ra, vui lòng thử lại!' });
    } finally {
      setRedeeming(null);
      setSelectedVoucher(null);
    }
  };

  const formatValue = (voucher: Voucher) => {
    if (voucher.discount_type === 'percent') {
      return `Giảm ${voucher.value}%`;
    }
    return `Giảm ${Number(voucher.value || 0).toLocaleString('vi-VN')}₫`;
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
            ← Quay lại Tài khoản
          </Link>
          <h1 className="text-3xl font-bold text-gray-900">Đổi Điểm Thưởng</h1>
          <p className="mt-2 text-gray-600">Sử dụng điểm tích lũy để đổi lấy voucher giảm giá</p>
        </div>

        {/* Points Card */}
        <div className="bg-gradient-to-r from-gray-900 to-gray-700 rounded-2xl p-6 mb-8 text-white shadow-lg">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <p className="text-sm text-gray-300 uppercase tracking-wider">Điểm hiện có</p>
              <p className="text-4xl font-bold mt-1">
                {(currentPoints || 0).toLocaleString('vi-VN')}
              </p>
              <p className="text-sm text-gray-400 mt-1">điểm thưởng</p>
            </div>
            <div className="flex flex-col items-end gap-3">
              <div className="w-16 h-16 bg-white/10 rounded-full flex items-center justify-center">
                <Coins className="w-8 h-8" />
              </div>
              <Link
                href="/account/transactions?type=points"
                className="text-sm text-white/80 hover:text-white underline underline-offset-4 decoration-white/30 hover:decoration-white transition-all"
              >
                Xem lịch sử điểm
              </Link>
            </div>
          </div>
        </div>

        {/* Message */}
        {message && (
          <div
            className={`mb-6 p-4 rounded-lg text-sm font-medium ${
              message.type === 'success'
                ? 'bg-green-50 text-green-700 border border-green-200'
                : 'bg-red-50 text-red-700 border border-red-200'
            }`}
          >
            {message.text}
          </div>
        )}

        {/* Voucher Grid */}
        {vouchers.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-xl shadow-sm">
            <Ticket className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500 text-lg">Hiện chưa có voucher nào để đổi</p>
            <p className="text-gray-400 text-sm mt-1">Vui lòng quay lại sau!</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {vouchers.map((voucher) => {
              const canAfford = currentPoints >= voucher.points_required;
              const isRedeeming = redeeming === voucher.id;

              return (
                <div
                  key={voucher.id}
                  className={`bg-white rounded-xl shadow-sm border-2 transition-all overflow-hidden ${
                    canAfford
                      ? 'border-transparent hover:border-black hover:shadow-md'
                      : 'border-transparent opacity-60'
                  }`}
                >
                  {/* Voucher Value Header */}
                  <div
                    className={`px-6 py-4 ${
                      voucher.discount_type === 'percent'
                        ? 'bg-gradient-to-r from-orange-500 to-amber-500'
                        : 'bg-gradient-to-r from-emerald-600 to-teal-500'
                    } text-white`}
                  >
                    <p className="text-2xl font-bold">{formatValue(voucher)}</p>
                    <p className="text-sm opacity-80 mt-1">Mã: {voucher.code}</p>
                  </div>

                  <div className="p-6">
                    {/* Description */}
                    {voucher.description && (
                      <p className="text-gray-600 text-sm mb-4">{voucher.description}</p>
                    )}

                    {/* Expiry */}
                    <p className="text-xs text-gray-400 mb-4">
                      HSD:{' '}
                      {voucher.valid_until
                        ? new Date(voucher.valid_until).toLocaleDateString('vi-VN')
                        : 'N/A'}
                    </p>

                    {/* Points & Action */}
                    <div className="flex items-center justify-between pt-4 border-t border-gray-100">
                      <div>
                        <p className="text-xs text-gray-400 uppercase">Cần</p>
                        <p className="text-lg font-bold text-gray-900">
                          {(voucher.points_required || 0).toLocaleString('vi-VN')}{' '}
                          <span className="text-sm font-normal">điểm</span>
                        </p>
                      </div>
                      <button
                        onClick={() => handleRedeemClick(voucher.id, voucher.points_required)}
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
                            Đang xử lý...
                          </span>
                        ) : canAfford ? (
                          'Đổi ngay'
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
          <h3 className="text-lg font-semibold text-gray-900 mb-3">Thông tin về đổi điểm</h3>
          <ul className="space-y-2 text-sm text-gray-600">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
              Voucher sau khi đổi sẽ xuất hiện trong mục &quot;Voucher của tôi&quot;
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
              Điểm sẽ được trừ ngay khi đổi thành công
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
              Mỗi voucher chỉ được đổi một lần. Không hoàn lại điểm
            </li>
          </ul>
        </div>

        <AlertModal
          isOpen={modalOpen}
          onClose={() => setModalOpen(false)}
          onConfirm={confirmRedeem}
          title="Xác nhận đổi điểm"
          message={`Bạn có chắc muốn dùng ${selectedVoucher?.points} điểm để lấy voucher này không?`}
          confirmText="Đồng ý, đổi ngay"
          cancelText="Hủy bỏ"
        />
      </div>
    </div>
  );
}
