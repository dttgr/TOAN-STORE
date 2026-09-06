import type { Metadata } from 'next';
import './globals.css';
import { Suspense } from 'react';
import RootLayoutWrapper from '@/components/RootLayoutWrapper';
import { cookies } from 'next/headers';
import { Locale } from '@/lib/utils/dictionary';

// Import toàn bộ các Context Providers để cung cấp State Global cho ứng dụng
import { AuthProvider } from '@/contexts/AuthContext';
import { CartProvider } from '@/contexts/CartContext';
import { WishlistProvider } from '@/contexts/WishlistContext';
import { LanguageProvider } from '@/contexts/LanguageContext';
import QueryProvider from '@/components/providers/QueryProvider';
import { ComparisonProvider } from '@/contexts/ComparisonContext';
import { ModalProvider } from '@/contexts/ModalContext';
import { Toaster } from 'react-hot-toast';

// Import các Widgets và Component dùng chung toàn trang (Global Ui)
import ChatWidget from '@/components/chat/ChatWidget';
import Pixel from '@/components/analytics/Pixel';
import ScrollToTop from '@/components/ui/ScrollToTop';
import BottomNavBar from '@/components/ui/BottomNavBarWrapper';
import CookieConsent from '@/components/ui/CookieConsent';
import AccessibilityWidget from '@/components/ui/AccessibilityWidget';
import ComparisonBar from '@/components/ui/ComparisonBar';
import PushNotificationBanner from '@/components/ui/PushNotificationBanner';
import AppInstallBanner from '@/components/ui/AppInstallBanner';
import RouteProgressBar from '@/components/ui/RouteProgressBar';

/**
 * Định nghĩa Global Metadata cho SEO (Search Engine Optimization)
 * Các trang con có thể ghi đè lại giá trị thông qua tính năng template của Next.js
 */
export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'),
  title: {
    template: '%s | TOAN Store',
    default: 'TOAN Store - Nâng Tầm Phong Cách',
  },
  description:
    'TOAN Store cung cấp những sản phẩm giày và thời trang thể thao cao cấp, mang lại cảm hứng cho mọi vận động viên.',
  icons: {
    icon: '/icons/icon-192x192.png',
    apple: '/icons/icon-512x512.png',
  },
  openGraph: {
    title: 'TOAN Store',
    description: 'Nơi mua sắm sản phẩm thể thao cao cấp nhất tại TOAN Store.',
    url: process.env.NEXT_PUBLIC_APP_URL,
    siteName: 'TOAN Store',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
      },
    ],
    locale: 'vi_VN',
    type: 'website',
  },
  keywords: [
    'toan store',
    'giày thể thao',
    'giày chạy bộ',
    'thời trang thể thao',
    'TOAN Store vietnam',
  ],
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'TOAN Store',
  },
  other: {
    'mobile-web-app-capable': 'yes',
  },
};

/**
 * RootLayout Component
 * Đây là khung sườn bao bọc toàn bộ component trong project Next.js.
 * Tất cả các trang sẽ được render lồng vào bên trong tham số {children}.
 */
