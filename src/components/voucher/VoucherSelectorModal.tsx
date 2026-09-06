'use client';

import React, { useState, useEffect } from 'react';
import {
  X,
  Ticket,
  Sparkles,
  Check,
  ChevronRight,
  Clock,
  AlertCircle,
  ShoppingBag,
  ShieldCheck,
} from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { formatCurrency, formatDate } from '@/lib/utils/date-utils';
import Link from 'next/link';

export interface AvailableVoucherItem {
  id: number;
  code: string;
  type: 'personal' | 'public';
  discountType: 'percent' | 'fixed';
  discountValue: number;
  minOrderValue: number;
  maxDiscountAmount?: number | null;
  description: string;
  validUntil: string | null;
  applicableTier?: string | null;
  isEligible: boolean;
  ineligibleReason?: string;
  potentialDiscount: number;
}

interface VoucherSelectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectVoucher: (code: string) => void;
  currentSubtotal: number;
  appliedCode?: string;
}

export default function VoucherSelectorModal({
  isOpen,
  onClose,
  onSelectVoucher,
  currentSubtotal,
  appliedCode,
}: VoucherSelectorModalProps) {
  const { language } = useLanguage();
  const isEn = language === 'en';

  const [activeTab, setActiveTab] = useState<'personal' | 'public'>('personal');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [personalVouchers, setPersonalVouchers] = useState<AvailableVoucherItem[]>([]);
  const [publicCoupons, setPublicCoupons] = useState<AvailableVoucherItem[]>([]);
  const [isLoggedIn, setIsLoggedIn] = useState(true);

  useEffect(() => {
    if (!isOpen) return;

    const fetchVouchers = async () => {
      try {
        setLoading(true);
        const res = await fetch(`/api/vouchers/available?subtotal=${currentSubtotal}`);
        const data = await res.json();
        if (data.success) {
          setPersonalVouchers(data.data.personalVouchers || []);
          setPublicCoupons(data.data.publicCoupons || []);
          setIsLoggedIn(data.data.isLoggedIn);
          // If guest, default to public tab
          if (
            !data.data.isLoggedIn ||
            (data.data.personalVouchers?.length === 0 && data.data.publicCoupons?.length > 0)
          ) {
            setActiveTab('public');
          }
        }
      } catch (err) {
        console.error('Error loading available vouchers:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchVouchers();
  }, [isOpen, currentSubtotal]);

  if (!isOpen) return null;

  const currentList = activeTab === 'personal' ? personalVouchers : publicCoupons;
  const filteredList = currentList.filter(
    (v) =>
      v.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
      v.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const eligibleCount = currentList.filter((v) => v.isEligible).length;

  return (
    <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        className="bg-white w-full max-w-xl rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] border border-zinc-200 animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-zinc-100 flex items-center justify-between bg-zinc-50/70">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-black text-white flex items-center justify-center shadow-md">
              <Ticket className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-bold text-lg text-zinc-900 leading-tight">
                {isEn ? 'Voucher Wallet & Discounts' : 'Ví Voucher & Mã Giảm Giá'}
              </h2>
              <p className="text-xs text-zinc-500 mt-0.5">
                {isEn ? 'Order Subtotal:' : 'Giá trị đơn hiện tại:'}{' '}
                <span className="font-semibold text-black">{formatCurrency(currentSubtotal)}</span>
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-zinc-200/70 hover:bg-zinc-300/80 flex items-center justify-center text-zinc-600 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search & Tabs */}
        <div className="p-4 border-b border-zinc-100 space-y-3">
          {/* Tabs */}
          <div className="flex bg-zinc-100 p-1 rounded-xl">
            <button
              onClick={() => setActiveTab('personal')}
              className={`flex-1 py-2 text-xs sm:text-sm font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                activeTab === 'personal'
                  ? 'bg-white text-black shadow-xs'
                  : 'text-zinc-500 hover:text-zinc-800'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{isEn ? 'My Vouchers' : 'Mã của tôi'}</span>
              <span
                className={`text-[10px] px-1.5 py-0.5 rounded-full font-extrabold ${
                  activeTab === 'personal' ? 'bg-black text-white' : 'bg-zinc-200 text-zinc-600'
                }`}
              >
                {personalVouchers.length}
              </span>
            </button>

            <button
              onClick={() => setActiveTab('public')}
              className={`flex-1 py-2 text-xs sm:text-sm font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                activeTab === 'public'
                  ? 'bg-white text-black shadow-xs'
                  : 'text-zinc-500 hover:text-zinc-800'
              }`}
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>{isEn ? 'Store Offers' : 'Ưu đãi toàn sàn'}</span>
              <span
                className={`text-[10px] px-1.5 py-0.5 rounded-full font-extrabold ${
                  activeTab === 'public' ? 'bg-black text-white' : 'bg-zinc-200 text-zinc-600'
                }`}
              >
                {publicCoupons.length}
              </span>
            </button>
          </div>

          {/* Search bar */}
          <div className="relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                isEn ? 'Search voucher code or keyword...' : 'Tìm kiếm mã voucher hoặc từ khóa...'
              }
              className="w-full pl-3 pr-8 py-2 text-sm bg-zinc-50 border border-zinc-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-black/10 focus:border-black transition-all"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Voucher List Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 min-h-[260px] max-h-[420px] bg-zinc-50/50">
          {loading ? (
            <div className="py-16 text-center space-y-3">
              <div className="w-8 h-8 border-2 border-black border-t-transparent rounded-full animate-spin mx-auto"></div>
              <p className="text-xs text-zinc-500 font-medium">
                {isEn ? 'Checking your voucher wallet...' : 'Đang tải ví voucher của bạn...'}
              </p>
            </div>
          ) : filteredList.length === 0 ? (
            <div className="py-12 text-center px-4 space-y-3">
              <div className="w-14 h-14 bg-zinc-100 rounded-full flex items-center justify-center mx-auto text-zinc-400">
                <Ticket className="w-7 h-7" />
              </div>
              <h4 className="font-bold text-zinc-800 text-sm">
                {searchQuery
                  ? isEn
                    ? 'No vouchers match your search'
                    : 'Không tìm thấy voucher phù hợp'
                  : activeTab === 'personal'
                    ? !isLoggedIn
                      ? isEn
                        ? 'Sign in to access your personal vouchers'
                        : 'Đăng nhập để xem ví voucher của bạn'
                      : isEn
                        ? 'You do not have any personal vouchers yet'
                        : 'Bạn chưa có voucher cá nhân nào trong ví'
                    : isEn
                      ? 'No active store promotions available'
                      : 'Hiện chưa có mã ưu đãi công khai nào'}
              </h4>
              <p className="text-xs text-zinc-500 max-w-xs mx-auto">
                {activeTab === 'personal' && isLoggedIn
                  ? isEn
                    ? 'Spin the lucky wheel or participate in loyalty rewards to win exclusive vouchers!'
                    : 'Tham gia Vòng quay may mắn hoặc tích lũy điểm thành viên để nhận voucher độc quyền!'
                  : ''}
              </p>
              {activeTab === 'personal' && !isLoggedIn && (
                <Link
                  href="/sign-in"
                  className="inline-block mt-2 px-5 py-2 bg-black text-white text-xs font-bold rounded-xl hover:bg-zinc-800 transition-colors"
                >
                  {isEn ? 'Sign In Now' : 'Đăng nhập ngay'}
                </Link>
              )}
            </div>
          ) : (
            filteredList.map((item) => {
              const isCurrentlyApplied =
                appliedCode && appliedCode.toUpperCase() === item.code.toUpperCase();
              const remainingToEligible = Math.max(item.minOrderValue - currentSubtotal, 0);

              return (
                <div
                  key={`${item.type}-${item.id}-${item.code}`}
                  className={`relative rounded-2xl border transition-all overflow-hidden flex flex-col sm:flex-row bg-white shadow-xs ${
                    isCurrentlyApplied
                      ? 'border-emerald-500 ring-2 ring-emerald-500/20 bg-emerald-50/20'
                      : item.isEligible
                        ? 'border-zinc-200 hover:border-black hover:shadow-md'
                        : 'border-zinc-200/60 opacity-70 bg-zinc-50/60'
                  }`}
                >
                  {/* Left Ticket Header */}
                  <div
                    className={`p-4 sm:w-36 flex flex-col justify-center items-center text-center shrink-0 border-b sm:border-b-0 sm:border-r ${
                      isCurrentlyApplied
                        ? 'bg-emerald-600 text-white'
                        : item.isEligible
                          ? 'bg-black text-white'
                          : 'bg-zinc-200 text-zinc-600'
                    }`}
                  >
                    <span className="text-[10px] font-black uppercase tracking-wider opacity-80">
                      {item.discountType === 'percent'
                        ? isEn
                          ? 'DISCOUNT'
                          : 'GIẢM GIÁ'
                        : isEn
                          ? 'VOUCHER'
                          : 'TIỀN MẶT'}
                    </span>
                    <span className="text-xl sm:text-2xl font-black mt-0.5">
                      {item.discountType === 'percent'
                        ? `${item.discountValue}%`
                        : `${(item.discountValue / 1000).toLocaleString('vi-VN')}K`}
                    </span>
                    {item.maxDiscountAmount && item.discountType === 'percent' && (
                      <span className="text-[9px] opacity-80 mt-0.5">
                        Tối đa {(item.maxDiscountAmount / 1000).toLocaleString('vi-VN')}k
                      </span>
                    )}
                  </div>

                  {/* Body Content */}
                  <div className="p-4 flex-1 flex flex-col justify-between space-y-2">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono font-black text-sm text-zinc-900 tracking-wider bg-zinc-100 px-2 py-0.5 rounded-md border border-zinc-200">
                          {item.code}
                        </span>
                        {item.type === 'personal' && (
                          <span className="text-[10px] font-bold bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full">
                            {isEn ? 'Exclusive' : 'Ví của bạn'}
                          </span>
                        )}
                      </div>

                      <p className="text-xs font-semibold text-zinc-700 mt-1.5 line-clamp-1">
                        {item.description}
                      </p>

                      <div className="text-[11px] text-zinc-500 space-y-0.5 mt-1">
                        <p>
                          {isEn ? 'Min. spend:' : 'Đơn tối thiểu:'}{' '}
                          <span
                            className={`font-bold ${
                              remainingToEligible > 0 ? 'text-rose-600' : 'text-zinc-800'
                            }`}
                          >
                            {formatCurrency(item.minOrderValue)}
                          </span>
                        </p>

                        {/* Estimated Savings */}
                        {item.isEligible && item.potentialDiscount > 0 && (
                          <p className="text-emerald-600 font-bold flex items-center gap-1">
                            <Sparkles className="w-3 h-3" />
                            {isEn ? 'Estimated savings:' : 'Tiết kiệm ước tính:'}{' '}
                            <span>-{formatCurrency(item.potentialDiscount)}</span>
                          </p>
                        )}

                        {/* Ineligible Warning */}
                        {!item.isEligible && (
                          <p className="text-rose-600 font-medium text-[10px] flex items-center gap-1 mt-1">
                            <AlertCircle className="w-3 h-3 shrink-0" />
                            {item.ineligibleReason ||
                              (remainingToEligible > 0
                                ? isEn
                                  ? `Add ${formatCurrency(remainingToEligible)} more to use`
                                  : `Mua thêm ${formatCurrency(remainingToEligible)} để áp dụng`
                                : '')}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Footer / Expiry & Button */}
                    <div className="pt-2 border-t border-zinc-100 flex items-center justify-between gap-2">
                      <span className="text-[10px] text-zinc-400 flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {item.validUntil
                          ? `${isEn ? 'Exp:' : 'HSD:'} ${formatDate(item.validUntil)}`
                          : isEn
                            ? 'No expiry'
                            : 'Không thời hạn'}
                      </span>

                      {isCurrentlyApplied ? (
                        <span className="text-xs font-bold text-emerald-600 flex items-center gap-1">
                          <Check className="w-4 h-4" />
                          {isEn ? 'Applied' : 'Đang dùng'}
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={!item.isEligible}
                          onClick={() => {
                            onSelectVoucher(item.code);
                            onClose();
                          }}
                          className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all ${
                            item.isEligible
                              ? 'bg-black text-white hover:bg-zinc-800 hover:scale-105 active:scale-95 shadow-xs'
                              : 'bg-zinc-100 text-zinc-400 cursor-not-allowed'
                          }`}
                        >
                          {isEn ? 'Apply' : 'Áp dụng'}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Modal Footer Note */}
        <div className="p-4 bg-zinc-50 border-t border-zinc-100 flex items-center justify-between text-xs text-zinc-500">
          <span className="flex items-center gap-1">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            {isEn ? 'Auto-calculates maximum savings' : 'Tự động tính toán mức giảm tối đa'}
          </span>
          <button onClick={onClose} className="font-bold text-black hover:underline">
            {isEn ? 'Close' : 'Đóng'}
          </button>
        </div>
      </div>
    </div>
  );
}
