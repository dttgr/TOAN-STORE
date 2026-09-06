'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import AdminLayout from '@/components/admin/AdminLayout';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAdminAuth } from '@/contexts/AdminAuthContext';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import {
  DollarSign,
  Package,
  TrendingUp,
  Users,
  RefreshCw,
  AlertTriangle,
  AlertOctagon,
  CheckCircle2,
  XCircle,
  ArrowUp,
  ArrowDown,
  Heart,
  Eye,
} from 'lucide-react';
import { formatDate, formatCurrency } from '@/lib/utils/date-utils';
import { LiveVisitorsCard } from '@/components/admin/LiveVisitorsCard';

interface DashboardStats {
  totalRevenue: number;
  totalOrders: number;
  pendingOrdersCount?: number;
  totalProducts: number;
  totalUsers: number;
  averageOrderValue: number;
  activeGiftCards: number;
  totalVAT: number;
  totalDiscounts: number;
  totalShipping: number;
  netRevenue: number;
  totalCost: number;
  totalProfit: number;
  profitMargin: number;
  revenueTrend: Array<{
    date: string;
    revenue: number;
    profit: number;
    orderCount: number;
    pageviews?: number;
    visitors?: number;
  }>;
  revenueByStatus: Array<{ status: string; count: number; revenue: number }>;
  lowStockCount: number;
  outOfStockCount: number;
  lowStockProducts: Array<{ id: number; name: string; quantity: number; image: string }>;
  newCustomersMonth: number;
  returningCustomers: number;
  topCustomers: Array<{
    id: number;
    email: string;
    name: string;
    totalSpent: number;
    orderCount: number;
    membershipTier: string;
  }>;
  todayRevenue: number;
  yesterdayRevenue: number;
  recentOrders: any[];
  topProducts: any[];
  topWishlistedProducts?: any[];
  forecast?: {
    nextDayRevenue: number;
    nextWeekRevenue: number;
    confidence: number;
    trend: 'up' | 'down' | 'stable';
  };
}

const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6'];