export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookieStore = await cookies();
  const defaultLanguage = (cookieStore.get('language')?.value || 'vi') as Locale;

  return (
    // suppressHydrationWarning giúp bỏ qua lỗi chênh lệch giao diện SSR và CSR ban đầu
    <html lang={defaultLanguage === 'en' ? 'en' : 'vi'} suppressHydrationWarning>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=5.0" />
        <meta httpEquiv="x-ua-compatible" content="ie=edge" />
        <meta name="theme-color" content="#000000" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="TOAN Store" />
        <link rel="manifest" href="/manifest.json" />
        <link rel="apple-touch-icon" href="/icons/icon-192x192.png" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@graph': [
                {
                  '@type': 'Organization',
                  '@id': `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/#organization`,
                  name: 'TOAN Store',
                  url: process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
                  logo: `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/icons/icon-512x512.png`,
                  sameAs: ['https://facebook.com', 'https://instagram.com'],
                },
                {
                  '@type': 'WebSite',
                  '@id': `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/#website`,
                  url: process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
                  name: 'TOAN Store',
                  publisher: {
                    '@id': `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/#organization`,
                  },
                  potentialAction: {
                    '@type': 'SearchAction',
                    target: `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/search?q={search_term_string}`,
                    'query-input': 'required name=search_term_string',
                  },
                },
              ],
            }).replace(/</g, '\\u003c'),
          }}
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function () {
                try {
                  var mode = localStorage.getItem('toan_theme') || 'light';
                  var dark = mode === 'dark' || (mode === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
                  document.documentElement.classList.toggle('dark', dark);
                  document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
                } catch (e) {}
                try {
                  var attr = 'fdprocessedid';
                  var clean = function (root) {
                    if (!root) return;
                    if (root.nodeType === 1 && root.hasAttribute && root.hasAttribute(attr)) {
                      root.removeAttribute(attr);
                    }
                    if (!root.querySelectorAll) return;
                    var nodes = root.querySelectorAll('[' + attr + ']');
                    for (var i = 0; i < nodes.length; i += 1) {
                      nodes[i].removeAttribute(attr);
                    }
                  };
                  clean(document);
                  var observer = new MutationObserver(function (mutations) {
                    for (var i = 0; i < mutations.length; i += 1) {
                      var mutation = mutations[i];
                      if (
                        mutation.type === 'attributes' &&
                        mutation.target &&
                        mutation.target.removeAttribute
                      ) {
                        mutation.target.removeAttribute(attr);
                      }
                      for (var j = 0; j < mutation.addedNodes.length; j += 1) {
                        clean(mutation.addedNodes[j]);
                      }
                    }
                  });
                  observer.observe(document.documentElement, {
                    attributes: true,
                    attributeFilter: [attr],
                    childList: true,
                    subtree: true
                  });
                  window.addEventListener('load', function () {
                    window.setTimeout(function () {
                      clean(document);
                      observer.disconnect();
                    }, 15000);
                  }, { once: true });
                } catch (e) {}
              })();
            `,
          }}
        />
      </head>

      <body className="overflow-x-hidden" suppressHydrationWarning>
        {/* Lớp bọc bảo mật và quản lý thông tin User */}
        <AuthProvider>
          {/* Lớp bọc Đa Ngôn Ngữ (VI/EN) */}
          <LanguageProvider defaultLanguage={defaultLanguage}>
            {/* Lớp bọc quản lý Modal toàn cục */}
            <ModalProvider>
              {/* Lớp bọc quản lý Fetching/Caching data của React Query */}
              <QueryProvider>
                {/* Lớp bọc quản lý trạng thái Giỏ Hàng (Cart) */}
                <CartProvider>
                  {/* Lớp bọc quản lý Yêu thích (Wishlist) */}
                  <WishlistProvider>
                    {/* Lớp bọc tính năng So sánh sản phẩm (Tối đa 4 sản phẩm) */}
                    <ComparisonProvider>
                      {/* Shell Component chứa Header và Footer chung */}
                      <RootLayoutWrapper>
                        {/* Vị trí render của các pages con (VD: Trang chủ, Sản phẩm...) */}
                        {children}
                      </RootLayoutWrapper>

                      {/* Các công cụ / UI gắn fixed (Toàn cục) */}
                      <Suspense fallback={null}>
                        <ChatWidget />
                      </Suspense>

                      {/* Lazy-load logic đo lường Analytics (Meta Pixel / Google) */}
                      <Suspense fallback={null}>
                        <Pixel />
                      </Suspense>

                      <ScrollToTop />
                      <BottomNavBar />
                      <CookieConsent />
                      <AccessibilityWidget />
                      <PushNotificationBanner />
                      <AppInstallBanner />
                      <RouteProgressBar />

                      {/* Thanh nổi chức năng So sánh hiển thị ở cuối màn hình */}
                      <ComparisonBar />

                      {/* Toaster cho các thông báo popup */}
                      <Toaster position="top-right" reverseOrder={false} />
                    </ComparisonProvider>
                  </WishlistProvider>
                </CartProvider>
              </QueryProvider>
            </ModalProvider>
          </LanguageProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
