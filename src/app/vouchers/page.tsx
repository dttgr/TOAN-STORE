'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { Button } from '@/components/ui/Button';
import { formatDate, formatDateTime, formatCurrency } from '@/lib/utils/date-utils';
import { toast } from 'react-hot-toast';

interface Coupon {
  id: number;
  code: string;
  description: string;
  discountType: string;
  discountValue: number;
  startsAt: string;
  endsAt: string;
  usageLimit: number | null;
  timesUsed: number;
}

interface VoucherHistory {
  id: number;
  code: string;
  description: string;
  discountAmount: number;
  orderId: number | null;
  orderNumber: string | null;
  usedAt: string;
}

export default function VouchersPage() {
  const { t, language } = useLanguage();
  const { user } = useAuth();
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [personalVouchers, setPersonalVouchers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'list' | 'history'>('list');
  const [history, setHistory] = useState<VoucherHistory[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  useEffect(() => {
    fetchCoupons();
    if (user) {
      fetchPersonalVouchers();
    }
    if (user && activeTab === 'history') {
      fetchHistory();
    }
  }, [user, activeTab]);

  const fetchCoupons = async () => {
    try {
      const response = await fetch('/api/promo-codes/available');
      const data = await response.json();
      if (data.success) {
        setCoupons(Array.isArray(data.data) ? data.data : []);
      }
    } catch (error) {
      console.error('Error fetching coupons:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchPersonalVouchers = async () => {
    try {
      const response = await fetch('/api/user/vouchers');
      const data = await response.json();
      if (data.success) {
        setPersonalVouchers(Array.isArray(data.data) ? data.data : []);
      }
    } catch (error) {
      console.error('Error fetching personal vouchers:', error);
    }
  };

  const copyToClipboard = (code: string) => {
    navigator.clipboard.writeText(code);
    toast.success(t.vouchers.copied_alert.replace('{code}', code));
  };

  const getDiscountText = (coupon: Coupon) => {
    if (coupon.discountType === 'percent') {
      return language === 'en' ? `${coupon.discountValue}% OFF` : `Giảm ${coupon.discountValue}%`;
    }
    return language === 'en'
      ? `${formatCurrency(coupon.discountValue)} OFF`
      : `Giảm ${formatCurrency(coupon.discountValue)}`;
  };

  const getUsageText = (coupon: Coupon) => {
    if (coupon.usageLimit === null) {
      return t.vouchers.limit_none;
    }
    const remaining = (coupon.usageLimit || 0) - (coupon.timesUsed || 0);
    return t.vouchers.limit_remaining
      .replace('{remaining}', String(remaining))
      .replace('{limit}', String(coupon.usageLimit));
  };

  const fetchHistory = async () => {
    if (!user) return;

    setLoadingHistory(true);
    try {
      const response = await fetch(`/api/promo-codes/history?userId=${user.id}`);
      const data = await response.json();
      if (data.success && data.data?.usageHistory) {
        setHistory(data.data.usageHistory);
      }
    } catch (error) {
      console.error('Error fetching voucher history:', error);
    } finally {
      setLoadingHistory(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-black mx-auto mb-4"></div>
          <p>{t.vouchers.loading}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white border-b">
        <div className="toan-container py-8">
          <h1 className="text-4xl font-bold mb-2">{t.vouchers.title}</h1>
          <p className="text-gray-600 mb-4">{t.vouchers.subtitle}</p>

          {user && (
            <div className="flex gap-4 border-b">
              <button
                onClick={() => setActiveTab('list')}
                className={`px-4 py-2 font-medium transition-colors ${
                  activeTab === 'list'
                    ? 'border-b-2 border-black text-black'
                    : 'text-gray-600 hover:text-black'
                }`}
              >
                {t.vouchers.tab_list}
              </button>
              <button
                onClick={() => setActiveTab('history')}
                className={`px-4 py-2 font-medium transition-colors ${
                  activeTab === 'history'
                    ? 'border-b-2 border-black text-black'
                    : 'text-gray-600 hover:text-black'
                }`}
              >
                {t.vouchers.tab_history}
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="toan-container py-8">
        {activeTab === 'list' ? (
          <div className="space-y-8">
            {/* Personal Vouchers Section */}
            {personalVouchers.length > 0 && (
              <div className="bg-zinc-900 rounded-[2rem] p-6 md:p-8 text-white shadow-2xl relative overflow-hidden border border-zinc-800">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 relative z-10">
                  <div>
                    <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/10 border border-white/15 rounded-full text-[10px] font-black uppercase tracking-widest text-zinc-300 mb-2">
                      Dành Riêng Cho Bạn
                    </div>
                    <h2 className="text-2xl font-black tracking-tight text-white uppercase">
                      Mã giảm giá cá nhân
                    </h2>
                    <p className="text-xs text-zinc-400 font-medium mt-1">
                      Mã ưu đãi quà tặng đặc biệt được phát hành riêng cho tài khoản của bạn.
                    </p>
                  </div>
                  <Link
                    href="/account/vouchers"
                    className="inline-flex items-center justify-center px-5 py-2.5 bg-white text-black text-xs font-black uppercase tracking-wider rounded-full hover:bg-zinc-200 transition-all self-start sm:self-auto shadow-sm"
                  >
                    Tủ voucher cá nhân &rarr;
                  </Link>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 relative z-10">
                  {personalVouchers.map((pv) => (
                    <div
                      key={pv.id || pv.code}
                      className="bg-white/5 border border-white/10 rounded-2xl p-6 flex flex-col justify-between hover:border-white/30 transition-all duration-300"
                    >
                      <div className="space-y-2">
                        <div className="flex justify-between items-start">
                          <span className="text-[10px] font-black uppercase tracking-widest text-emerald-400 bg-emerald-400/10 px-2.5 py-1 rounded-full border border-emerald-400/20">
                            Đặc quyền thành viên
                          </span>
                        </div>
                        <h3 className="text-3xl font-black tracking-tight text-white">
                          {pv.discountType === 'percent'
                            ? `Giảm ${pv.value}%`
                            : `Giảm ${formatCurrency(pv.value)}`}
                        </h3>
                        <p className="text-xs text-zinc-300 font-medium">
                          {pv.description || 'Ưu đãi đặc quyền dành riêng cho tài khoản của bạn'}
                        </p>
                      </div>

                      <div className="pt-5 mt-4 border-t border-white/10 flex items-center justify-between gap-4">
                        <div className="bg-black/60 border border-white/20 rounded-xl px-4 py-2 font-mono text-base font-black tracking-widest text-white">
                          {pv.code}
                        </div>
                        <button
                          onClick={() => copyToClipboard(pv.code)}
                          className="px-5 py-2.5 bg-white text-black hover:bg-zinc-200 text-xs font-black uppercase tracking-wider rounded-xl transition-all shadow-md active:scale-95"
                        >
                          Sao chép mã
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {coupons.length === 0 ? (
                <div className="col-span-full text-center py-12">
                  <p className="text-gray-600 text-lg mb-4">{t.vouchers.empty_list}</p>
                  <Link href="/">
                    <Button className="rounded-full">{t.vouchers.back_home}</Button>
                  </Link>
                </div>
              ) : (
                coupons.map((coupon) => (
                  <div
                    key={coupon.id}
                    className="bg-white rounded-lg shadow-sm border hover:shadow-md transition-shadow overflow-hidden"
                  >
                    <div className="bg-gradient-to-r from-black to-gray-800 text-white p-6">
                      <div className="text-3xl font-bold mb-2">{getDiscountText(coupon)}</div>
                      <div className="text-sm opacity-90">{coupon.description}</div>
                    </div>

                    <div className="p-6">
                      <div className="mb-4">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm text-gray-600">{t.vouchers.code_label}</span>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => copyToClipboard(coupon.code)}
                            className="text-zinc-600 hover:text-zinc-800 hover:bg-zinc-50 h-auto p-0 px-2"
                          >
                            {t.vouchers.copy_btn}
                          </Button>
                        </div>
                        <div className="bg-zinc-50 border border-zinc-200/80 rounded-xl px-4 py-3 text-center shadow-2xs">
                          <span className="text-xl font-black tracking-widest text-zinc-900">
                            {coupon.code}
                          </span>
                        </div>
                      </div>

                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span className="text-gray-600">
                            {language === 'en' ? 'Validity:' : 'Hiệu lực:'}
                          </span>
                          <span className="font-medium text-right">
                            {!coupon.startsAt && !coupon.endsAt
                              ? t.vouchers.unlimited
                              : coupon.startsAt && !coupon.endsAt
                                ? t.vouchers.valid_from.replace(
                                    '{date}',
                                    formatDate(coupon.startsAt)
                                  )
                                : !coupon.startsAt && coupon.endsAt
                                  ? t.vouchers.valid_to.replace('{date}', formatDate(coupon.endsAt))
                                  : `${formatDate(coupon.startsAt)} - ${formatDate(coupon.endsAt)}`}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">{t.vouchers.quantity}</span>
                          <span className="font-medium">{getUsageText(coupon)}</span>
                        </div>
                      </div>

                      <div className="mt-4 pt-4 border-t border-zinc-100">
                        <Link
                          href={user ? '/checkout' : '/sign-in?returnUrl=/checkout'}
                          prefetch={!!user}
                        >
                          <Button className="w-full rounded-full font-bold shadow-sm py-3">
                            {t.vouchers.use_now}
                          </Button>
                        </Link>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="mt-12 bg-white rounded-lg shadow-sm border p-8">
              <h2 className="text-2xl font-helvetica-medium mb-4">{t.vouchers.guide_title}</h2>
              <ul className="space-y-3 text-gray-600">
                <li className="flex items-start">
                  <span className="text-black font-bold mr-2">1.</span>
                  <span>{t.vouchers.guide_step_1}</span>
                </li>
                <li className="flex items-start">
                  <span className="text-black font-bold mr-2">2.</span>
                  <span>{t.vouchers.guide_step_2}</span>
                </li>
                <li className="flex items-start">
                  <span className="text-black font-bold mr-2">3.</span>
                  <span>{t.vouchers.guide_step_3}</span>
                </li>
                <li className="flex items-start">
                  <span className="text-black font-bold mr-2">4.</span>
                  <span>{t.vouchers.guide_step_4}</span>
                </li>
              </ul>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow-sm border p-8">
            <h2 className="text-2xl font-helvetica-medium mb-6">{t.vouchers.history_title}</h2>

            {loadingHistory ? (
              <div className="text-center py-12">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-black mx-auto mb-4"></div>
                <p className="text-gray-600">{t.vouchers.loading_history}</p>
              </div>
            ) : history.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-gray-600 text-lg mb-4">{t.vouchers.empty_history}</p>
                <Link href="/vouchers">
                  <Button
                    className="rounded-full font-bold px-6"
                    onClick={() => setActiveTab('list')}
                  >
                    {t.vouchers.tab_list}
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {history.map((item) => (
                  <div
                    key={item.id}
                    className="border rounded-2xl p-6 hover:shadow-md transition-all bg-white"
                  >
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <div className="flex items-center gap-2 mb-2">
                          <span className="font-bold text-lg text-zinc-900">{item.code}</span>
                          <span className="px-3 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs rounded-full font-bold">
                            {t.vouchers.used_status}
                          </span>
                        </div>
                        <p className="text-gray-600">{item.description}</p>
                        {item.orderNumber && (
                          <Link
                            href={`/orders/${item.orderNumber}`}
                            className="text-sm font-semibold text-black hover:underline mt-2 inline-block"
                          >
                            {t.vouchers.view_order.replace(
                              '{orderNumber}',
                              String(item.orderNumber)
                            )}
                          </Link>
                        )}
                      </div>
                      <div className="text-right">
                        <p className="text-lg font-black text-emerald-600">
                          -{formatCurrency(item.discountAmount)}
                        </p>
                        <p className="text-sm text-gray-500 mt-1">{formatDateTime(item.usedAt)}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
