'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Menu, X } from 'lucide-react';
import { useAdminAuth } from '@/contexts/AdminAuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { AdminErrorBoundary } from './AdminErrorBoundary';

const ADMIN_NAVIGATION = [
  { name: 'Bảng điều khiển', href: '/admin/dashboard' },
  { name: 'Hồ sơ cá nhân', href: '/admin/profile' },
  { name: 'Sản phẩm', href: '/admin/products' },
  { name: 'Bảng quy đổi Size', href: '/admin/size-charts' },
  { name: 'Danh mục', href: '/admin/categories' },
  { name: 'Kho hàng', href: '/admin/inventory' },
  { name: 'Nhà cung cấp', href: '/admin/suppliers' },
  { name: 'Đơn nhập hàng (PO)', href: '/admin/purchase-orders' },
  { name: 'Cửa hàng', href: '/admin/stores' },
  { name: 'Đơn hàng', href: '/admin/orders' },
  { name: 'Vận chuyển & Phí ship', href: '/admin/shipping' },
  { name: 'Hoàn tiền', href: '/admin/refunds' },
  { name: 'Người dùng', href: '/admin/users' },
  { name: 'Tích điểm & Hội viên', href: '/admin/loyalty' },
  { name: 'Nhân viên', href: '/admin/staff' },
  { name: 'Vai trò & Quyền hạn', href: '/admin/roles' },
  { name: 'Cấu hình Email', href: '/admin/settings/emails' },
  { name: 'Đánh giá', href: '/admin/reviews' },
  { name: 'Lịch sử hoạt động', href: '/admin/audit-logs' },
  { name: 'Thùng rác', href: '/admin/trash' },
  { name: 'Thẻ quà tặng', href: '/admin/gift-cards' },
  { name: 'Liên hệ', href: '/admin/contact' },
  { name: 'Yêu cầu dữ liệu', href: '/admin/data-requests' },
  { name: 'Danh sách mong muốn', href: '/admin/wishlist' },
  { name: 'Câu hỏi thường gặp', href: '/admin/faqs' },
  { name: 'Voucher', href: '/admin/vouchers' },
  { name: 'Flash Sales', href: '/admin/flash-sales' },
  { name: 'Banner', href: '/admin/banners' },
  { name: 'Thư viện Media', href: '/admin/media' },
  { name: 'Chiến dịch giảm giá', href: '/admin/marketing/discounts' },
  { name: 'Bản tin Marketing', href: '/admin/marketing/newsletter' },
  { name: 'Tin tức', href: '/admin/news' },
  { name: 'Tuyển dụng', href: '/admin/careers' },
  { name: 'Hỗ trợ', href: '/admin/support' },
  { name: 'Trang nội dung (CMS)', href: '/admin/pages' },
  { name: 'Quản lý Menu', href: '/admin/menus' },
  { name: 'Nội dung trang', href: '/admin/page-content' },
  { name: 'Cấu hình SEO', href: '/admin/seo' },
  { name: 'Bảo mật', href: '/admin/security' },
  { name: 'Báo cáo tài chính', href: '/admin/reports' },
  { name: 'Trung tâm Tự động hóa', href: '/admin/automation' },
  { name: 'Quản lý API Keys', href: '/admin/settings/keys' },
  { name: 'Cài đặt', href: '/admin/settings' },
];

const ADMIN_NAV_EN: Record<string, string> = {
  'Bảng điều khiển': 'Dashboard',
  'Hồ sơ cá nhân': 'Personal Profile',
  'Sản phẩm': 'Products',
  'Bảng quy đổi Size': 'Size Charts',
  'Danh mục': 'Categories',
  'Kho hàng': 'Inventory',
  'Nhà cung cấp': 'Suppliers',
  'Đơn nhập hàng (PO)': 'Purchase Orders (PO)',
  'Cửa hàng': 'Stores',
  'Đơn hàng': 'Orders',
  'Vận chuyển & Phí ship': 'Shipping & Delivery',
  'Hoàn tiền': 'Refunds',
  'Người dùng': 'Users',
  'Tích điểm & Hội viên': 'Loyalty & Membership',
  'Nhân viên': 'Staff Members',
  'Vai trò & Quyền hạn': 'Roles & Permissions',
  'Cấu hình Email': 'Email Templates',
  'Đánh giá': 'Reviews',
  'Lịch sử hoạt động': 'Audit Logs',
  'Thùng rác': 'Trash Bin',
  'Thẻ quà tặng': 'Gift Cards',
  'Liên hệ': 'Contacts',
  'Yêu cầu dữ liệu': 'Data Requests',
  'Danh sách mong muốn': 'Wishlists',
  'Câu hỏi thường gặp': 'FAQs',
  Voucher: 'Vouchers',
  'Flash Sales': 'Flash Sales',
  Banner: 'Banners',
  'Thư viện Media': 'Media Gallery',
  'Chiến dịch giảm giá': 'Discount Campaigns',
  'Bản tin Marketing': 'Newsletters',
  'Tin tức': 'News',
  'Tuyển dụng': 'Careers',
  'Hỗ trợ': 'Customer Support',
  'Trang nội dung (CMS)': 'CMS Pages',
  'Quản lý Menu': 'Menu Manager',
  'Nội dung trang': 'Page Content',
  'Cấu hình SEO': 'SEO Settings',
  'Bảo mật': 'Security Settings',
  'Báo cáo tài chính': 'Financial Reports',
  'Trung tâm Tự động hóa': 'Automation Hub',
  'Quản lý API Keys': 'API Keys',
  'Cài đặt': 'General Settings',
};

