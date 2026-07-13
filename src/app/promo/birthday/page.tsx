'use client';

import React from 'react';
import Link from 'next/link';
import {
  Cake,
  Ticket,
  Gift,
  Sparkles,
  PartyPopper,
  HeartHandshake,
  Package,
  Target,
  Trophy,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { useLanguage } from '@/contexts/LanguageContext';

export default function BirthdayPromoPage() {
  const { language } = useLanguage();
  const isEn = language === 'en';

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.2,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { type: 'spring' as const, stiffness: 100 },
    },
  };

  return (
    <div className="min-h-screen bg-white">
      {/* Hero Section */}
      <div className="relative h-[40vh] md:h-[50vh] bg-gradient-to-r from-zinc-950 via-zinc-900 to-black text-white overflow-hidden shadow-md">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-amber-500/10 via-transparent to-transparent"></div>
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="relative toan-container h-full flex flex-col justify-center items-center text-center px-4 z-10"
        >
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 200, delay: 0.2 }}
            className="mb-4 text-amber-400 p-3 bg-white/10 backdrop-blur-md rounded-2xl border border-white/10 shadow-lg"
          >
            <Cake size={56} strokeWidth={1.75} />
          </motion.div>
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="text-3xl md:text-5xl lg:text-6xl font-extrabold mb-3 tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white via-zinc-100 to-amber-200"
          >
            {isEn ? 'BIRTHDAY OFFER' : 'ƯU ĐÃI SINH NHẬT'}
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
            className="text-base md:text-lg lg:text-xl max-w-2xl text-zinc-300 font-medium"
          >
            {isEn
              ? 'Happy Birthday! Get an exclusive 200,000₫ voucher just for you'
              : 'Chúc mừng sinh nhật! Nhận ngay voucher trị giá 200.000đ dành riêng cho bạn'}
          </motion.p>
        </motion.div>
      </div>

      {/* Benefits Section */}
      <div className="toan-container py-12 md:py-20">
        <div className="max-w-4xl mx-auto">
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-2xl md:text-3xl lg:text-4xl font-extrabold mb-6 md:mb-8 text-center text-zinc-950 tracking-tight"
          >
            {isEn ? 'Your Birthday Gifts' : 'Quà Tặng Sinh Nhật Của Bạn'}
          </motion.h2>
          <motion.div
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8 mb-12"
          >
            <motion.div
              variants={itemVariants}
              whileHover={{ y: -6 }}
              className="text-center p-8 bg-white rounded-2xl border border-zinc-200 shadow-sm hover:shadow-md transition-all"
            >
              <div className="mb-4 text-amber-600 bg-amber-50 w-16 h-16 rounded-2xl flex justify-center items-center mx-auto border border-amber-100">
                <Ticket size={32} strokeWidth={2} />
              </div>
              <div className="text-4xl md:text-5xl mb-2 font-black text-zinc-950 tracking-tight">
                200K
              </div>
              <h3 className="text-lg md:text-xl font-bold mb-2 text-zinc-900">
                {isEn ? 'Exclusive Voucher' : 'Voucher Độc Quyền'}
              </h3>
              <p className="text-sm text-zinc-500 font-medium">
                {isEn ? 'Applied for orders from 1,000,000₫' : 'Áp dụng cho đơn từ 1.000.000đ'}
              </p>
            </motion.div>
            <motion.div
              variants={itemVariants}
              whileHover={{ y: -6 }}
              className="text-center p-8 bg-white rounded-2xl border border-zinc-200 shadow-sm hover:shadow-md transition-all"
            >
              <div className="mb-4 text-emerald-600 bg-emerald-50 w-16 h-16 rounded-2xl flex justify-center items-center mx-auto border border-emerald-100">
                <Gift size={32} strokeWidth={2} />
              </div>
              <h3 className="text-lg md:text-xl font-bold mb-2 text-zinc-900">
                {isEn ? 'Special Gift' : 'Quà Đặc Biệt'}
              </h3>
              <p className="text-sm text-zinc-500 font-medium">
                {isEn
                  ? 'Free socks or a premium Nike tote bag'
                  : 'Tặng vớ hoặc túi vải cao cấp Nike'}
              </p>
            </motion.div>
            <motion.div
              variants={itemVariants}
              whileHover={{ y: -6 }}
              className="text-center p-8 bg-white rounded-2xl border border-zinc-200 shadow-sm hover:shadow-md transition-all"
            >
              <div className="mb-4 text-purple-600 bg-purple-50 w-16 h-16 rounded-2xl flex justify-center items-center mx-auto border border-purple-100">
                <Sparkles size={32} strokeWidth={2} />
              </div>
              <h3 className="text-lg md:text-xl font-bold mb-2 text-zinc-900">
                {isEn ? 'Double Points (2x)' : 'Điểm Thưởng x2'}
              </h3>
              <p className="text-sm text-zinc-500 font-medium">
                {isEn
                  ? 'Earn double points during your birthday month'
                  : 'Tích điểm gấp đôi trong suốt tháng sinh nhật'}
              </p>
            </motion.div>
          </motion.div>

          {/* How it Works */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="bg-zinc-50 rounded-2xl p-6 md:p-10 mb-8 border border-zinc-200/80"
          >
            <h2 className="text-2xl md:text-3xl font-bold mb-6 text-zinc-950">
              {isEn ? 'How to Claim Your Offer' : 'Cách Nhận Ưu Đãi'}
            </h2>
            <ol className="space-y-4 text-sm md:text-base">
              <li className="flex gap-4">
                <span className="flex-shrink-0 w-8 h-8 bg-black text-white rounded-full flex items-center justify-center font-bold text-sm shadow-xs">
                  1
                </span>
                <div>
                  <strong className="text-zinc-900">
                    {isEn ? 'Register as a TOAN Store member' : 'Đăng ký làm thành viên TOAN Store'}
                  </strong>
                  <p className="text-zinc-600 mt-0.5">
                    {isEn
                      ? 'Keep your personal details up-to-date, especially your date of birth'
                      : 'Cập nhật đầy đủ thông tin cá nhân, đặc biệt là ngày sinh của bạn'}
                  </p>
                </div>
              </li>
              <li className="flex gap-4">
                <span className="flex-shrink-0 w-8 h-8 bg-black text-white rounded-full flex items-center justify-center font-bold text-sm shadow-xs">
                  2
                </span>
                <div>
                  <strong className="text-zinc-900">
                    {isEn ? 'Receive greeting email' : 'Nhận email chúc mừng'}
                  </strong>
                  <p className="text-zinc-600 mt-0.5">
                    {isEn
                      ? 'On your birthday, you will receive a greeting email with your personal voucher code'
                      : 'Vào ngày sinh nhật, bạn sẽ nhận email chúc mừng kèm mã voucher cá nhân'}
                  </p>
                </div>
              </li>
              <li className="flex gap-4">
                <span className="flex-shrink-0 w-8 h-8 bg-black text-white rounded-full flex items-center justify-center font-bold text-sm shadow-xs">
                  3
                </span>
                <div>
                  <strong className="text-zinc-900">
                    {isEn ? 'Use the voucher' : 'Sử dụng voucher'}
                  </strong>
                  <p className="text-zinc-600 mt-0.5">
                    {isEn
                      ? 'Apply your voucher code at checkout within 30 days'
                      : 'Áp dụng mã voucher khi thanh toán trong vòng 30 ngày'}
                  </p>
                </div>
              </li>
              <li className="flex gap-4">
                <span className="flex-shrink-0 w-8 h-8 bg-black text-white rounded-full flex items-center justify-center font-bold text-sm shadow-xs">
                  4
                </span>
                <div>
                  <strong className="text-zinc-900">
                    {isEn ? 'Get gifts & double points' : 'Nhận quà và điểm thưởng'}
                  </strong>
                  <p className="text-zinc-600 mt-0.5">
                    {isEn
                      ? 'Get a free gift with your order and double points all month long'
                      : 'Nhận quà tặng kèm đơn hàng và tích điểm gấp đôi suốt tháng sinh nhật'}
                  </p>
                </div>
              </li>
            </ol>
          </motion.div>

          {/* Birthday Month Benefits */}
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ type: 'spring', stiffness: 100 }}
            className="bg-zinc-900 text-white rounded-2xl p-6 md:p-8 mb-8 shadow-md"
          >
            <div className="flex items-center gap-3 mb-6">
              <PartyPopper className="text-amber-400" size={32} />
              <h3 className="text-xl md:text-2xl font-bold">
                {isEn ? 'Birthday Month Privileges' : 'Đặc Quyền Tháng Sinh Nhật'}
              </h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="flex items-start gap-3.5">
                <HeartHandshake className="text-amber-400 shrink-0 mt-0.5" size={24} />
                <div>
                  <strong className="block mb-0.5 text-zinc-100">
                    {isEn ? 'Priority Support' : 'Ưu tiên hỗ trợ'}
                  </strong>
                  <p className="text-sm text-zinc-400">
                    {isEn
                      ? 'Get priority support handling 24/7'
                      : 'Được ưu tiên xử lý yêu cầu hỗ trợ 24/7'}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3.5">
                <Package className="text-amber-400 shrink-0 mt-0.5" size={24} />
                <div>
                  <strong className="block mb-0.5 text-zinc-100">
                    {isEn ? 'Priority Delivery' : 'Giao hàng ưu tiên'}
                  </strong>
                  <p className="text-sm text-zinc-400">
                    {isEn
                      ? 'Fast 24h delivery within city areas'
                      : 'Giao hàng nhanh trong 24h nội thành'}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3.5">
                <Target className="text-amber-400 shrink-0 mt-0.5" size={24} />
                <div>
                  <strong className="block mb-0.5 text-zinc-100">
                    {isEn ? 'Exclusive Products' : 'Sản phẩm độc quyền'}
                  </strong>
                  <p className="text-sm text-zinc-400">
                    {isEn
                      ? 'Eligible to buy limited edition products'
                      : 'Được mua sản phẩm limited edition'}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3.5">
                <Gift className="text-amber-400 shrink-0 mt-0.5" size={24} />
                <div>
                  <strong className="block mb-0.5 text-zinc-100">
                    {isEn ? 'Free Gift Wrapping' : 'Gói quà miễn phí'}
                  </strong>
                  <p className="text-sm text-zinc-400">
                    {isEn
                      ? 'Free beautiful gift wrap for your order'
                      : 'Gói quà đẹp miễn phí cho đơn hàng'}
                  </p>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Terms */}
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            className="border-t border-zinc-200 pt-8"
          >
            <h3 className="text-lg md:text-xl font-bold mb-4 text-zinc-900">
              {isEn ? 'Terms & Conditions' : 'Điều Kiện & Điều Khoản'}
            </h3>
            <ul className="space-y-2 text-sm md:text-base text-zinc-600 font-medium">
              {isEn ? (
                <>
                  <li>• Applicable for all TOAN Store members with updated birthdate</li>
                  <li>• 200,000₫ voucher applies to orders of 1,000,000₫ or more</li>
                  <li>• Voucher is valid for 30 days starting from your birthday</li>
                  <li>• Double points apply to all orders placed during your birthday month</li>
                  <li>
                    • Free gift is shipped with order, not applicable for orders below 500,000₫
                  </li>
                  <li>• Cannot be combined with other promotions except points system</li>
                  <li>• Only one birthday voucher is issued per account per year</li>
                </>
              ) : (
                <>
                  <li>• Áp dụng cho tất cả thành viên TOAN Store có cập nhật ngày sinh</li>
                  <li>• Voucher 200.000đ áp dụng cho đơn hàng từ 1.000.000đ trở lên</li>
                  <li>• Voucher có hiệu lực 30 ngày kể từ ngày sinh nhật</li>
                  <li>• Điểm thưởng gấp đôi áp dụng cho tất cả đơn hàng trong tháng sinh nhật</li>
                  <li>
                    • Quà tặng được giao kèm đơn hàng, không áp dụng cho đơn hàng dưới 500.000đ
                  </li>
                  <li>• Không kết hợp với các chương trình khuyến mãi khác trừ tích điểm</li>
                  <li>• Mỗi tài khoản chỉ nhận 1 voucher sinh nhật/năm</li>
                </>
              )}
            </ul>
          </motion.div>

          {/* CTA */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mt-12"
          >
            <Link
              href="/sign-up"
              className="inline-block bg-black text-white hover:bg-zinc-800 px-10 md:px-14 py-4 rounded-full font-bold transition-all text-base shadow-lg hover:shadow-xl hover:scale-[1.02] active:scale-[0.98]"
            >
              {isEn ? 'Register Now to Get Offers' : 'Đăng Ký Ngay Để Nhận Ưu Đãi'}
            </Link>
            <p className="mt-4 text-sm text-zinc-500 font-medium">
              {isEn ? (
                <>
                  Already have an account?{' '}
                  <Link
                    href="/sign-in"
                    className="text-black font-bold underline underline-offset-4"
                  >
                    Log in
                  </Link>{' '}
                  to update your birthdate
                </>
              ) : (
                <>
                  Đã có tài khoản?{' '}
                  <Link
                    href="/sign-in"
                    className="text-black font-bold underline underline-offset-4"
                  >
                    Đăng nhập
                  </Link>{' '}
                  để cập nhật ngày sinh
                </>
              )}
            </p>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
