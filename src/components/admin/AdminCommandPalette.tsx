'use client';

import { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import {
  Search,
  LayoutDashboard,
  Package,
  ShoppingCart,
  Users,
  Warehouse,
  Factory,
  ClipboardList,
  Settings,
  Shield,
  UserCog,
  BarChart3,
  Ticket,
  Zap,
  ArrowRight,
  X,
  FileText,
  BadgePercent,
  Layers,
} from 'lucide-react';

interface QuickLink {
  title: string;
  category: string;
  href: string;
  icon: any;
}

const QUICK_LINKS: QuickLink[] = [
  {
    title: 'Bảng điều khiển (Dashboard)',
    category: 'Tổng quan',
    href: '/admin/dashboard',
    icon: LayoutDashboard,
  },
  {
    title: 'Quản lý Sản phẩm (Products)',
    category: 'Hàng hóa',
    href: '/admin/products',
    icon: Package,
  },
  {
    title: 'Quản lý Đơn hàng (Orders)',
    category: 'Thương mại',
    href: '/admin/orders',
    icon: ShoppingCart,
  },
  {
    title: 'Quản lý Khách hàng (Customers)',
    category: 'Người dùng',
    href: '/admin/users',
    icon: Users,
  },
  {
    title: 'Quản lý Nhân viên (Staff)',
    category: 'Phân quyền',
    href: '/admin/staff',
    icon: UserCog,
  },
  {
    title: 'Vai trò & Phân quyền (Roles)',
    category: 'Phân quyền',
    href: '/admin/roles',
    icon: Shield,
  },
  {
    title: 'Báo cáo & Phân tích (Reports)',
    category: 'Báo cáo',
    href: '/admin/reports',
    icon: BarChart3,
  },
  {
    title: 'Quản lý Tồn kho (Inventory)',
    category: 'Hàng hóa',
    href: '/admin/inventory',
    icon: Warehouse,
  },
  {
    title: 'Nhà cung cấp (Suppliers)',
    category: 'Hàng hóa',
    href: '/admin/suppliers',
    icon: Factory,
  },
  {
    title: 'Đơn nhập hàng (Purchase Orders)',
    category: 'Hàng hóa',
    href: '/admin/purchase-orders',
    icon: ClipboardList,
  },
  { title: 'Mã giảm giá (Vouchers)', category: 'Tiếp thị', href: '/admin/vouchers', icon: Ticket },
  { title: 'Flash Sales', category: 'Tiếp thị', href: '/admin/flash-sales', icon: Zap },
  {
    title: 'Cài đặt Cửa hàng (Settings)',
    category: 'Hệ thống',
    href: '/admin/settings',
    icon: Settings,
  },
];

export default function AdminCommandPalette() {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);

  // Lắng nghe phím tắt Ctrl+K hoặc Cmd+K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Auto-focus input when modal opens
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
      setQuery('');
      setSelectedIndex(0);
    }
  }, [isOpen]);

  const filteredLinks = QUICK_LINKS.filter(
    (item) =>
      item.title.toLowerCase().includes(query.toLowerCase()) ||
      item.category.toLowerCase().includes(query.toLowerCase())
  );

  const handleSelect = (href: string) => {
    setIsOpen(false);
    router.push(href);
  };

  const handleKeyDownModal = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % Math.max(1, filteredLinks.length));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(
        (prev) => (prev - 1 + filteredLinks.length) % Math.max(1, filteredLinks.length)
      );
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filteredLinks[selectedIndex]) {
        handleSelect(filteredLinks[selectedIndex].href);
      }
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-start justify-center pt-16 px-4 animate-in fade-in duration-200">
      <div
        className="w-full max-w-2xl bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl border border-zinc-200 dark:border-zinc-800 overflow-hidden"
        onKeyDown={handleKeyDownModal}
      >
        {/* Header Search Bar */}
        <div className="flex items-center px-4 py-3 border-b border-zinc-200 dark:border-zinc-800 gap-3">
          <Search className="w-5 h-5 text-zinc-400" />
          <input
            ref={inputRef}
            type="text"
            placeholder="Tìm kiếm nhanh trang, tính năng hoặc nhập lệnh... (Ví dụ: Sản phẩm, Đơn hàng)"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            className="flex-1 bg-transparent text-zinc-900 dark:text-white placeholder-zinc-400 text-sm focus:outline-none"
          />
          <kbd className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-semibold text-zinc-500 bg-zinc-100 dark:bg-zinc-800 dark:text-zinc-400 rounded border border-zinc-200 dark:border-zinc-700">
            ESC
          </kbd>
          <button
            onClick={() => setIsOpen(false)}
            className="text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 p-1"
          >
            <X size={18} />
          </button>
        </div>

        {/* Results List */}
        <div className="max-h-96 overflow-y-auto p-2 space-y-1">
          {filteredLinks.length === 0 ? (
            <div className="py-8 text-center text-sm text-zinc-500">
              Không tìm thấy kết quả phù hợp cho "{query}"
            </div>
          ) : (
            filteredLinks.map((item, index) => {
              const Icon = item.icon;
              const isSelected = index === selectedIndex;

              return (
                <button
                  key={item.href}
                  onClick={() => handleSelect(item.href)}
                  onMouseEnter={() => setSelectedIndex(index)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-left transition-all ${
                    isSelected
                      ? 'bg-black text-white dark:bg-white dark:text-zinc-900 font-medium'
                      : 'text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`p-2 rounded-lg ${
                        isSelected
                          ? 'bg-white/20 text-white dark:bg-zinc-900/20 dark:text-zinc-900'
                          : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400'
                      }`}
                    >
                      <Icon size={18} />
                    </div>
                    <div>
                      <div className="text-sm">{item.title}</div>
                      <div
                        className={`text-[11px] ${
                          isSelected ? 'text-white/70 dark:text-zinc-600' : 'text-zinc-400'
                        }`}
                      >
                        {item.category}
                      </div>
                    </div>
                  </div>

                  <ArrowRight
                    size={16}
                    className={`transition-transform ${
                      isSelected ? 'translate-x-0.5 opacity-100' : 'opacity-0'
                    }`}
                  />
                </button>
              );
            })
          )}
        </div>

        {/* Footer shortcuts tip */}
        <div className="bg-zinc-50 dark:bg-zinc-900/50 px-4 py-2.5 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-between text-xs text-zinc-400">
          <div className="flex items-center gap-2">
            <span>Dùng phím</span>
            <kbd className="px-1.5 py-0.5 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded shadow-xs">
              ↑
            </kbd>
            <kbd className="px-1.5 py-0.5 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded shadow-xs">
              ↓
            </kbd>
            <span>để di chuyển,</span>
            <kbd className="px-1.5 py-0.5 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded shadow-xs">
              ↵
            </kbd>
            <span>để chọn</span>
          </div>
          <span>
            Bấm <strong>Ctrl + K</strong> để đóng/mở
          </span>
        </div>
      </div>
    </div>
  );
}