interface AdminLayoutProps {
  children: React.ReactNode;
}

export default function AdminLayout({ children }: AdminLayoutProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { admin, isLoading: checkingAuth } = useAdminAuth();
  const { language, setLanguage } = useLanguage();
  // [UI-01 FIX] Responsive sidebar state
  const [sidebarOpen, setSidebarOpen] = useState(false);
  // Ref để giữ scroll position của sidebar nav
  const navRef = useRef<HTMLElement>(null);

  // Khôi phục vị trí cuộn chính xác của Sidebar khi chuyển trang
  useEffect(() => {
    const savedScroll = sessionStorage.getItem('admin_sidebar_scroll');
    if (savedScroll !== null && navRef.current) {
      navRef.current.scrollTop = Number(savedScroll);
    }
  }, [pathname]);

  const handleNavScroll = (e: React.UIEvent<HTMLElement>) => {
    sessionStorage.setItem('admin_sidebar_scroll', String(e.currentTarget.scrollTop));
  };

  useEffect(() => {
    if (!checkingAuth && !admin) {
      router.replace('/admin/login');
    }
  }, [admin, checkingAuth, router]);

  // [UI-01] Đóng sidebar khi chuyển trang (mobile)
  useEffect(() => {
    setSidebarOpen(false);
  }, [pathname]);

  if (checkingAuth) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
          <p className="mt-2 text-gray-600">
            {language === 'en'
              ? 'Checking access permissions...'
              : 'Đang kiểm tra quyền truy cập...'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100">
      {/* [UI-01] Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* [UI-01] Mobile hamburger button */}
      <div className="fixed top-0 left-0 right-0 z-20 h-14 bg-black text-white flex items-center px-4 lg:hidden">
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="p-2 rounded-md hover:bg-gray-800 transition-colors"
          aria-label="Toggle sidebar"
        >
          {sidebarOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
        <span className="ml-3 text-lg font-bold">TOAN STORE</span>
      </div>

      {/* Sidebar — hidden on mobile unless toggled */}
      <div
        className={`fixed inset-y-0 left-0 w-64 bg-black text-white flex flex-col z-40 transform transition-transform duration-200 ease-in-out
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0`}
      >
        <div className="flex items-center justify-center h-16 border-b border-gray-800">
          <Link href="/admin/dashboard" className="text-xl font-bold">
            TOAN STORE Admin
          </Link>
        </div>
        <nav
          ref={navRef}
          onScroll={handleNavScroll}
          className="mt-4 space-y-1 flex-1 overflow-y-auto px-0"
        >
          {ADMIN_NAVIGATION.map((item) => {
            const isActive =
              pathname === item.href ||
              (item.href !== '/admin/dashboard' &&
                item.href !== '/admin/settings' &&
                Boolean(pathname?.startsWith(item.href)));
            const displayName =
              language === 'en' ? ADMIN_NAV_EN[item.name] || item.name : item.name;
            return (
              <Link
                key={item.name}
                href={item.href}
                className={`block px-6 py-3 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-gray-900 text-white border-l-4 border-white'
                    : 'text-gray-300 hover:bg-gray-900 hover:text-white'
                }`}
              >
                {displayName}
              </Link>
            );
          })}
        </nav>
        <div className="p-6 border-t border-gray-800 space-y-4">
          <div className="flex justify-between items-center bg-gray-900 rounded-lg p-1">
            <button
              onClick={() => setLanguage('vi')}
              className={`flex-1 text-center py-1 text-xs font-bold rounded ${
                language === 'vi' ? 'bg-white text-black' : 'text-gray-400 hover:text-white'
              }`}
            >
              Tiếng Việt
            </button>
            <button
              onClick={() => setLanguage('en')}
              className={`flex-1 text-center py-1 text-xs font-bold rounded ${
                language === 'en' ? 'bg-white text-black' : 'text-gray-400 hover:text-white'
              }`}
            >
              English
            </button>
          </div>
          <button
            onClick={async () => {
              await fetch('/api/auth/logout?type=admin', { method: 'POST' });
              document.cookie = 'toan_admin_session=; Max-Age=0; path=/;';
              window.location.href = '/admin/login';
            }}
            className="w-full px-4 py-2 text-sm bg-red-600 hover:bg-red-700 text-white rounded-md transition-colors"
          >
            Logout
          </button>
        </div>
      </div>

      {/* Main Content — [UI-03] wrapped in ErrorBoundary */}
      <div className="lg:ml-64 pt-14 lg:pt-0">
        <div className="py-6 px-4 sm:px-6 lg:px-8">
          <AdminErrorBoundary>{children}</AdminErrorBoundary>
        </div>
      </div>
    </div>
  );
}
