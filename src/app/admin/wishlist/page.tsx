'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import AdminLayout from '@/components/admin/AdminLayout';
import { formatDateTime, formatCurrency } from '@/lib/utils/date-utils';
import { useLanguage } from '@/contexts/LanguageContext';
import {
  Heart,
  Users,
  List,
  History,
  Sparkles,
  TrendingUp,
  BarChart3,
  AlertCircle,
  Search,
  Download,
  AlertTriangle,
  Zap,
  ArrowUpRight,
  UserCheck,
  RefreshCw,
} from 'lucide-react';
import AuditLogModal from '@/components/admin/AuditLogModal';

interface WishlistItem {
  id: number;
  name: string;
  sku: string;
  price: string | number;
  image_url: string;
  wishlist_count: number;
  unique_users: number;
  total_stock: number;
}

interface WishlistContainer {
  id: number;
  user_id: number;
  name: string;
  is_default: number;
  created_at: string;
  updated_at?: string;
  item_count: number;
  user_name?: string | null;
  user_email?: string | null;
  membership_tier?: string | null;
}

export default function AdminWishlistPage() {
  const { language } = useLanguage();
  const isEn = language === 'en';

  const [items, setItems] = useState<WishlistItem[]>([]);
  const [wishlists, setWishlists] = useState<WishlistContainer[]>([]);
  const [summary, setSummary] = useState<{
    total_wishlists: number;
    total_wishlist_items: number;
    total_users_with_wishlist: number;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  // Audit Log State
  const [isLogOpen, setIsLogOpen] = useState(false);

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    fetchWishlistStats();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, debouncedSearch]);

  const fetchWishlistStats = async () => {
    setLoading(true);
    setRefreshing(true);
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '20',
        t: Date.now().toString(), // Prevents HTTP caching
      });
      if (debouncedSearch) {
        params.append('search', debouncedSearch);
      }

      const response = await fetch(`/api/admin/wishlist?${params}`, {
        cache: 'no-store',
      });
      const data = await response.json();

      if (data.success && data.data) {
        setItems(data.data.items || []);
        setWishlists(data.data.wishlists || []);
        setSummary(data.data.summary || null);
        setTotalPages(data.data.pagination?.totalPages || 1);
      }
    } catch (error) {
      console.error('Error fetching wishlist stats:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleExportCSV = () => {
    if (items.length === 0) return;
    const headers = [
      'Product ID',
      'Name',
      'SKU',
      'Price',
      'Wishlist Count',
      'Unique Users',
      'Total Stock',
    ];
    const csvRows = [
      headers.join(','),
      ...items.map((i) =>
        [
          i.id,
          `"${i.name.replace(/"/g, '""')}"`,
          `"${i.sku}"`,
          i.price,
          i.wishlist_count,
          i.unique_users,
          i.total_stock,
        ].join(',')
      ),
    ];
    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `wishlist_analytics_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getTierBadge = (tier?: string | null) => {
    switch (tier?.toLowerCase()) {
      case 'platinum':
        return 'bg-indigo-100 text-indigo-800 border-indigo-200';
      case 'gold':
        return 'bg-amber-100 text-amber-800 border-amber-200';
      case 'silver':
        return 'bg-slate-100 text-slate-700 border-slate-200';
      default:
        return 'bg-orange-50 text-orange-700 border-orange-200';
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-zinc-900 flex items-center gap-2">
              <Heart className="w-8 h-8 text-rose-500 fill-rose-500 animate-pulse" />
              {isEn ? 'Wishlist Analytics & Demand' : 'Phân tích & Nhu cầu Wishlist'}
            </h1>
            <p className="mt-1 text-sm text-zinc-500">
              {isEn
                ? 'Track customer intent, high-demand products & optimize inventory / promotions'
                : 'Theo dõi nhu cầu mua sắm, phát hiện sản phẩm Hot & tối ưu tồn kho / khuyến mãi'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={fetchWishlistStats}
              disabled={refreshing}
              className="px-4 py-2.5 bg-white text-zinc-700 border border-zinc-200 rounded-xl hover:bg-zinc-50 transition-all font-semibold text-sm flex items-center gap-2 shadow-sm disabled:opacity-50"
              title={isEn ? 'Refresh Live Data' : 'Làm mới dữ liệu'}
            >
              <RefreshCw className={`w-4 h-4 text-zinc-500 ${refreshing ? 'animate-spin' : ''}`} />
              {isEn ? 'Refresh' : 'Làm mới'}
            </button>
            <button
              onClick={handleExportCSV}
              disabled={items.length === 0}
              className="px-4 py-2.5 bg-zinc-900 text-white rounded-xl hover:bg-black transition-all font-semibold text-sm flex items-center gap-2 shadow-sm disabled:bg-zinc-300"
            >
              <Download className="w-4 h-4" />
              {isEn ? 'Export CSV' : 'Xuất CSV'}
            </button>
            <button
              onClick={() => setIsLogOpen(true)}
              className="px-4 py-2.5 bg-white text-zinc-700 border border-zinc-200 rounded-xl hover:bg-zinc-50 transition-all font-semibold text-sm flex items-center gap-2 shadow-sm"
            >
              <History className="w-4 h-4 text-zinc-500" />
              {isEn ? 'View Logs' : 'Nhật ký Action'}
            </button>
          </div>
        </div>

        {/* Stats Grid */}
        {summary && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-gradient-to-br from-white to-zinc-50/50 rounded-3xl shadow-sm border border-zinc-100 p-6 flex items-center justify-between hover:shadow-md transition-all">
              <div>
                <p className="text-sm font-medium text-zinc-500">
                  {isEn ? 'Total Wishlists' : 'Tổng danh sách Wishlist'}
                </p>
                <p className="text-3xl font-bold text-zinc-900 mt-2">{summary.total_wishlists}</p>
              </div>
              <div className="w-12 h-12 bg-rose-50 rounded-2xl flex items-center justify-center p-3 text-rose-600">
                <Heart className="w-6 h-6 fill-rose-100" />
              </div>
            </div>
            <div className="bg-gradient-to-br from-white to-zinc-50/50 rounded-3xl shadow-sm border border-zinc-100 p-6 flex items-center justify-between hover:shadow-md transition-all">
              <div>
                <p className="text-sm font-medium text-zinc-500">
                  {isEn ? 'Total Wishlisted Items' : 'Tổng sản phẩm trong Wishlist'}
                </p>
                <p className="text-3xl font-bold text-zinc-900 mt-2">
                  {summary.total_wishlist_items}
                </p>
              </div>
              <div className="w-12 h-12 bg-amber-50 rounded-2xl flex items-center justify-center p-3 text-amber-600">
                <List className="w-6 h-6" />
              </div>
            </div>
            <div className="bg-gradient-to-br from-white to-zinc-50/50 rounded-3xl shadow-sm border border-zinc-100 p-6 flex items-center justify-between hover:shadow-md transition-all">
              <div>
                <p className="text-sm font-medium text-zinc-500">
                  {isEn ? 'Users with Wishlist' : 'Khách hàng có Wishlist'}
                </p>
                <p className="text-3xl font-bold text-zinc-900 mt-2">
                  {summary.total_users_with_wishlist}
                </p>
              </div>
              <div className="w-12 h-12 bg-indigo-50 rounded-2xl flex items-center justify-center p-3 text-indigo-600">
                <Users className="w-6 h-6" />
              </div>
            </div>
          </div>
        )}

        {/* Most Wishlisted Products */}
        <div className="bg-white rounded-3xl shadow-sm border border-zinc-100 overflow-hidden">
          <div className="px-6 py-4 border-b border-zinc-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <h2 className="text-lg font-bold text-zinc-900 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-zinc-600" />
              {isEn ? 'Top Wishlisted Products & Stock Alerts' : 'Sản phẩm Hot & Cảnh báo tồn kho'}
            </h2>
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={isEn ? 'Search name or SKU...' : 'Tìm theo tên hoặc SKU...'}
                className="w-full pl-9 pr-4 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-xs outline-none focus:border-black transition-colors"
              />
            </div>
          </div>
          {loading ? (
            <div className="flex justify-center p-12 text-zinc-500 font-medium">
              <div className="animate-pulse flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-amber-500 animate-spin" />
                {isEn ? 'Loading statistics...' : 'Đang tải thống kê...'}
              </div>
            </div>
          ) : items.length === 0 ? (
            <div className="text-center p-12 text-zinc-500">
              <AlertCircle className="w-8 h-8 text-zinc-400 mx-auto mb-3" />
              <p className="font-semibold text-zinc-800">
                {isEn ? 'No matching products in wishlists' : 'Chưa tìm thấy sản phẩm nào'}
              </p>
              <p className="text-xs text-zinc-400 mt-1">
                {isEn ? 'Try adjusting your search criteria.' : 'Thử thay đổi từ khóa tìm kiếm.'}
              </p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-zinc-100">
                  <thead className="bg-zinc-50/50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-zinc-500 uppercase tracking-wider">
                        {isEn ? 'Product' : 'Sản phẩm'}
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-zinc-500 uppercase tracking-wider">
                        {isEn ? 'Price' : 'Giá bán'}
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-zinc-500 uppercase tracking-wider">
                        {isEn ? 'Stock Status' : 'Tồn kho'}
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-zinc-500 uppercase tracking-wider">
                        {isEn ? 'Times Added' : 'Số lượt thích'}
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-zinc-500 uppercase tracking-wider">
                        {isEn ? 'Unique Users' : 'Khách hàng'}
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-semibold text-zinc-500 uppercase tracking-wider">
                        {isEn ? 'Quick Action' : 'Hành động'}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-zinc-100">
                    {items.map((item) => {
                      const isOutOfStock = Number(item.total_stock) <= 0;
                      const isLowStock =
                        Number(item.total_stock) > 0 && Number(item.total_stock) <= 10;

                      return (
                        <tr key={item.id} className="hover:bg-zinc-50/50 transition-colors">
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-3">
                              <img
                                src={item.image_url || '/placeholder.png'}
                                alt={item.name}
                                className="w-12 h-12 object-cover rounded-xl border border-zinc-100 shadow-sm"
                              />
                              <div>
                                <p className="font-semibold text-zinc-900 line-clamp-1">
                                  {item.name}
                                </p>
                                <p className="text-xs text-zinc-400 font-mono">SKU: {item.sku}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4 text-sm font-bold text-zinc-900">
                            {formatCurrency(Number(item.price))}
                          </td>
                          <td className="px-6 py-4">
                            {isOutOfStock ? (
                              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200">
                                <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
                                {isEn ? 'Out of stock (0)' : '🚨 Hết hàng (0)'}
                              </span>
                            ) : isLowStock ? (
                              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
                                <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
                                {isEn
                                  ? `Low stock (${item.total_stock})`
                                  : `⚠️ Sắp hết (${item.total_stock})`}
                              </span>
                            ) : (
                              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                {isEn
                                  ? `In stock (${item.total_stock})`
                                  : `Còn hàng (${item.total_stock})`}
                              </span>
                            )}
                          </td>
                          <td className="px-6 py-4">
                            <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-bold bg-rose-50 text-rose-700">
                              <Heart className="w-3.5 h-3.5 mr-1 fill-rose-500" />
                              {item.wishlist_count}
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-bold bg-indigo-50 text-indigo-700">
                              <Users className="w-3.5 h-3.5 mr-1 text-indigo-500" />
                              {item.unique_users}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-right">
                            <div className="flex items-center justify-end gap-2">
                              <Link
                                href={`/admin/products?search=${encodeURIComponent(item.sku)}`}
                                className="px-3 py-1.5 bg-zinc-100 hover:bg-zinc-200 text-zinc-700 rounded-lg text-xs font-bold transition-all flex items-center gap-1"
                              >
                                {isEn ? 'View Product' : 'Xem SP'}
                                <ArrowUpRight className="w-3.5 h-3.5" />
                              </Link>
                              <Link
                                href="/admin/flash-sales"
                                className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-lg text-xs font-bold transition-all flex items-center gap-1"
                                title={
                                  isEn
                                    ? 'Create Flash Sale for wishlisted product'
                                    : 'Tạo Flash Sale thúc đẩy mua sắm'
                                }
                              >
                                <Zap className="w-3.5 h-3.5" />
                                {isEn ? 'Promo' : 'Ưu đãi'}
                              </Link>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {totalPages > 1 && (
                <div className="px-6 py-4 bg-zinc-50/50 border-t border-zinc-100 flex items-center justify-between">
                  <button
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page === 1}
                    className="px-4 py-2 bg-white text-zinc-700 border border-zinc-200 rounded-xl hover:bg-zinc-50 transition-all font-semibold disabled:opacity-50 disabled:hover:bg-white text-sm shadow-sm"
                  >
                    {isEn ? 'Previous' : 'Trước'}
                  </button>
                  <span className="text-sm text-zinc-600 font-medium">
                    {isEn ? `Page ${page} of ${totalPages}` : `Trang ${page} / ${totalPages}`}
                  </span>
                  <button
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={page === totalPages}
                    className="px-4 py-2 bg-white text-zinc-700 border border-zinc-200 rounded-xl hover:bg-zinc-50 transition-all font-semibold disabled:opacity-50 disabled:hover:bg-white text-sm shadow-sm"
                  >
                    {isEn ? 'Next' : 'Sau'}
                  </button>
                </div>
              )}
            </>
          )}
        </div>

        {/* Wishlists per user */}
        <div className="bg-white rounded-3xl shadow-sm border border-zinc-100 overflow-hidden">
          <div className="px-6 py-4 border-b border-zinc-100">
            <h2 className="text-lg font-bold text-zinc-900 flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-zinc-600" />
              {isEn ? 'Recent User Wishlists' : 'Danh sách Wishlist mới tạo (Theo khách hàng)'}
            </h2>
            <p className="text-xs text-zinc-500 mt-1">
              {isEn
                ? 'Detailed list including customer details, membership tier and saved items'
                : 'Danh sách chi tiết hiển thị thông tin khách hàng, hạng thành viên và số lượng món trong danh sách'}
            </p>
          </div>
          {loading ? (
            <div className="flex justify-center p-12 text-zinc-500 font-medium">
              <div className="animate-pulse flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-amber-500 animate-spin" />
                {isEn ? 'Loading list...' : 'Đang tải danh sách...'}
              </div>
            </div>
          ) : wishlists.length === 0 ? (
            <div className="text-center p-12 text-zinc-500">
              <AlertCircle className="w-8 h-8 text-zinc-400 mx-auto mb-3" />
              <p className="font-semibold text-zinc-800">
                {isEn ? 'No wishlists found' : 'Chưa có wishlist nào'}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-zinc-100">
                <thead className="bg-zinc-50/50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-zinc-500 uppercase tracking-wider">
                      {isEn ? 'Customer' : 'Khách hàng'}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-zinc-500 uppercase tracking-wider">
                      {isEn ? 'Membership Tier' : 'Hạng hội viên'}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-zinc-500 uppercase tracking-wider">
                      {isEn ? 'Wishlist Name' : 'Tên danh sách'}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-zinc-500 uppercase tracking-wider">
                      {isEn ? 'Default' : 'Mặc định'}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-zinc-500 uppercase tracking-wider">
                      {isEn ? 'Items Count' : 'Số item'}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-zinc-500 uppercase tracking-wider">
                      {isEn ? 'Created At' : 'Tạo lúc'}
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-zinc-100">
                  {wishlists.map((w) => (
                    <tr key={w.id} className="hover:bg-zinc-50/50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <UserCheck className="w-4 h-4 text-zinc-400" />
                          <div>
                            <p className="font-bold text-sm text-zinc-900">
                              {w.user_name || `Khách hàng #${w.user_id}`}
                            </p>
                            <p className="text-xs text-zinc-400 font-mono">{w.user_email || '-'}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold uppercase border ${getTierBadge(w.membership_tier)}`}
                        >
                          {w.membership_tier || 'Bronze'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-zinc-900 font-bold">{w.name}</td>
                      <td className="px-6 py-4 text-sm">
                        <span
                          className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${
                            w.is_default === 1
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-zinc-50 text-zinc-500 border border-zinc-200'
                          }`}
                        >
                          {w.is_default === 1 ? (isEn ? 'Yes' : 'Có') : isEn ? 'No' : 'Không'}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-zinc-100 text-zinc-800">
                          {w.item_count} món
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-zinc-500">
                        {formatDateTime(w.created_at)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <AuditLogModal
        isOpen={isLogOpen}
        onClose={() => setIsLogOpen(false)}
        entityType="wishlists"
        title={isEn ? 'Wishlist Logs' : 'Nhật ký Wishlist'}
      />
    </AdminLayout>
  );
}
