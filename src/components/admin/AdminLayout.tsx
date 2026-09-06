'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Menu,
  X,
  LayoutDashboard,
  User,
  Package,
  Ruler,
  FolderTree,
  Warehouse,
  Truck,
  ShoppingCart,
  RotateCcw,
  Users,
  Star,
  Shield,
  KeyRound,
  Mail,
  History,
  Trash2,
  Gift,
  Phone,
  DatabaseZap,
  Database,
  Heart,
  HelpCircle,
  Ticket,
  Zap,
  Image,
  ImageIcon,
  BadgePercent,
  Newspaper,
  Briefcase,
  Headphones,
  FileText,
  Navigation,
  Layout,
  Search,
  Lock,
  BarChart3,
  Bot,
  Settings,
  Store,
  Factory,
  ClipboardList,
  ChevronDown,
  Award,
  ArrowRightLeft,
  Layers,
  BrainCircuit,
  UserCog,
  LogOut,
  Send,
} from 'lucide-react';
import { useAdminAuth } from '@/contexts/AdminAuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { AdminErrorBoundary } from './AdminErrorBoundary';
import AdminCommandPalette from './AdminCommandPalette';
import AdminLivePresence from './AdminLivePresence';
import NetworkStatusChip from './NetworkStatusChip';
import AdminExportJobsDrawer from './AdminExportJobsDrawer';

// ─────────────────────────────────────────────────────────────────────────────
// NAV STRUCTURE — grouped with icons & permissions
// ─────────────────────────────────────────────────────────────────────────────

interface NavItem {
  name: string;
  nameEn: string;
  href: string;
  icon: React.ElementType;
  permission?: string;
}