export default function AdminDashboardPage() {
  const { language } = useLanguage();
  const { admin } = useAdminAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedDays, setSelectedDays] = useState(7);
  const [aiForecast, setAiForecast] = useState<any[] | null>(null);
  const [aiForecastLoading, setAiForecastLoading] = useState(false);

  useEffect(() => {
    fetchDashboardStats(selectedDays);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDays]);

  const calculateForecast = (trend: any[]) => {
    if (!trend || trend.length < 5) return null;

    // Simple linear regression for forecasting
    const n = trend.length;
    let sumX = 0,
      sumY = 0,
      sumXY = 0,
      sumX2 = 0;

    trend.forEach((d, i) => {
      sumX += i;
      sumY += d.revenue;
      sumXY += i * d.revenue;
      sumX2 += i * i;
    });

    const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
    const intercept = (sumY - slope * sumX) / n;

    const nextDay = slope * n + intercept;
    const nextWeek = Array.from({ length: 7 }, (_, i) => slope * (n + i) + intercept).reduce(
      (a, b) => a + b,
      0
    );

    // Statistical confidence estimation (Simplified)
    // We penalize low data points and high variance
    const meanY = sumY / n;
    let ssTotal = 0;
    let ssResCheck = 0;
    trend.forEach((d, i) => {
      const yPred = slope * i + intercept;
      ssTotal += Math.pow(d.revenue - meanY, 2);
      ssResCheck += Math.pow(d.revenue - yPred, 2);
    });

    const r2 = ssTotal > 0 ? 1 - ssResCheck / ssTotal : 0;
    const dataMultiplier = Math.min(1, n / 30); // Higher confidence with more data points (up to 30)
    const confidenceScore = Math.floor((r2 * 40 + 50) * dataMultiplier + (1 - dataMultiplier) * 30);

    return {
      nextDayRevenue: Math.max(0, nextDay),
      nextWeekRevenue: Math.max(0, nextWeek),
      confidence: Math.max(10, Math.min(98, confidenceScore)),
      trend: (slope > 1000 ? 'up' : slope < -1000 ? 'down' : 'stable') as 'up' | 'down' | 'stable',
    };
  };

  const fetchDashboardStats = async (days: number) => {
    try {
      setRefreshing(true);
      const [dashboardResponse, wishlistResponse] = await Promise.all([
        fetch(`/api/admin/dashboard?days=${days}&t=${Date.now()}`, { cache: 'no-store' }),
        fetch(`/api/admin/wishlist?limit=5&t=${Date.now()}`, { cache: 'no-store' }),
      ]);

      const dashboardResponseData = await dashboardResponse.json();
      const wishlistData = await wishlistResponse.json();

      if (dashboardResponseData.success && dashboardResponseData.data) {
        setStats({
          ...(dashboardResponseData.data as DashboardStats),
          topWishlistedProducts: wishlistData.success ? wishlistData.data.items : [],
          forecast: calculateForecast(dashboardResponseData.data.revenueTrend) || undefined,
        });
      }
    } catch (error) {
      console.error('Error fetching dashboard stats:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
            <p className="mt-2 text-gray-600">Loading dashboard...</p>
          </div>
        </div>
      </AdminLayout>
    );
  }

  const revenueChange = stats?.yesterdayRevenue
    ? ((stats.todayRevenue - stats.yesterdayRevenue) / stats.yesterdayRevenue) * 100
    : 0;

  const formatStatus = (status: string) => {
    return status
      .split('_')
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'delivered':
        return 'bg-emerald-50 text-emerald-700 border border-emerald-100/60';
      case 'payment_received':
        return 'bg-emerald-50 text-emerald-700 border border-emerald-100/60';
      case 'processing':
        return 'bg-sky-50 text-sky-700 border border-sky-100/60';
      case 'shipped':
        return 'bg-sky-50 text-sky-700 border border-sky-100/60';
      case 'pending':
        return 'bg-amber-50 text-amber-700 border border-amber-100/60';
      case 'pending_payment_confirmation':
        return 'bg-amber-50 text-amber-700 border border-amber-100/60';
      case 'cancelled':
        return 'bg-rose-50 text-rose-700 border border-rose-100/60';
      default:
        return 'bg-zinc-100 text-zinc-600 border border-zinc-200/60';
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Welcome Section */}
        <div className="bg-gradient-to-r from-zinc-900 to-zinc-800 rounded-3xl p-6 sm:p-8 text-white shadow-2xl relative overflow-hidden">
          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="min-w-0 flex-1 space-y-3">
              {/* System Status Pill */}
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold backdrop-blur-sm shadow-2xs">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                <span>
                  {language === 'en'
                    ? 'System Operating Normally'
                    : 'Hệ thống đang hoạt động ổn định'}
                </span>
              </div>

              {/* Title Greeting */}
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight text-white break-words">
                {language === 'en'
                  ? `Welcome back, ${admin?.fullName || admin?.username || 'Admin'}`
                  : `Chào mừng trở lại, ${admin?.fullName || admin?.username || 'Admin'}`}
              </h1>

              {/* Subtitle / Metrics alerts */}
              <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm text-zinc-300 font-medium pt-1">
                <Link
                  href="/admin/orders?status=pending"
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 transition-all text-xs font-medium"
                >
                  <span className="text-zinc-400">
                    {language === 'en' ? 'Pending orders:' : 'Đơn chờ xử lý:'}
                  </span>
                  <span
                    className={`font-bold ${(stats?.pendingOrdersCount ?? 0) > 0 ? 'text-amber-300' : 'text-white'}`}
                  >
                    {stats?.pendingOrdersCount ?? 0}
                  </span>
                </Link>

                <Link
                  href="/admin/inventory"
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 transition-all text-xs font-medium"
                >
                  <span className="text-zinc-400">
                    {language === 'en' ? 'Low stock products:' : 'Sản phẩm sắp hết hàng:'}
                  </span>
                  <span
                    className={`font-bold ${(stats?.lowStockCount ?? 0) > 0 ? 'text-amber-400' : 'text-white'}`}
                  >
                    {stats?.lowStockCount ?? 0}
                  </span>
                </Link>
              </div>
            </div>

            {/* Actions on the right side */}
            <div className="flex items-center gap-2 shrink-0 self-start lg:self-center">
              <button
                onClick={() => fetchDashboardStats(selectedDays)}
                disabled={refreshing}
                className="flex items-center gap-2 px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white border border-white/20 rounded-xl transition-all font-semibold text-sm backdrop-blur-sm disabled:opacity-50 shadow-sm"
                title={language === 'en' ? 'Refresh Dashboard' : 'Làm mới dữ liệu'}
              >
                <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
                <span>{language === 'en' ? 'Refresh' : 'Làm mới'}</span>
              </button>
            </div>
          </div>

          {/* Decorative Glows */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-zinc-700/10 rounded-full blur-3xl -mr-32 -mt-32 pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-48 h-48 bg-zinc-500/10 rounded-full blur-2xl -ml-24 -mb-24 pointer-events-none" />
        </div>

        {/* Live Visitors */}
        <div className="grid grid-cols-1 mb-6">
          <LiveVisitorsCard />
        </div>

        {/* Stats Cards Row 1 */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Total Revenue */}
          <div className="group relative bg-white rounded-[2rem] p-6 shadow-sm border border-zinc-100 hover:shadow-xl hover:-translate-y-1 transition-all duration-300">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 bg-emerald-50 text-emerald-600 border border-emerald-100/50 rounded-2xl group-hover:bg-emerald-600 group-hover:text-white group-hover:border-emerald-600 transition-all duration-300">
                <DollarSign className="w-6 h-6" />
              </div>
              <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-1 rounded-full">
                {language === 'en' ? 'Revenue' : 'Doanh thu'}
              </span>
            </div>
            <p className="text-sm font-bold text-zinc-500 uppercase tracking-widest">
              {language === 'en' ? 'Total Revenue' : 'Tổng doanh thu'}
            </p>
            <h3 className="text-3xl font-black text-zinc-900 mt-1">
              {formatCurrency(stats?.totalRevenue).split(' ')[0]}
              <span className="text-sm ml-1 text-zinc-400">₫</span>
            </h3>
          </div>

          {/* Total Orders */}
          <div className="group relative bg-white rounded-[2rem] p-6 shadow-sm border border-zinc-100 hover:shadow-xl hover:-translate-y-1 transition-all duration-300">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 bg-sky-50 text-sky-600 border border-sky-100/50 rounded-2xl group-hover:bg-sky-600 group-hover:text-white group-hover:border-sky-600 transition-all duration-300">
                <Package className="w-6 h-6" />
              </div>
              <span className="text-[10px] font-bold text-sky-700 bg-sky-50 px-2 py-1 rounded-full">
                {language === 'en' ? 'Orders' : 'Đơn hàng'}
              </span>
            </div>
            <p className="text-sm font-bold text-zinc-500 uppercase tracking-widest">
              {language === 'en' ? 'Total Orders' : 'Tổng đơn hàng'}
            </p>
            <h3 className="text-3xl font-black text-zinc-900 mt-1">
              {stats?.totalOrders?.toLocaleString() || '0'}
            </h3>
          </div>

          {/* Average Order Value */}
          <div className="group relative bg-white rounded-[2rem] p-6 shadow-sm border border-zinc-100 hover:shadow-xl hover:-translate-y-1 transition-all duration-300">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 bg-amber-50 text-amber-600 border border-amber-100/50 rounded-2xl group-hover:bg-amber-600 group-hover:text-white group-hover:border-amber-600 transition-all duration-300">
                <TrendingUp className="w-6 h-6" />
              </div>
              <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-1 rounded-full">
                {language === 'en' ? 'Avg Value' : 'Giá trị TB'}
              </span>
            </div>
            <p className="text-sm font-bold text-zinc-500 uppercase tracking-widest">AOV</p>
            <h3 className="text-3xl font-black text-zinc-900 mt-1">
              {formatCurrency(stats?.averageOrderValue).split(' ')[0]}
              <span className="text-sm ml-1 text-zinc-400">₫</span>
            </h3>
          </div>

          {/* Net Profit */}
          <div className="group relative bg-white rounded-[2rem] p-6 shadow-sm border border-zinc-100 hover:shadow-xl hover:-translate-y-1 transition-all duration-300">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 bg-indigo-50 text-indigo-600 border border-indigo-100/50 rounded-2xl group-hover:bg-indigo-600 group-hover:text-white group-hover:border-indigo-600 transition-all duration-300">
                <TrendingUp className="w-6 h-6" />
              </div>
              <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 px-2 py-1 rounded-full">
                {language === 'en' ? 'Profit' : 'Lợi nhuận'}
              </span>
            </div>
            <p className="text-sm font-bold text-zinc-500 uppercase tracking-widest">
              {language === 'en' ? 'Net Profit' : 'Lợi nhuận ròng'}
            </p>
            <div className="flex items-baseline gap-2 mt-1">
              <h3 className="text-3xl font-black text-zinc-900">
                {formatCurrency(stats?.totalProfit).split(' ')[0]}
              </h3>
              <span className="text-xs font-bold text-zinc-600 bg-zinc-50 px-2 py-1 rounded-lg">
                +{stats?.profitMargin?.toFixed(1)}%
              </span>
            </div>
          </div>
        </div>

        {/* Revenue Trend Chart */}
        <div className="bg-white rounded-[2.5rem] shadow-sm border border-zinc-100 p-8">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-xl font-black text-zinc-900 tracking-tight">
              {language === 'en' ? 'Revenue & Profit Trend' : 'Biểu đồ doanh thu'}
            </h2>
            <div className="flex gap-2">
              {[
                { days: 7, label: language === 'en' ? '7 Days' : '7 ngày' },
                { days: 30, label: language === 'en' ? '30 Days' : '30 ngày' },
                { days: 90, label: language === 'en' ? '90 Days' : '90 ngày' },
                { days: 180, label: language === 'en' ? '180 Days' : '180 ngày' },
                { days: 365, label: language === 'en' ? '1 Year' : '1 năm' },
              ].map((option) => (
                <button
                  key={option.days}
                  onClick={() => setSelectedDays(option.days)}
                  className={`px-6 py-2 text-xs font-bold rounded-xl transition-all ${
                    selectedDays === option.days
                      ? 'bg-black text-white shadow-lg'
                      : 'bg-zinc-50 text-zinc-500 hover:bg-zinc-100'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
          {stats?.revenueTrend && stats.revenueTrend.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={stats.revenueTrend}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" tickFormatter={(value) => formatDate(value)} />
                <YAxis tickFormatter={(value) => `${(value / 1000).toFixed(0)}k`} />
                <Tooltip
                  formatter={(value: unknown, name: unknown) => [
                    formatCurrency(Number(value) || 0),
                    String(name),
                  ]}
                  labelFormatter={(label) => formatDate(String(label))}
                />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="revenue"
                  stroke="#10b981"
                  strokeWidth={2}
                  name={language === 'en' ? 'Revenue' : 'Doanh thu'}
                />
                <Line
                  type="monotone"
                  dataKey="profit"
                  stroke="#8b5cf6"
                  strokeWidth={2}
                  name={language === 'en' ? 'Profit' : 'Lợi nhuận'}
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-zinc-500 text-center py-8">
              {language === 'en' ? 'No revenue data available' : 'Không có dữ liệu doanh thu'}
            </p>
          )}
        </div>

        {/* Daily Traffic Chart */}
        <div className="bg-white rounded-[2.5rem] shadow-sm border border-zinc-100 p-8">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-xl font-black text-zinc-900 tracking-tight flex items-center gap-2">
              <Eye className="w-6 h-6 text-zinc-800" />
              {language === 'en' ? 'Daily Traffic Chart' : 'Biểu đồ lượng truy cập hàng ngày'}
            </h2>
            <div className="text-xs font-bold text-zinc-400">
              {language === 'en'
                ? 'Unique visitors & page views metrics'
                : 'Chỉ số lượt truy cập độc lập & lượt xem trang'}
            </div>
          </div>
          {stats?.revenueTrend && stats.revenueTrend.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={stats.revenueTrend}>
                <defs>
                  <linearGradient id="colorPageviews" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="colorVisitors" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f4f4f5" vertical={false} />
                <XAxis
                  dataKey="date"
                  tickFormatter={(value) => formatDate(value)}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: '#71717a', fontSize: 12, fontWeight: 500 }}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: '#71717a', fontSize: 12, fontWeight: 500 }}
                />
                <Tooltip
                  formatter={(value: unknown, name: unknown) => [
                    `${Number(value).toLocaleString()} ${language === 'en' ? 'views' : 'lượt'}`,
                    String(name),
                  ]}
                  labelFormatter={(label) => formatDate(String(label))}
                  contentStyle={{
                    backgroundColor: '#fff',
                    border: '1px solid #f4f4f5',
                    borderRadius: '1rem',
                    boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.05)',
                  }}
                />
                <Legend />
                <Area
                  type="monotone"
                  dataKey="pageviews"
                  stroke="#3b82f6"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#colorPageviews)"
                  name={language === 'en' ? 'Page Views' : 'Lượt xem trang (Page Views)'}
                />
                <Area
                  type="monotone"
                  dataKey="visitors"
                  stroke="#8b5cf6"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#colorVisitors)"
                  name={
                    language === 'en'
                      ? 'Unique Visitors'
                      : 'Lượt truy cập độc lập (Unique Visitors)'
                  }
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-zinc-500 text-center py-8">
              {language === 'en' ? 'No traffic data available' : 'Không có dữ liệu truy cập'}
            </p>
          )}
        </div>

        {/* Revenue by Status, Today vs Yesterday & Forecast */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Revenue by Status */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-zinc-900 mb-4">Revenue by Order Status</h2>
            {stats?.revenueByStatus && stats.revenueByStatus.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={stats.revenueByStatus}
                    dataKey="revenue"
                    nameKey="status"
                    cx="50%"
                    cy="50%"
                    outerRadius={100}
                    label={(props: unknown) => {
                      const p = props as Record<string, unknown>;
                      const status = String(p.status || '');
                      const revenue = Number(p.revenue || 0);
                      return `${formatStatus(status)}: ${(revenue / 1000).toFixed(0)}k`;
                    }}
                  >
                    {stats.revenueByStatus.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value: unknown) =>
                      typeof value === 'number' ? formatCurrency(value) : '0 ₫'
                    }
                  />
                  <Legend formatter={(value) => formatStatus(value)} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-zinc-500 text-center py-8">No status data</p>
            )}
          </div>

          {/* Today vs Yesterday */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-zinc-900 mb-4">Today vs Yesterday</h2>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-zinc-50 rounded-lg">
                <div>
                  <p className="text-sm text-gray-600">Today's Revenue</p>
                  <p className="text-2xl font-bold text-zinc-600">
                    {formatCurrency(stats?.todayRevenue)}
                  </p>
                </div>
                <TrendingUp className="h-8 w-8 text-zinc-600" />
              </div>
              <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                <div>
                  <p className="text-sm text-gray-600">Yesterday's Revenue</p>
                  <p className="text-2xl font-bold text-gray-600">
                    {formatCurrency(stats?.yesterdayRevenue)}
                  </p>
                </div>
                <Package className="h-8 w-8 text-gray-600" />
              </div>
              <div
                className={`p-4 rounded-lg flex items-center justify-between ${revenueChange >= 0 ? 'bg-zinc-50' : 'bg-zinc-50'}`}
              >
                <div>
                  <p className="text-sm text-gray-600">Change</p>
                  <p
                    className={`text-xl font-bold ${revenueChange >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}
                  >
                    {revenueChange >= 0 ? '+' : ''}
                    {revenueChange.toFixed(1)}%
                  </p>
                </div>
                {revenueChange >= 0 ? (
                  <ArrowUp className="h-8 w-8 text-zinc-600" />
                ) : (
                  <ArrowDown className="h-8 w-8 text-zinc-600" />
                )}
              </div>
            </div>
          </div>

          {/* AI Sales Forecast */}
          <div className="bg-white rounded-lg shadow p-6 border-t-4 border-zinc-500">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-zinc-900">Sales Forecast (Beta)</h2>
              <span className="px-2 py-0.5 bg-zinc-100 text-zinc-700 text-[10px] font-bold rounded uppercase">
                AI Driven
              </span>
            </div>
            {stats?.forecast ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div
                      className={`p-2 rounded-full ${
                        stats.forecast.trend === 'up'
                          ? 'bg-zinc-100 text-zinc-600'
                          : stats.forecast.trend === 'down'
                            ? 'bg-zinc-100 text-zinc-600'
                            : 'bg-zinc-100 text-zinc-600'
                      }`}
                    >
                      {stats.forecast.trend === 'up' ? (
                        <TrendingUp size={20} />
                      ) : stats.forecast.trend === 'down' ? (
                        <ArrowDown size={20} />
                      ) : (
                        <TrendingUp size={20} className="rotate-45" />
                      )}
                    </div>
                    <div>
                      <p className="text-sm text-zinc-500">Projected Tomorrow</p>
                      <p className="text-xl font-bold">
                        {formatCurrency(stats.forecast.nextDayRevenue)}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-zinc-500">Confidence</p>
                    <p className="text-xl font-bold text-zinc-600">{stats.forecast.confidence}%</p>
                  </div>
                </div>

                <div className="bg-zinc-100 p-4 rounded-lg">
                  <p className="text-xs text-zinc-700 font-bold uppercase mb-1">
                    Next 7 Days Projection
                  </p>
                  <p className="text-2xl font-black text-zinc-900">
                    {formatCurrency(stats.forecast.nextWeekRevenue)}
                  </p>
                  <p className="text-[10px] text-zinc-600 mt-1 italic">
                    * Based on linear regression of the last {selectedDays} days of data.
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-8 text-gray-400">
                <TrendingUp size={48} className="mb-2 opacity-20" />
                <p className="text-sm">Need at least 5 days of data for projection</p>
              </div>
            )}
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold text-zinc-900 mb-4">
            {language === 'en'
              ? 'Financial Summary (Delivered Orders)'
              : 'Tổng kết tài chính (Đơn đã giao)'}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            <div className="p-4 bg-zinc-50 rounded-lg">
              <p className="text-sm text-gray-600">
                {language === 'en' ? 'Total VAT Collected' : 'Tổng thuế VAT đã thu'}
              </p>
              <p className="text-xl font-bold text-zinc-600">{formatCurrency(stats?.totalVAT)}</p>
            </div>
            <div className="p-4 bg-zinc-50 rounded-lg">
              <p className="text-sm text-gray-600">
                {language === 'en' ? 'Total Discounts' : 'Tổng chiết khấu / Giảm giá'}
              </p>
              <p className="text-xl font-bold text-zinc-600">
                {formatCurrency(stats?.totalDiscounts)}
              </p>
            </div>
            <div className="p-4 bg-zinc-50 rounded-lg">
              <p className="text-sm text-gray-600">
                {language === 'en' ? 'Shipping Fees' : 'Tổng phí vận chuyển'}
              </p>
              <p className="text-xl font-bold text-zinc-600">
                {formatCurrency(stats?.totalShipping)}
              </p>
            </div>
            <div className="p-4 bg-zinc-50 rounded-lg">
              <p className="text-sm text-gray-600">
                {language === 'en' ? 'Total Cost (COGS)' : 'Tổng giá vốn (COGS)'}
              </p>
              <p className="text-xl font-bold text-zinc-600">{formatCurrency(stats?.totalCost)}</p>
            </div>
            <div className="p-4 bg-zinc-50 rounded-lg">
              <p className="text-sm text-gray-600">
                {language === 'en' ? 'Net Profit' : 'Lợi nhuận ròng'}
              </p>
              <p className="text-xl font-bold text-zinc-600">
                {formatCurrency(stats?.totalProfit)}
              </p>
              <p className="text-xs text-zinc-500 mt-1">
                Margin: {stats?.profitMargin?.toFixed(1)}%
              </p>
            </div>
          </div>
        </div>

        {/* Inventory Alerts */}
        <div className="bg-white rounded-2xl shadow-sm border border-zinc-100 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-zinc-900">
              {language === 'en' ? 'Inventory Alerts' : 'Cảnh báo tồn kho'}
            </h2>
            <div className="flex gap-2">
              <span
                className={`px-3 py-1 text-xs font-bold rounded-full flex items-center gap-1.5 ${
                  (stats?.outOfStockCount || 0) > 0
                    ? 'bg-rose-50 text-rose-700 border border-rose-200 shadow-xs'
                    : 'bg-zinc-100 text-zinc-600'
                }`}
              >
                <XCircle className="h-4 w-4 text-rose-500" />
                Hết hàng: {stats?.outOfStockCount || 0}
              </span>
            </div>
          </div>

          {stats?.lowStockProducts && stats.lowStockProducts.length > 0 ? (
            <div className="space-y-3">
              {stats.lowStockProducts.map((product) => (
                <div
                  key={product.id}
                  className="flex items-center justify-between p-3 bg-zinc-50 border border-zinc-100 rounded-xl hover:bg-zinc-100/80 transition-all"
                >
                  <div className="flex items-center gap-3">
                    <img
                      src={product.image || '/placeholder.png'}
                      alt={product.name}
                      className="w-12 h-12 object-cover rounded-xl border border-zinc-200"
                      loading="lazy"
                    />
                    <div>
                      <p className="font-bold text-zinc-900 text-sm">{product.name}</p>
                      {product.quantity === 0 ? (
                        <p className="text-xs font-bold text-rose-600 flex items-center gap-1.5 mt-1">
                          <AlertOctagon className="w-4 h-4 text-rose-500 animate-pulse" />
                          <span>HẾT HÀNG (Out of Stock)</span>
                        </p>
                      ) : (
                        <p className="text-xs font-semibold text-amber-600 flex items-center gap-1.5 mt-1">
                          <AlertTriangle className="w-4 h-4 text-amber-500" />
                          <span>Chỉ còn {product.quantity} sản phẩm trong kho</span>
                        </p>
                      )}
                    </div>
                  </div>
                  <a
                    href={`/admin/inventory?search=${encodeURIComponent(product.name)}`}
                    className="px-4 py-2 bg-zinc-900 text-white text-xs font-bold rounded-xl hover:bg-black transition-all shadow-xs shrink-0 flex items-center gap-1.5"
                  >
                    <Package className="w-3.5 h-3.5" />
                    Nhập kho ngay
                  </a>
                </div>
              ))}
            </div>
          ) : (stats?.outOfStockCount || 0) > 0 ? (
            <div className="py-8 text-center bg-rose-50/60 rounded-2xl border border-rose-100 p-6 flex flex-col items-center justify-center">
              <AlertOctagon className="w-10 h-10 text-rose-500 mb-2 animate-bounce" />
              <p className="text-sm font-bold text-rose-800">
                Có {stats?.outOfStockCount} sản phẩm đã hết hàng trong kho!
              </p>
              <a
                href="/admin/inventory"
                className="mt-3 px-5 py-2.5 bg-rose-600 text-white text-xs font-bold rounded-xl hover:bg-rose-700 transition-all shadow-sm flex items-center gap-2"
              >
                <Package className="w-4 h-4" />
                Kiểm tra Kho & Nhập Hàng
              </a>
            </div>
          ) : (
            <div className="py-8 text-center text-emerald-600 font-semibold text-sm flex items-center justify-center gap-2 bg-emerald-50/50 rounded-2xl border border-emerald-100">
              <CheckCircle2 className="w-5 h-5 text-emerald-500" />
              <span>Tất cả sản phẩm đều đủ hàng trong kho</span>
            </div>
          )}
        </div>

        {/* AI Inventory Stock-Out Predictor */}
        <div className="bg-gradient-to-r from-indigo-950 via-purple-950 to-zinc-900 text-white rounded-3xl p-6 shadow-xl">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-5">
            <div>
              <div className="flex items-center gap-2 text-purple-300 font-extrabold text-xs uppercase tracking-widest mb-1">
                <TrendingUp className="w-4 h-4" />
                AI Inventory Stock-Out Predictor
              </div>
              <h3 className="text-lg font-black text-white">
                {language === 'en' ? 'AI Inventory Forecast' : 'Dự Báo Hết Hàng Bằng AI'}
              </h3>
            </div>
            <button
              onClick={async () => {
                setAiForecastLoading(true);
                try {
                  const res = await fetch('/api/admin/ai/inventory-forecast', {
                    cache: 'no-store',
                  });
                  const json = await res.json();
                  if (json.success) setAiForecast(json.data);
                } catch (e) {
                  console.error(e);
                } finally {
                  setAiForecastLoading(false);
                }
              }}
              disabled={aiForecastLoading}
              className="flex items-center gap-2 px-5 py-2.5 bg-purple-500 hover:bg-purple-600 disabled:opacity-60 rounded-xl font-bold text-sm transition-all shadow-md whitespace-nowrap"
            >
              <TrendingUp className={`w-4 h-4 ${aiForecastLoading ? 'animate-spin' : ''}`} />
              {aiForecastLoading
                ? language === 'en'
                  ? 'Analyzing...'
                  : 'Đang phân tích...'
                : language === 'en'
                  ? 'Run AI Analysis'
                  : 'Chạy phân tích AI'}
            </button>
          </div>

          {!aiForecast && !aiForecastLoading && (
            <div className="text-center py-8 text-purple-300/70 text-sm">
              {language === 'en'
                ? 'Click "Run AI Analysis" to predict stock-out risks based on 30-day sales data.'
                : 'Nhấn "Chạy phân tích AI" để dự báo rủi ro hết hàng dựa trên dữ liệu 30 ngày bán ra.'}
            </div>
          )}

          {aiForecastLoading && (
            <div className="text-center py-8">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-purple-400 mb-2" />
              <p className="text-purple-300 text-sm">
                {language === 'en'
                  ? 'Gemini AI is analyzing inventory data...'
                  : 'Gemini AI đang phân tích dữ liệu tồn kho...'}
              </p>
            </div>
          )}

          {aiForecast && aiForecast.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {aiForecast.slice(0, 6).map((item: any, i: number) => (
                <div
                  key={i}
                  className={`rounded-2xl p-4 border ${
                    item.riskStatus === 'Critical'
                      ? 'bg-red-950/60 border-red-500/40'
                      : item.riskStatus === 'Warning'
                        ? 'bg-amber-950/60 border-amber-500/40'
                        : 'bg-zinc-800/60 border-zinc-700'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <p className="font-bold text-sm text-white leading-snug line-clamp-2">
                      {item.productName}
                    </p>
                    <span
                      className={`shrink-0 text-[10px] font-extrabold px-2 py-0.5 rounded-full uppercase ${
                        item.riskStatus === 'Critical'
                          ? 'bg-red-500 text-white'
                          : item.riskStatus === 'Warning'
                            ? 'bg-amber-500 text-black'
                            : 'bg-zinc-600 text-zinc-200'
                      }`}
                    >
                      {item.riskStatus}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-300">
                    {item.size && `Size: ${item.size} • `}Tồn: <strong>{item.currentStock}</strong>
                  </p>
                  <p className="text-xs text-purple-300 mt-1">{item.advice}</p>
                </div>
              ))}
            </div>
          )}

          {aiForecast && aiForecast.length === 0 && (
            <p className="text-center py-6 text-emerald-300 font-semibold">
              {language === 'en'
                ? 'No stock-out risks detected — inventory is healthy!'
                : 'Không có rủi ro hết hàng — Tồn kho ổn định!'}
            </p>
          )}
        </div>

        {/* Customer Insights */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-zinc-900 mb-4">
              {language === 'en' ? 'Customer Insights' : 'Thống kê khách hàng'}
            </h2>
            <div className="space-y-3">
              <div className="flex items-center justify-between p-4 bg-zinc-50 rounded-lg">
                <div>
                  <p className="text-sm text-gray-600">New Customers This Month</p>
                  <p className="text-2xl font-bold text-zinc-600">
                    {stats?.newCustomersMonth || 0}
                  </p>
                </div>
                <Users className="h-8 w-8 text-zinc-600" />
              </div>
              <div className="flex items-center justify-between p-4 bg-zinc-50 rounded-lg">
                <div>
                  <p className="text-sm text-gray-600">Returning Customers</p>
                  <p className="text-2xl font-bold text-zinc-600">
                    {stats?.returningCustomers || 0}
                  </p>
                </div>
                <RefreshCw className="h-8 w-8 text-zinc-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-zinc-900 mb-4">
              {language === 'en' ? 'Top Customers by Spending' : 'Khách hàng chi tiêu nhiều nhất'}
            </h2>
            {stats?.topCustomers && stats.topCustomers.length > 0 ? (
              <div className="space-y-3">
                {stats.topCustomers.map((customer, index) => (
                  <div
                    key={customer.id}
                    className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                  >
                    <div className="flex items-center">
                      <span
                        className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm ${
                          index === 0
                            ? 'bg-amber-100 text-amber-800 border border-amber-200'
                            : index === 1
                              ? 'bg-slate-200 text-slate-800 border border-slate-300'
                              : index === 2
                                ? 'bg-orange-100 text-orange-800 border border-orange-200'
                                : 'bg-zinc-100 text-zinc-700 border border-zinc-200'
                        }`}
                      >
                        {index + 1}
                      </span>
                      <div className="ml-3">
                        <div className="flex items-center gap-2">
                          <p className="font-medium text-zinc-900">{customer.name}</p>
                          {customer.membershipTier && (
                            <span
                              className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${
                                customer.membershipTier === 'gold'
                                  ? 'bg-zinc-100 text-zinc-800 border border-zinc-200'
                                  : customer.membershipTier === 'silver'
                                    ? 'bg-gray-100 text-zinc-700 border border-zinc-200'
                                    : 'bg-zinc-50 text-zinc-800 border border-zinc-200'
                              }`}
                            >
                              {customer.membershipTier}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-zinc-500">{customer.orderCount} orders</p>
                      </div>
                    </div>
                    <p className="font-semibold text-zinc-600">
                      {formatCurrency(customer.totalSpent)}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-zinc-500 text-center py-8">No customer data</p>
            )}
          </div>
        </div>

        {/* Recent Orders, Top Products & Top Wishlisted */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Recent Orders */}
          <div className="bg-white rounded-lg shadow">
            <div className="px-6 py-4 border-b border-zinc-200">
              <h2 className="text-lg font-semibold text-zinc-900">
                {language === 'en' ? 'Recent Orders' : 'Đơn hàng gần đây'}
              </h2>
            </div>
            <div className="p-6">
              {stats?.recentOrders && stats.recentOrders.length > 0 ? (
                <div className="space-y-4">
                  {stats.recentOrders.slice(0, 5).map((order: any) => (
                    <div
                      key={order.id}
                      className="flex items-start justify-between pb-4 border-b border-gray-100 last:border-0"
                    >
                      <div className="min-w-0 flex-1 mr-4">
                        <p
                          className="font-medium text-zinc-900 truncate"
                          title={order.order_number}
                        >
                          #{order.order_number}
                        </p>
                        <p className="text-sm text-zinc-500 truncate" title={order.customer_name}>
                          {order.customer_name}
                        </p>
                      </div>
                      <div className="text-right flex-shrink-0 max-w-[50%]">
                        <p className="font-semibold text-zinc-900 mb-1">
                          {formatCurrency(order.total)}
                        </p>
                        <span
                          className={`inline-block px-2.5 py-1 rounded-full text-xs font-medium text-center ${getStatusColor(order.status)}`}
                        >
                          {formatStatus(order.status)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-zinc-500 text-center py-8">No recent orders</p>
              )}
            </div>
          </div>

          {/* Top Products */}
          <div className="bg-white rounded-lg shadow">
            <div className="px-6 py-4 border-b border-zinc-200">
              <h2 className="text-lg font-semibold text-zinc-900">
                {language === 'en' ? 'Top Products' : 'Sản phẩm bán chạy'}
              </h2>
            </div>
            <div className="p-6">
              {stats?.topProducts && stats.topProducts.length > 0 ? (
                <div className="space-y-4">
                  {stats.topProducts.slice(0, 5).map((product: any) => (
                    <div
                      key={product.id}
                      className="flex items-center justify-between pb-4 border-b border-gray-100 last:border-0"
                    >
                      <div className="flex items-center">
                        <img
                          src={product.primary_image || '/placeholder.png'}
                          alt={product.name}
                          className="w-12 h-12 object-cover rounded"
                        />
                        <div className="ml-3">
                          <p className="font-medium text-zinc-900">{product.name}</p>
                          <p className="text-sm text-zinc-500">{formatCurrency(product.price)}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-zinc-900">{product.sold} sold</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-zinc-500 text-center py-8">No top products</p>
              )}
            </div>
          </div>

          {/* Top Wishlisted Products */}
          <div className="bg-white rounded-lg shadow">
            <div className="px-6 py-4 border-b border-zinc-200 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-zinc-900">Top Wishlisted</h2>
              <a href="/admin/wishlist" className="text-sm text-zinc-600 hover:text-zinc-900">
                View All →
              </a>
            </div>
            <div className="p-6">
              {stats?.topWishlistedProducts && stats.topWishlistedProducts.length > 0 ? (
                <div className="space-y-4">
                  {stats.topWishlistedProducts.map((product: any) => (
                    <div
                      key={product.id}
                      className="flex items-center justify-between pb-4 border-b border-gray-100 last:border-0"
                    >
                      <div className="flex items-center">
                        <img
                          src={product.image_url || '/placeholder.png'}
                          alt={product.name}
                          className="w-12 h-12 object-cover rounded"
                        />
                        <div className="ml-3">
                          <p className="font-medium text-zinc-900 text-sm">{product.name}</p>
                          <p className="text-xs text-zinc-500">{product.sku}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-zinc-600 flex items-center gap-1">
                          <Heart className="h-4 w-4 fill-current" /> {product.wishlist_count}
                        </p>
                        <p className="text-xs text-zinc-500">{product.unique_users} users</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-zinc-500 text-center py-8">No wishlist data</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
