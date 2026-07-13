'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import LanguageSwitcher from '../ui/LanguageSwitcher';
import { useLanguage } from '@/contexts/LanguageContext';
import { Twitter, Facebook, Youtube, Instagram, MapPin } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Form, FormControl, FormField, FormItem, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';

function getPublicFooterHref(href?: string) {
  if (!href) return '#';
  if (href === '/orders' || href.startsWith('/orders?') || href.startsWith('/orders/')) {
    return '/order-lookup';
  }
  if (href === '/wishlist' || href.startsWith('/wishlist?') || href.startsWith('/wishlist/')) {
    return '/sign-in?returnUrl=/wishlist';
  }
  if (href === '/account' || href.startsWith('/account?') || href.startsWith('/account/')) {
    return '/sign-in?returnUrl=/account/settings';
  }
  return href;
}

/**
 * Footer Component
 * Hiển thị phần chân trang của toàn bộ website.
 * Chứa các liên kết quan trọng, form đăng ký nhận bản tin (newsletter),
 * thông tin mạng xã hội và cài đặt đa ngôn ngữ.
 */
const Footer = () => {
  // Lấy hàm dịch thuật (t) từ ngữ cảnh ngôn ngữ
  const { t, language } = useLanguage();

  // Trạng thái isMounted đảm bảo component đã render xong trên client để tránh lỗi Hydration mismatch
  const [isMounted, setIsMounted] = useState(false);
  const [dynamicData, setDynamicData] = useState<any>(null);

  // Các state quản lý form gửi email đăng ký nhận bản tin
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState<'success' | 'error'>('success');

  // Chạy một lần khi component mount
  useEffect(() => {
    setIsMounted(true);

    // Fetch dynamic site data (menus, social links)
    const fetchSiteData = async () => {
      try {
        const response = await fetch('/api/site-data');
        const result = await response.json();
        if (result.success) {
          setDynamicData(result.data);
        }
      } catch (err) {
        console.error('Error fetching footer data:', err);
      }
    };

    fetchSiteData();
  }, []);

  // Schema Validation (Xác thực dữ liệu form sử dụng thư viện Zod)
  const formSchema = z.object({
    email: z.string().email({
      message: t.common.error || 'Email không hợp lệ.',
    }),
  });

  // Khởi tạo Form handler dựa vào schema
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      email: '', // Giá trị mặc định khi form rỗng
    },
  });

  // Hàm xử lý khi người dùng submit form đăng ký email
  const onNewsletterSubmit = async (values: z.infer<typeof formSchema>) => {
    setLoading(true);
    setMessage('');

    try {
      // Gọi API nội bộ /api/newsletter
      const response = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: values.email }),
      });

      const data = await response.json();

      // Cập nhật thông báo phản hồi dựa trên kết quả trả về
      if (data.success) {
        form.reset();
        setMessage(data.message);
        setMessageType('success');
      } else {
        setMessage(data.message);
        setMessageType('error');
      }
    } catch (error) {
      // Báo lỗi tổng quát nếu có vấn đề về kết nối mạng/server
      setMessage(t.common.error);
      setMessageType('error');
    } finally {
      setLoading(false);
      // Xóa dòng thông báo sau 5 giây để giao diện sạch sẽ
      setTimeout(() => setMessage(''), 5000);
    }
  };

  // Đối tượng chứa toàn bộ các link ở Footer phân chia theo từng danh mục
  const footerLinks = {
    featured: [
      { name: 'Air Force 1', href: '/search?q=Air%20Force%201' },
      { name: 'Jordan 1', href: '/search?q=Jordan%201' },
      { name: 'Air Max Dn', href: '/search?q=Air%20Max' },
      { name: 'Vomero', href: '/search?q=Vomero' },
    ],
    shoes: [
      { name: 'All Shoes', href: '/shoes' },
      { name: 'Jordan Shoes', href: '/shoes?brand=jordan' },
      { name: 'Running Shoes', href: '/shoes?sport=running' },
      { name: 'Basketball Shoes', href: '/shoes?sport=basketball' },
    ],
    clothing: [
      { name: 'All Clothing', href: '/clothing' },
      { name: 'Tops & T-Shirts', href: '/clothing?type=tops' },
      { name: 'Shorts', href: '/clothing?type=shorts' },
      { name: 'Hoodies & Pullovers', href: '/clothing?type=hoodies' },
    ],
    kids: [
      { name: 'Infant & Toddler Shoes', href: '/kids?age=toddler' },
      { name: 'Kids Shoes', href: '/kids?category=shoes' },
      { name: 'Kids Basketball Shoes', href: '/kids?sport=basketball' },
      { name: 'Kids Running Shoes', href: '/kids?sport=running' },
    ],
    help: [
      { name: t.footer.get_help, href: '/help' },
      { name: t.footer.order_status, href: '/order-lookup' },
      { name: t.footer.shipping, href: '/help/shipping-delivery' },
      { name: t.footer.returns, href: '/help/returns' },
      { name: t.footer.cancellation, href: '/help/order-cancellation' },
      { name: t.footer.payment_options, href: '/help/payment-options' },
      { name: t.footer.vouchers, href: '/vouchers' },
      { name: t.footer.gift_card, href: '/gift-card-balance' },
      { name: t.footer.contact, href: '/help/contact' },
    ],
    company: [
      { name: t.footer.about_toan, href: '/about' },
      { name: t.footer.news, href: '/news' },
      { name: t.footer.careers, href: '/careers' },
      { name: t.footer.investors, href: '/investors' },
      { name: t.footer.purpose, href: '/purpose' },
      { name: t.footer.sustainability, href: '/sustainability' },
    ],
    promotions: [
      { name: t.footer.students, href: '/promo/student' },
      { name: t.footer.teachers, href: '/promo/teacher' },
      { name: t.footer.birthday, href: '/promo/birthday' },
    ],
  };

  if (!isMounted) {
    return <footer className="bg-[#111] min-h-[400px]" />;
  }

  return (
    <footer className="bg-[#111] text-white pt-10">
      <div className="toan-container">
        {/* Chia lưới (Grid) thành 4 cột trên màn hình lớn */}
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-8 pb-10">
          {/* Cột 1: Các liên kết nổi bật (Featured - Larger links) */}
          <div className="space-y-4">
            <nav className="flex flex-col space-y-2">
              {dynamicData?.menus?.footer_main && dynamicData.menus.footer_main.length > 0 ? (
                dynamicData.menus.footer_main.map((link: any, idx: number) => (
                  <Link
                    key={link.id || idx}
                    href={getPublicFooterHref(link.href)}
                    className="text-white font-helvetica-medium text-sm"
                  >
                    {language === 'en' ? link.titleEn || link.title : link.title}
                  </Link>
                ))
              ) : (
                <>
                  <Link href="/store" className="text-white font-helvetica-medium text-sm">
                    {t.footer.find_store}
                  </Link>
                  <Link href="/sign-up" className="text-white font-helvetica-medium text-sm">
                    {t.footer.join_member}
                  </Link>
                  <Link href="/about" className="text-white font-helvetica-medium text-sm">
                    {t.footer.about_toan}
                  </Link>
                  <Link href="/help/contact" className="text-white font-helvetica-medium text-sm">
                    {t.footer.feedback}
                  </Link>
                </>
              )}
            </nav>
          </div>

          {/* Cột 2: Trợ giúp (GET HELP) */}
          <div className="space-y-4">
            <h3 className="font-helvetica-medium text-sm text-white">{t.footer.get_help}</h3>
            <nav className="flex flex-col space-y-2">
              {(dynamicData?.menus?.footer_help?.length > 0
                ? dynamicData.menus.footer_help
                : footerLinks.help
              ).map((link: any, idx: number) => (
                <Link
                  key={link.id || idx}
                  href={getPublicFooterHref(link.href)}
                  className="text-gray-400 hover:text-white text-xs"
                >
                  {language === 'en'
                    ? link.titleEn || link.title || link.name
                    : link.title || link.name}
                </Link>
              ))}
            </nav>
          </div>

          {/* Cột 3: Về công ty (ABOUT COMPANY) */}
          <div className="space-y-4">
            <h3 className="font-helvetica-medium text-sm text-white">{t.footer.about_toan}</h3>
            <nav className="flex flex-col space-y-2">
              {(dynamicData?.menus?.footer_company?.length > 0
                ? dynamicData.menus.footer_company
                : footerLinks.company
              ).map((link: any, idx: number) => (
                <Link
                  key={link.id || idx}
                  href={getPublicFooterHref(link.href)}
                  className="text-gray-400 hover:text-white text-xs"
                >
                  {language === 'en'
                    ? link.titleEn || link.title || link.name
                    : link.title || link.name}
                </Link>
              ))}
            </nav>
          </div>

          {/* Cột 4: Khuyến mãi và Đăng ký bản tin (PROMOTIONS & NEWSLETTER) */}
          <div className="space-y-4">
            <h3 className="font-helvetica-medium text-sm text-white">{t.footer.promotions}</h3>
            <nav className="flex flex-col space-y-2">
              {dynamicData?.menus?.footer_promos && dynamicData.menus.footer_promos.length > 0
                ? dynamicData.menus.footer_promos.map((link: any, idx: number) => (
                    <Link
                      key={link.id || idx}
                      href={getPublicFooterHref(link.href)}
                      className="text-gray-400 hover:text-white text-xs"
                    >
                      {language === 'en' ? link.titleEn || link.title : link.title}
                    </Link>
                  ))
                : footerLinks.promotions.map((link) => (
                    <Link
                      key={link.name}
                      href={link.href}
                      className="text-gray-400 hover:text-white text-xs"
                    >
                      {link.name}
                    </Link>
                  ))}
            </nav>

            {/* Newsletter Form Box */}
            <div className="pt-4 border-t border-gray-700 mt-6">
              <h4 className="font-helvetica-medium text-xs mb-2 text-white">
                {t.footer.signup_news}
              </h4>
              <p className="text-gray-400 text-xs mb-3">{t.footer.signup_desc}</p>

              <Form {...form}>
                <form onSubmit={form.handleSubmit(onNewsletterSubmit)} className="space-y-2">
                  <FormField
                    control={form.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormControl>
                          <Input
                            placeholder={t.footer.email_placeholder}
                            {...field}
                            className="bg-white text-black text-sm"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full px-4 py-2 bg-white text-black rounded-lg hover:bg-gray-200 transition disabled:opacity-50 font-medium text-sm"
                  >
                    {loading ? t.footer.subscribing : t.footer.subscribe}
                  </button>
                </form>
              </Form>

              {/* Hiển thị thông báo trạng thái Gửi Email */}
              {isMounted && message && (
                <p
                  className={`text-xs mt-2 ${messageType === 'success' ? 'text-zinc-400' : 'text-zinc-400'}`}
                >
                  {message}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Khối biểu tượng Mạng xã hội (Social Media Links) */}
        {(() => {
          const activeSocials = [
            { name: 'Facebook', icon: Facebook, href: dynamicData?.socialLinks?.facebook },
            { name: 'Instagram', icon: Instagram, href: dynamicData?.socialLinks?.instagram },
            { name: 'Twitter', icon: Twitter, href: dynamicData?.socialLinks?.twitter },
            { name: 'YouTube', icon: Youtube, href: dynamicData?.socialLinks?.youtube },
          ].filter(
            (item) =>
              item.href &&
              typeof item.href === 'string' &&
              item.href.trim() !== '' &&
              item.href !== '#'
          );

          if (activeSocials.length === 0) return null;

          return (
            <div className="flex items-center space-x-3 py-5">
              {activeSocials.map((item) => {
                const IconComponent = item.icon;
                return (
                  <a
                    key={item.name}
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={item.name}
                    className="bg-zinc-800 text-zinc-300 hover:bg-white hover:text-black rounded-full p-2.5 transition-all duration-300 shadow-xs border border-zinc-700/50 hover:scale-110 active:scale-95"
                    style={{ colorScheme: 'dark' }}
                  >
                    <IconComponent className="w-5 h-5" />
                  </a>
                );
              })}
            </div>
          );
        })()}

        {/* Khối bản quyền, Vị trí và Các chính sách (Privacy & Legal Links) */}
        <div className="py-6 border-t border-gray-700 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6 text-gray-400 text-[10px]">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 flex-wrap w-full lg:w-auto">
            <span className="flex items-center text-white break-words text-left">
              <MapPin className="w-4 h-4 flex-shrink-0" />
              <span className="ml-1 leading-normal">
                {dynamicData?.settings?.store_address || t.footer.location}
              </span>
              {dynamicData?.settings?.store_phone && (
                <span className="ml-2 text-gray-400 flex-shrink-0">
                  | {dynamicData?.settings?.store_phone}
                </span>
              )}
            </span>

            {/* Nút Đổi Ngôn Ngữ (VI/EN) */}
            <div className="flex-shrink-0 text-left">
              <LanguageSwitcher theme="dark" />
            </div>

            <span className="text-white text-left leading-normal">
              {(language === 'en'
                ? dynamicData?.settings?.copyright_text_en
                : dynamicData?.settings?.copyright_text) ||
                `© ${new Date().getFullYear()} TOAN Store, Inc. ${t.footer.rights}`}
            </span>
          </div>

          <div className="flex flex-wrap gap-x-4 gap-y-2">
            {dynamicData?.menus?.footer_bottom && dynamicData.menus.footer_bottom.length > 0 ? (
              dynamicData.menus.footer_bottom.map((link: any, idx: number) => (
                <Link
                  key={link.id || idx}
                  href={getPublicFooterHref(link.href)}
                  className="hover:text-white"
                >
                  {language === 'en' ? link.titleEn || link.title : link.title}
                </Link>
              ))
            ) : (
              // Hardcoded fallbacks
              <>
                <Link href="/guides" className="hover:text-white">
                  {t.footer.guides}
                </Link>
                <Link href="/terms" className="hover:text-white">
                  {t.footer.terms_sale}
                </Link>
                <Link href="/terms-of-use" className="hover:text-white">
                  {t.footer.terms_use}
                </Link>
                <Link href="/privacy-policy" className="hover:text-white">
                  {t.footer.privacy}
                </Link>
                <Link href="/csr" className="hover:text-white">
                  {t.footer.csr}
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