interface NavGroup {
  label: string;
  labelEn: string;
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Tổng quan',
    labelEn: 'Overview',
    items: [
      {
        name: 'Bảng điều khiển',
        nameEn: 'Dashboard',
        href: '/admin/dashboard',
        icon: LayoutDashboard,
      },
      { name: 'Hồ sơ cá nhân', nameEn: 'My Profile', href: '/admin/profile', icon: User },
    ],
  },
  {
    label: 'Hàng hoá',
    labelEn: 'Merchandise',
    items: [
      {
        name: 'Sản phẩm',
        nameEn: 'Products',
        href: '/admin/products',
        icon: Package,
        permission: 'read:products',
      },
      {
        name: 'Danh mục',
        nameEn: 'Categories',
        href: '/admin/categories',
        icon: FolderTree,
        permission: 'read:categories',
      },
      {
        name: 'Bảng quy đổi Size',
        nameEn: 'Size Charts',
        href: '/admin/size-charts',
        icon: Ruler,
        permission: 'read:size_charts',
      },
      {
        name: 'Kho hàng',
        nameEn: 'Inventory',
        href: '/admin/inventory',
        icon: Warehouse,
        permission: 'read:inventory',
      },
      {
        name: 'Nhà cung cấp',
        nameEn: 'Suppliers',
        href: '/admin/suppliers',
        icon: Factory,
        permission: 'read:suppliers',
      },
      {
        name: 'Đơn nhập hàng (PO)',
        nameEn: 'Purchase Orders',
        href: '/admin/purchase-orders',
        icon: ClipboardList,
        permission: 'read:suppliers',
      },
    ],
  },
  {
    label: 'Thương mại',
    labelEn: 'Commerce',
    items: [
      {
        name: 'Đơn hàng',
        nameEn: 'Orders',
        href: '/admin/orders',
        icon: ShoppingCart,
        permission: 'read:orders',
      },
      {
        name: 'Cửa hàng',
        nameEn: 'Stores',
        href: '/admin/stores',
        icon: Store,
        permission: 'read:stores',
      },
      {
        name: 'Vận chuyển & Phí ship',
        nameEn: 'Shipping & Delivery',
        href: '/admin/shipping',
        icon: Truck,
        permission: 'read:shipping',
      },
      {
        name: 'Hoàn tiền',
        nameEn: 'Refunds',
        href: '/admin/refunds',
        icon: RotateCcw,
        permission: 'read:refunds',
      },
      {
        name: 'Đổi Trả Hàng (RMA)',
        nameEn: 'Returns & Exchanges',
        href: '/admin/returns-exchanges',
        icon: ArrowRightLeft,
        permission: 'read:returns',
      },
      {
        name: 'Báo cáo tài chính',
        nameEn: 'Financial Reports',
        href: '/admin/reports',
        icon: BarChart3,
        permission: 'read:reports',
      },
    ],
  },
  {
    label: 'Khách hàng',
    labelEn: 'Customers',
    items: [
      {
        name: 'Người dùng',
        nameEn: 'Users',
        href: '/admin/users',
        icon: Users,
        permission: 'read:users',
      },
      {
        name: 'Đánh giá',
        nameEn: 'Reviews',
        href: '/admin/reviews',
        icon: Star,
        permission: 'read:reviews',
      },
      {
        name: 'Tích điểm & Hội viên',
        nameEn: 'Loyalty & Membership',
        href: '/admin/loyalty',
        icon: Award,
        permission: 'read:users',
      },
      {
        name: 'Danh sách mong muốn',
        nameEn: 'Wishlists',
        href: '/admin/wishlist',
        icon: Heart,
        permission: 'read:users',
      },
      {
        name: 'Hỗ trợ',
        nameEn: 'Customer Support',
        href: '/admin/support',
        icon: Headphones,
        permission: 'read:support',
      },
      {
        name: 'Liên hệ',
        nameEn: 'Contacts',
        href: '/admin/contact',
        icon: Phone,
        permission: 'read:contact',
      },
    ],
  },
  {
    label: 'Marketing',
    labelEn: 'Marketing',
    items: [
      {
        name: 'Flash Sales',
        nameEn: 'Flash Sales',
        href: '/admin/flash-sales',
        icon: Zap,
        permission: 'read:flash_sales',
      },
      {
        name: 'Voucher',
        nameEn: 'Vouchers',
        href: '/admin/vouchers',
        icon: Ticket,
        permission: 'read:vouchers',
      },
      {
        name: 'Chiến dịch giảm giá',
        nameEn: 'Discount Campaigns',
        href: '/admin/marketing/discounts',
        icon: BadgePercent,
        permission: 'read:vouchers',
      },
      {
        name: 'Combo & Gói sản phẩm',
        nameEn: 'Combos & Bundles',
        href: '/admin/combos',
        icon: Layers,
        permission: 'read:combos',
      },
      {
        name: 'Thẻ quà tặng',
        nameEn: 'Gift Cards',
        href: '/admin/gift-cards',
        icon: Gift,
        permission: 'read:gift_cards',
      },
      {
        name: 'Banner',
        nameEn: 'Banners',
        href: '/admin/banners',
        icon: Image,
        permission: 'read:banners',
      },
      {
        name: 'Bản tin Marketing',
        nameEn: 'Newsletters',
        href: '/admin/marketing/newsletter',
        icon: Mail,
        permission: 'read:vouchers',
      },
      {
        name: 'Giới thiệu & Thưởng (Referral)',
        nameEn: 'Referral Program',
        href: '/admin/referrals',
        icon: Gift,
        permission: 'read:vouchers',
      },
    ],
  },
  {
    label: 'Nội dung',
    labelEn: 'Content',
    items: [
      {
        name: 'Tin tức',
        nameEn: 'News',
        href: '/admin/news',
        icon: Newspaper,
        permission: 'read:news',
      },
      {
        name: 'Câu hỏi thường gặp',
        nameEn: 'FAQs',
        href: '/admin/faqs',
        icon: HelpCircle,
        permission: 'read:faqs',
      },
      {
        name: 'Tuyển dụng',
        nameEn: 'Careers',
        href: '/admin/careers',
        icon: Briefcase,
        permission: 'read:careers',
      },
      {
        name: 'Trang nội dung (CMS)',
        nameEn: 'CMS Pages',
        href: '/admin/pages',
        icon: FileText,
        permission: 'read:pages',
      },
      {
        name: 'Quản lý Menu',
        nameEn: 'Menu Manager',
        href: '/admin/menus',
        icon: Navigation,
        permission: 'read:pages',
      },
      {
        name: 'Nội dung trang',
        nameEn: 'Page Content',
        href: '/admin/page-content',
        icon: Layout,
        permission: 'read:pages',
      },
      {
        name: 'Thư viện Media',
        nameEn: 'Media Gallery',
        href: '/admin/media',
        icon: ImageIcon,
        permission: 'read:media',
      },
      {
        name: 'Cấu hình SEO',
        nameEn: 'SEO Settings',
        href: '/admin/seo',
        icon: Search,
        permission: 'read:settings',
      },
    ],
  },
  {
    label: 'Hệ thống',
    labelEn: 'System',
    items: [
      {
        name: 'Nhân viên',
        nameEn: 'Staff Members',
        href: '/admin/staff',
        icon: UserCog,
        permission: 'read:staff',
      },
      {
        name: 'Vai trò & Quyền hạn',
        nameEn: 'Roles & Permissions',
        href: '/admin/roles',
        icon: Shield,
        permission: 'read:roles',
      },
      {
        name: 'Bảo mật',
        nameEn: 'Security',
        href: '/admin/security',
        icon: Lock,
        permission: 'read:security',
      },
      {
        name: 'Cấu hình Email',
        nameEn: 'Email Templates',
        href: '/admin/settings/emails',
        icon: Mail,
        permission: 'read:settings',
      },
      {
        name: 'Trung tâm Tự động hóa',
        nameEn: 'Automation Hub',
        href: '/admin/automation',
        icon: Bot,
        permission: 'read:settings',
      },
      {
        name: 'Quản lý Telegram Bot',
        nameEn: 'Telegram Bot Hub',
        href: '/admin/telegram',
        icon: Send,
        permission: 'read:settings',
      },
      {
        name: 'Quản lý AI Chatbot',
        nameEn: 'AI Chatbot Manager',
        href: '/admin/ai-monitor',
        icon: BrainCircuit,
        permission: 'read:ai_knowledge',
      },
      {
        name: 'Quản lý API Keys',
        nameEn: 'API Keys',
        href: '/admin/settings/keys',
        icon: KeyRound,
        permission: 'read:settings',
      },
      {
        name: 'Yêu cầu dữ liệu',
        nameEn: 'Data Requests',
        href: '/admin/data-requests',
        icon: DatabaseZap,
        permission: 'read:data_requests',
      },
      {
        name: 'Sao lưu CSDL',
        nameEn: 'DB Backup Manager',
        href: '/admin/backup',
        icon: Database,
        permission: 'read:settings',
      },
      {
        name: 'Lịch sử hoạt động',
        nameEn: 'Audit Logs',
        href: '/admin/audit-logs',
        icon: History,
        permission: 'read:audit_logs',
      },
      {
        name: 'Thùng rác',
        nameEn: 'Trash Bin',
        href: '/admin/trash',
        icon: Trash2,
        permission: 'read:trash',
      },
      {
        name: 'Cài đặt',
        nameEn: 'General Settings',
        href: '/admin/settings',
        icon: Settings,
        permission: 'read:settings',
      },
    ],
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// NavGroup component (collapsible section)
// ─────────────────────────────────────────────────────────────────────────────

function SidebarGroup({
  group,
  pathname,
  language,
  defaultOpen,
  hasPermission,
}: {
  group: NavGroup;
  pathname: string;
  language: string;
  defaultOpen: boolean;
  hasPermission: (permission: string) => boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);

  // Filter items by RBAC permission
  const visibleItems = group.items.filter(
    (item) => !item.permission || hasPermission(item.permission)
  );

  if (visibleItems.length === 0) return null;

  const label = language === 'en' ? group.labelEn : group.label;

  return (
    <div className="px-3">
      {/* Section header */}
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between px-2 py-1.5 mb-1 group"
      >
        <span className="text-[10px] font-bold tracking-widest uppercase text-zinc-500 group-hover:text-zinc-300 transition-colors">
          {label}
        </span>
        <ChevronDown
          className={`w-3 h-3 text-zinc-600 group-hover:text-zinc-400 transition-all duration-200 ${open ? '' : '-rotate-90'}`}
        />
      </button>

      {/* Items */}
      {open && (
        <div className="space-y-0.5">
          {visibleItems.map((item) => {
            const isActive =
              pathname === item.href ||
              (item.href !== '/admin/dashboard' &&
                !item.href.startsWith('/admin/settings') &&
                Boolean(pathname?.startsWith(item.href)));

            const Icon = item.icon;
            const displayName = language === 'en' ? item.nameEn : item.name;

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-150 ${
                  isActive
                    ? 'bg-white text-zinc-900 shadow-sm'
                    : 'text-zinc-400 hover:bg-zinc-800 hover:text-white'
                }`}
              >
                <Icon
                  className={`w-4 h-4 flex-shrink-0 ${isActive ? 'text-zinc-900' : 'text-zinc-500'}`}
                />
                <span className="truncate">{displayName}</span>
                {isActive && (
                  <span className="ml-auto w-1.5 h-1.5 rounded-full bg-zinc-900 flex-shrink-0" />
                )}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// AdminLayout
// ─────────────────────────────────────────────────────────────────────────────

interface AdminLayoutProps {
  children: React.ReactNode;
}

export default function AdminLayout({ children }: AdminLayoutProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { admin, hasPermission, isLoading: checkingAuth } = useAdminAuth();
  const { language, setLanguage } = useLanguage();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navRef = useRef<HTMLElement>(null);

  // Preserve sidebar scroll position between navigations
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
      router.replace('/not-found');
    }
  }, [admin, checkingAuth, router]);

  // Close sidebar on navigation (mobile)
  useEffect(() => {
    setSidebarOpen(false);
  }, [pathname]);

  // Determine which groups should default open (the one containing the active route)
  const getDefaultOpen = (group: NavGroup) => {
    return group.items.some(
      (item) =>
        pathname === item.href ||
        (item.href !== '/admin/dashboard' &&
          !item.href.startsWith('/admin/settings') &&
          Boolean(pathname?.startsWith(item.href)))
    );
  };

  if (checkingAuth) {
    return (
      <div className="min-h-screen bg-zinc-100 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-zinc-900" />
          <p className="mt-3 text-sm text-zinc-500 font-medium">
            {language === 'en'
              ? 'Checking access permissions...'
              : 'Đang kiểm tra quyền truy cập...'}
          </p>
        </div>
      </div>
    );
  }

  // Check if current route requires a permission that the user lacks
  const currentRouteItem = NAV_GROUPS.flatMap((g) => g.items).find(
    (item) =>
      pathname === item.href ||
      (item.href !== '/admin/dashboard' &&
        !item.href.startsWith('/admin/settings') &&
        Boolean(pathname?.startsWith(item.href)))
  );

  const isAccessDenied =
    currentRouteItem?.permission && !hasPermission(currentRouteItem.permission);

  return (
    <div className="min-h-screen bg-zinc-100">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/60 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Mobile topbar */}
      <div className="fixed top-0 left-0 right-0 z-20 h-14 bg-zinc-950 text-white flex items-center px-4 gap-3 lg:hidden border-b border-zinc-800">
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="p-2 rounded-lg hover:bg-zinc-800 transition-colors"
          aria-label="Toggle sidebar"
        >
          {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
        <span className="text-base font-black tracking-tight">TOAN STORE</span>
        <span className="ml-1 text-[10px] font-bold text-zinc-500 uppercase tracking-widest">
          Admin
        </span>
        <div className="ml-auto">
          <button
            onClick={() => {
              const event = new KeyboardEvent('keydown', { key: 'k', ctrlKey: true });
              window.dispatchEvent(event);
            }}
            className="p-2 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white"
          >
            <Search size={16} />
          </button>
        </div>
      </div>

      <AdminCommandPalette />

      {/* ── SIDEBAR ─────────────────────────────────────────────── */}
      <aside
        className={`fixed inset-y-0 left-0 w-64 bg-zinc-950 flex flex-col z-40 transform transition-transform duration-200 ease-in-out border-r border-zinc-800/60
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0`}
      >
        {/* Logo */}
        <div className="flex items-center gap-2.5 h-16 px-5 border-b border-zinc-800/60 flex-shrink-0">
          <div className="w-7 h-7 bg-white rounded-lg flex items-center justify-center flex-shrink-0">
            <span className="text-zinc-950 text-xs font-black">T</span>
          </div>
          <Link href="/admin/dashboard" className="flex flex-col leading-none">
            <span className="text-white text-sm font-black tracking-tight">TOAN STORE</span>
            <span className="text-zinc-500 text-[10px] font-semibold uppercase tracking-widest">
              Admin Panel
            </span>
          </Link>
        </div>

        {/* Admin info chip */}
        {admin && (
          <div className="mx-3 mt-3 flex items-center gap-2.5 px-3 py-2.5 bg-zinc-900 rounded-xl border border-zinc-800/80 flex-shrink-0">
            <div className="w-7 h-7 rounded-full bg-zinc-700 flex items-center justify-center flex-shrink-0">
              <User className="w-3.5 h-3.5 text-zinc-300" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-white text-xs font-bold truncate">
                {admin.fullName || admin.username}
              </p>
              <p className="text-zinc-500 text-[10px] truncate capitalize">
                {admin.roleName || 'Admin'}
              </p>
            </div>
          </div>
        )}

        {/* Navigation */}
        <nav
          ref={navRef}
          onScroll={handleNavScroll}
          className="flex-1 overflow-y-auto py-4 space-y-5 scrollbar-thin scrollbar-thumb-zinc-800"
        >
          {NAV_GROUPS.map((group) => (
            <SidebarGroup
              key={group.label}
              group={group}
              pathname={pathname || ''}
              language={language}
              defaultOpen={getDefaultOpen(group)}
              hasPermission={hasPermission}
            />
          ))}
        </nav>

        {/* Bottom bar */}
        <div className="p-3 border-t border-zinc-800/60 space-y-2 flex-shrink-0">
          {/* Language toggle */}
          <div className="flex bg-zinc-900 rounded-lg p-0.5 border border-zinc-800">
            {(['vi', 'en'] as const).map((lang) => (
              <button
                key={lang}
                onClick={() => setLanguage(lang)}
                className={`flex-1 py-1.5 text-xs font-bold rounded-md transition-all ${
                  language === lang
                    ? 'bg-white text-zinc-900 shadow-sm'
                    : 'text-zinc-500 hover:text-zinc-300'
                }`}
              >
                {lang === 'vi' ? 'Tiếng Việt' : 'English'}
              </button>
            ))}
          </div>

          {/* Logout */}
          <button
            onClick={async () => {
              await fetch('/api/auth/logout?type=admin', { method: 'POST' });
              document.cookie = 'toan_admin_session=; Max-Age=0; path=/;';
              window.location.href = '/admin/login';
            }}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-bold bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 hover:text-rose-300 rounded-lg border border-rose-500/20 hover:border-rose-500/40 transition-all"
          >
            <LogOut className="w-4 h-4" />
            {language === 'en' ? 'Sign Out' : 'Đăng xuất'}
          </button>
        </div>
      </aside>

      {/* ── MAIN CONTENT ─────────────────────────────────────────── */}
      <div className="lg:ml-64 pt-14 lg:pt-0">
        {/* Desktop Header Topbar with Quick Search */}
        <div className="hidden lg:flex items-center justify-between px-8 py-3.5 bg-white border-b border-zinc-200/80 sticky top-0 z-10 shadow-xs">
          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                const event = new KeyboardEvent('keydown', { key: 'k', ctrlKey: true });
                window.dispatchEvent(event);
              }}
              className="flex items-center gap-3 px-4 py-2 bg-zinc-100 hover:bg-zinc-200/80 text-zinc-500 rounded-xl text-xs font-medium border border-zinc-200 transition-all w-80 justify-between shadow-inner"
            >
              <div className="flex items-center gap-2">
                <Search size={15} className="text-zinc-400" />
                <span>Tìm kiếm trang, tính năng...</span>
              </div>
              <kbd className="px-1.5 py-0.5 text-[10px] font-semibold text-zinc-500 bg-white rounded border border-zinc-200 shadow-2xs">
                Ctrl + K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-3 text-xs text-zinc-500 font-medium">
            <NetworkStatusChip />
            <AdminLivePresence />
          </div>
        </div>

        <div className="py-6 px-4 sm:px-6 lg:px-8">
          <AdminErrorBoundary>
            {isAccessDenied ? (
              <div className="min-h-[60vh] flex items-center justify-center p-4">
                <div className="max-w-md w-full bg-white p-8 rounded-3xl border border-zinc-200 text-center shadow-lg">
                  <Shield className="w-16 h-16 text-rose-500 mx-auto mb-4" />
                  <h2 className="text-2xl font-black text-zinc-900 mb-2">
                    {language === 'en' ? 'Access Denied' : 'Không có quyền truy cập'}
                  </h2>
                  <p className="text-zinc-500 text-sm mb-6">
                    {language === 'en'
                      ? 'Your account role does not have permission to view this section.'
                      : 'Tài khoản nhân viên của bạn chưa được cấp quyền truy cập vào trang này.'}
                  </p>
                  <Link
                    href="/admin/dashboard"
                    className="inline-flex items-center justify-center px-6 py-3 bg-zinc-900 text-white font-bold rounded-xl text-sm hover:bg-zinc-800 transition-all"
                  >
                    {language === 'en' ? 'Return to Dashboard' : 'Quay lại Bảng điều khiển'}
                  </Link>
                </div>
              </div>
            ) : (
              children
            )}
          </AdminErrorBoundary>
        </div>
      </div>
      {/* Floating export jobs panel — visible across all admin pages */}
      <AdminExportJobsDrawer />
    </div>
  );
}
