'use client';

import React, { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { Gift, Copy, Share2, Check, Users, Sparkles, Award } from 'lucide-react';
import { toast } from 'react-hot-toast';
import Link from 'next/link';

export default function ReferralPage() {
  const { user } = useAuth();
  const { language } = useLanguage();
  const isEn = language === 'en';
  const [copied, setCopied] = useState(false);

  const refCode = user
    ? `REF-${user.id}-${(user.firstName || user.email || 'TOAN').slice(0, 3).toUpperCase()}`
    : 'REF-GUEST';
  const refLink =
    typeof window !== 'undefined'
      ? `${window.location.origin}/signup?ref=${refCode}`
      : `https://toanstore.com/signup?ref=${refCode}`;

  const handleCopy = () => {
    navigator.clipboard.writeText(refLink);
    setCopied(true);
    toast.success(isEn ? 'Referral link copied!' : 'Đã sao chép link giới thiệu!');
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-4xl mx-auto px-4 space-y-8">
        {/* Back Link */}
        <Link
          href="/account"
          className="text-sm font-semibold text-zinc-500 hover:text-black transition-colors"
        >
          {isEn ? '← Back to Account' : '← Quay lại tài khoản'}
        </Link>

        {/* Hero Card */}
        <div className="bg-gradient-to-br from-zinc-900 via-black to-zinc-900 text-white rounded-3xl p-8 sm:p-10 shadow-2xl relative overflow-hidden">
          <div className="absolute right-0 top-0 translate-x-8 -translate-y-8 w-64 h-64 bg-amber-400/10 rounded-full blur-3xl pointer-events-none" />

          <div className="flex items-center gap-2 text-amber-400 font-extrabold text-xs tracking-wider uppercase mb-3">
            <Sparkles className="w-4 h-4 animate-spin" />
            <span>{isEn ? 'Referral Program' : 'Chương Trình Giới Thiệu Bạn Bè'}</span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-white mb-3">
            {isEn ? 'Invite Friends — Earn 50,000 ₫ Voucher' : 'Mời Bạn Bè — Nhận Voucher 50.000 ₫'}
          </h1>
          <p className="text-zinc-300 text-sm sm:text-base max-w-2xl leading-relaxed">
            {isEn
              ? 'Share your referral link with friends. When your friend completes their first order, both of you will receive a 50,000 ₫ Voucher in your wallet!'
              : 'Chia sẻ mã giới thiệu của bạn cho bạn bè. Khi người bạn đầu tiên hoàn tất đơn hàng thành công, cả 2 đều nhận ngay Voucher 50.000 ₫ vào ví!'}
          </p>

          {/* Referral Code Box */}
          <div className="mt-8 bg-zinc-800/90 border border-zinc-700/80 rounded-2xl p-4 sm:p-6 space-y-4 max-w-xl">
            <span className="text-xs text-zinc-400 font-bold uppercase tracking-wider block">
              {isEn ? 'Your Referral Code & Link' : 'Mã & Đường Link Giới Thiệu Của Bạn'}
            </span>

            <div className="flex flex-col sm:flex-row items-center gap-3">
              <div className="w-full bg-black/60 border border-zinc-700 px-4 py-3 rounded-xl font-mono text-sm font-bold text-amber-400 truncate">
                {refLink}
              </div>

              <button
                onClick={handleCopy}
                className="w-full sm:w-auto px-6 py-3 bg-amber-400 hover:bg-amber-500 text-black font-extrabold rounded-xl transition-all shadow-md flex items-center justify-center gap-2 whitespace-nowrap text-sm active:scale-95"
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {copied ? (isEn ? 'Copied' : 'Đã chép') : isEn ? 'Copy link' : 'Sao chép link'}
              </button>
            </div>
          </div>
        </div>

        {/* How it works */}
        <div className="bg-white rounded-3xl border border-zinc-100 p-8 shadow-sm space-y-6">
          <h2 className="text-xl font-black text-zinc-900 flex items-center gap-2">
            <Gift className="w-5 h-5 text-amber-500" />
            {isEn ? '3 Simple Steps to Earn Rewards' : '3 Bước Đơn Giản Nhận Quà'}
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            <div className="bg-zinc-50 rounded-2xl p-5 border border-zinc-100 space-y-2">
              <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-800 font-black text-base flex items-center justify-center">
                1
              </div>
              <h3 className="font-bold text-zinc-900 text-sm">
                {isEn ? 'Share Link with Friends' : 'Gửi Link Cho Bạn Bè'}
              </h3>
              <p className="text-xs text-zinc-500 leading-relaxed">
                {isEn
                  ? 'Send your personal referral link via Zalo, Messenger, WhatsApp, or Facebook.'
                  : 'Gửi mã hoặc đường link giới thiệu cá nhân qua Zalo, Messenger hoặc Facebook.'}
              </p>
            </div>

            <div className="bg-zinc-50 rounded-2xl p-5 border border-zinc-100 space-y-2">
              <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 font-black text-base flex items-center justify-center">
                2
              </div>
              <h3 className="font-bold text-zinc-900 text-sm">
                {isEn ? 'Friend Creates Account' : 'Bạn Bè Tạo Tài Khoản'}
              </h3>
              <p className="text-xs text-zinc-500 leading-relaxed">
                {isEn
                  ? 'Your friend signs up using your link and places their first order at TOAN Store.'
                  : 'Bạn bè đăng ký tài khoản qua đường link và mua đơn hàng đầu tiên tại TOAN Store.'}
              </p>
            </div>

            <div className="bg-zinc-50 rounded-2xl p-5 border border-zinc-100 space-y-2">
              <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-800 font-black text-base flex items-center justify-center">
                3
              </div>
              <h3 className="font-bold text-zinc-900 text-sm">
                {isEn ? 'Receive 50,000 ₫ Voucher' : 'Nhận Voucher 50.000 ₫'}
              </h3>
              <p className="text-xs text-zinc-500 leading-relaxed">
                {isEn
                  ? 'The system automatically adds 50K vouchers to both wallets upon delivery completion.'
                  : 'Hệ thống tự động cộng Voucher 50K vào kho Voucher của cả 2 bạn ngay khi đơn giao xong.'}
              </p>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="bg-white p-6 rounded-2xl border border-zinc-100 shadow-sm flex items-center gap-4">
            <div className="p-3 bg-blue-50 text-blue-600 rounded-2xl">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs text-zinc-400 font-bold uppercase">
                {isEn ? 'Friends Referred' : 'Bạn Bè Đã Giới Thiệu'}
              </p>
              <h3 className="text-2xl font-black text-zinc-900 mt-0.5">
                0 {isEn ? 'Friends' : 'Người'}
              </h3>
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-zinc-100 shadow-sm flex items-center gap-4">
            <div className="p-3 bg-emerald-50 text-emerald-600 rounded-2xl">
              <Award className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs text-zinc-400 font-bold uppercase">
                {isEn ? 'Total Rewards Earned' : 'Tổng Thưởng Đã Nhận'}
              </p>
              <h3 className="text-2xl font-black text-zinc-900 mt-0.5">0 ₫</h3>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
