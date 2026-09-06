'use client';

import { useEffect, useState } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import { formatCurrency } from '@/lib/utils/date-utils';
import { useLanguage } from '@/contexts/LanguageContext';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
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
  TrendingUp,
  TrendingDown,
  ArrowUpRight,
  ArrowDownRight,
  ShieldAlert,
  Clock,
  AlertTriangle,
  FileText,
  Users,
  RefreshCw,
  Package,
  CreditCard,
  BarChart3,
  Download,
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import TableSkeleton from '@/components/admin/TableSkeleton';

const COLORS = [
  '#10b981',
  '#3b82f6',
  '#f59e0b',
  '#ef4444',
  '#8b5cf6',
  '#ec4899',
  '#14b8a6',
  '#f97316',
];

type Tab = 'financial' | 'audit' | 'cohort';

export default function ReportsPage() {
  const { language } = useLanguage();
  const isEn = language === 'en';

  const [tab, setTab] = useState<Tab>('financial');
  const [financial, setFinancial] = useState<any>(null);
  const [audit, setAudit] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [startDate, setStartDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    return d.toISOString().split('T')[0];
  });
  const [endDate, setEndDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [groupBy, setGroupBy] = useState('day');

  const fetchFinancial = async () => {
    setLoading(true);
    setRefreshing(true);
    try {
      const res = await fetch(
        `/api/admin/reports/financial?start=${startDate}&end=${endDate}&group=${groupBy}`,
        { cache: 'no-store' }
      );
      const data = await res.json();
      if (data.success) setFinancial(data.data);
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
    setRefreshing(false);
  };

  const fetchAudit = async () => {
    setLoading(true);
    setRefreshing(true);
    try {
      const res = await fetch(
        `/api/admin/reports/audit?start=${startDate}&end=${endDate}&limit=100`,
        { cache: 'no-store' }
      );
      const data = await res.json();
      if (data.success) setAudit(data.data);
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
    setRefreshing(false);
  };

  useEffect(() => {
    if (tab === 'financial') fetchFinancial();
    else fetchAudit();
  }, [tab, startDate, endDate, groupBy]);

  const exportToExcel = async () => {
    try {
      const ExcelJS = (await import('exceljs')).default;
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet(
        tab === 'financial' ? 'Financial Report' : 'Audit Log Report'
      );

      if (tab === 'financial' && financial) {
        worksheet.columns = [
          { header: 'Chỉ số', key: 'metric', width: 30 },
          { header: 'Giá trị', key: 'value', width: 25 },
        ];
        worksheet.addRow({
          metric: 'Tổng doanh thu (VND)',
          value: financial.summary?.revenue || 0,
        });
        worksheet.addRow({ metric: 'Số đơn hàng', value: financial.summary?.orders || 0 });
        worksheet.addRow({ metric: 'Giá trị trung bình đơn', value: financial.summary?.aov || 0 });
        worksheet.addRow({
          metric: 'Đơn thành công',
          value: financial.summary?.completedOrders || 0,
        });
        worksheet.addRow({ metric: 'Đơn bị hủy', value: financial.summary?.cancelledOrders || 0 });

        if (financial.chartData && Array.isArray(financial.chartData)) {
          worksheet.addRow({});
          worksheet.addRow({ metric: '--- CHI TIẾT THEO THỜI GIAN ---', value: '' });
          worksheet.addRow({ metric: 'Thời gian', value: 'Doanh thu' });
          financial.chartData.forEach((row: any) => {
            worksheet.addRow({
              metric: row.date || row.label,
              value: row.revenue || row.total || 0,
            });
          });
        }
      } else if (tab === 'audit' && audit) {
        worksheet.columns = [
          { header: 'ID', key: 'id', width: 10 },
          { header: 'Thao tác', key: 'action', width: 25 },
          { header: 'Module', key: 'module', width: 20 },
          { header: 'Admin ID', key: 'adminId', width: 15 },
          { header: 'Thời gian', key: 'createdAt', width: 25 },
        ];
        const logs = Array.isArray(audit) ? audit : audit.logs || [];
        logs.forEach((log: any) => {
          worksheet.addRow({
            id: log.id,
            action: log.action,
            module: log.module,
            adminId: log.adminId || log.admin_id,
            createdAt: log.createdAt || log.created_at,
          });
        });
      }

      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
      const url = window.URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `TOAN_Store_${tab}_report_${new Date().toISOString().slice(0, 10)}.xlsx`;
      anchor.click();
      window.URL.revokeObjectURL(url);
      toast.success(isEn ? 'Exported Excel successfully!' : 'Xuất file Excel báo cáo thành công!');
    } catch (err) {
      console.error('Export error:', err);
      toast.error(isEn ? 'Export failed!' : 'Lỗi khi xuất file Excel!');
    }
  };

  const pct = (v: number) => (v >= 0 ? '+' : '') + v.toFixed(1) + '%';

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-zinc-900">
              {isEn ? 'Reports & Audits' : 'Báo cáo & Kiểm toán'}
            </h1>
            <p className="text-sm text-zinc-500 mt-1">
              {isEn
                ? 'Financial analysis and management operations oversight'
                : 'Phân tích tài chính và giám sát hoạt động quản trị'}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={exportToExcel}
              className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl transition-all font-semibold text-sm shadow-sm"
            >
              <Download className="w-4 h-4" />
              {isEn ? 'Export Excel' : 'Xuất Excel'}
            </button>
            <button
              onClick={() => (tab === 'financial' ? fetchFinancial() : fetchAudit())}
              disabled={refreshing}
              className="flex items-center gap-2 px-4 py-2 bg-zinc-900 hover:bg-zinc-700 text-white rounded-xl transition-all font-semibold text-sm disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
              Làm mới
            </button>
            <div className="flex gap-2">
              <button
                onClick={() => setTab('financial')}
                className={`px-4 py-2 text-sm font-medium rounded-lg transition ${tab === 'financial' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-zinc-700 hover:bg-gray-200'}`}
              >
                <DollarSign className="inline h-4 w-4 mr-1" />
                {isEn ? 'Finance' : 'Tài chính'}
              </button>
              <button
                onClick={() => setTab('audit')}
                className={`px-4 py-2 text-sm font-medium rounded-lg transition ${tab === 'audit' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-zinc-700 hover:bg-gray-200'}`}
              >
                <ShieldAlert className="inline h-4 w-4 mr-1" />
                {isEn ? 'Audit Logs' : 'Kiểm toán'}
              </button>
              <button
                onClick={() => setTab('cohort')}
                className={`px-4 py-2 text-sm font-medium rounded-lg transition ${tab === 'cohort' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-zinc-700 hover:bg-gray-200'}`}
              >
                <Users className="inline h-4 w-4 mr-1" />
                {isEn ? 'Cohort Retention' : 'Tỷ lệ giữ chân (Cohort)'}
              </button>
            </div>
          </div>
        </div>

        {/* Date filters */}
        <div className="bg-white rounded-3xl shadow-sm border border-zinc-100 p-6 flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-zinc-700">{isEn ? 'From:' : 'Từ:'}</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => {
                const val = e.target.value;
                if (val && endDate && val > endDate) {
                  toast.error(
                    isEn
                      ? 'Start date cannot be after end date'
                      : 'Ngày bắt đầu không được lớn hơn ngày kết thúc'
                  );
                  return;
                }
                setStartDate(val);
              }}
              className="border rounded-md px-3 py-1.5 text-sm"
            />
          </div>
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-zinc-700">{isEn ? 'To:' : 'Đến:'}</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => {
                const val = e.target.value;
                if (val && startDate && val < startDate) {
                  toast.error(
                    isEn
                      ? 'End date cannot be before start date'
                      : 'Ngày kết thúc không được nhỏ hơn ngày bắt đầu'
                  );
                  return;
                }
                setEndDate(val);
              }}
              className="border rounded-md px-3 py-1.5 text-sm"
            />
          </div>
          {tab === 'financial' && (
            <div className="flex gap-1">
              {[
                { v: 'day', l: isEn ? 'Day' : 'Ngày' },
                { v: 'week', l: isEn ? 'Week' : 'Tuần' },
                { v: 'month', l: isEn ? 'Month' : 'Tháng' },
              ].map((o) => (
                <button
                  key={o.v}
                  onClick={() => setGroupBy(o.v)}
                  className={`px-3 py-1.5 text-xs rounded-md ${groupBy === o.v ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
                >
                  {o.l}
                </button>
              ))}
            </div>
          )}
          <button
            onClick={() => (tab === 'financial' ? fetchFinancial() : fetchAudit())}
            className="ml-auto px-4 py-1.5 bg-gray-800 text-white text-sm rounded-md hover:bg-gray-900 flex items-center gap-1"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            {isEn ? 'Refresh' : 'Làm mới'}
          </button>
        </div>

        {loading ? (
          <TableSkeleton rows={6} columns={5} />
        ) : tab === 'financial' ? (
          <FinancialTab data={financial} />
        ) : tab === 'audit' ? (
          <AuditTab data={audit} />
        ) : (
          <CohortTab startDate={startDate} endDate={endDate} />
        )}
      </div>
    </AdminLayout>
  );
}

function StatCard({ label, value, sub, icon: Icon, color, change }: any) {
  const { language } = useLanguage();
  const isEn = language === 'en';

  return (
    <div className="bg-white rounded-lg shadow p-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium text-zinc-500 uppercase tracking-wide">{label}</p>
          <p className="text-xl font-bold text-zinc-900 mt-1">{value}</p>
          {sub && <p className="text-xs text-zinc-500 mt-0.5">{sub}</p>}
        </div>
        <div className={`p-2.5 rounded-lg ${color}`}>
          <Icon className="h-5 w-5 text-white" />
        </div>
      </div>
      {change !== undefined && (
        <div
          className={`mt-2 flex items-center text-xs font-medium ${change >= 0 ? 'text-green-600' : 'text-red-600'}`}
        >
          {change >= 0 ? (
            <ArrowUpRight className="h-3.5 w-3.5" />
          ) : (
            <ArrowDownRight className="h-3.5 w-3.5" />
          )}
          <span>
            {(change >= 0 ? '+' : '') + change.toFixed(1)}%{' '}
            {isEn ? 'vs previous period' : 'so với kỳ trước'}
          </span>
        </div>
      )}
    </div>
  );
}

function FinancialTab({ data }: { data: any }) {
  const { language } = useLanguage();
  const isEn = language === 'en';

  if (!data)
    return (
      <p className="text-center text-zinc-500 py-12">{isEn ? 'No data' : 'Không có dữ liệu'}</p>
    );
  const s = data.summary;
  const c = data.comparison;
  const d = data.discounts;
  const r = data.refunds;

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label={isEn ? 'Gross Revenue' : 'Tổng doanh thu'}
          value={formatCurrency(s.grossRevenue)}
          icon={DollarSign}
          color="bg-green-500"
          change={c.revenueGrowth}
        />
        <StatCard
          label={isEn ? 'Gross Profit' : 'Lợi nhuận gộp'}
          value={formatCurrency(s.grossProfit)}
          sub={isEn ? `Margin: ${s.grossMargin}%` : `Biên LN: ${s.grossMargin}%`}
          icon={TrendingUp}
          color="bg-purple-500"
        />
        <StatCard
          label={isEn ? 'Orders' : 'Đơn hàng'}
          value={s.totalOrders.toLocaleString()}
          sub={isEn ? `Delivered: ${s.deliveredOrders}` : `Đã giao: ${s.deliveredOrders}`}
          icon={Package}
          color="bg-blue-500"
          change={c.orderGrowth}
        />
        <StatCard
          label={isEn ? 'Avg Order Value' : 'Giá trị TB/đơn'}
          value={formatCurrency(s.avgOrderValue)}
          icon={BarChart3}
          color="bg-amber-500"
          change={c.avgOrderGrowth}
        />
      </div>

      {/* Revenue Chart */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-lg font-semibold text-zinc-900 mb-4">
          {isEn ? 'Revenue Chart' : 'Biểu đồ doanh thu'}
        </h2>
        {data.revenueByPeriod?.length > 0 ? (
          <ResponsiveContainer width="100%" height={320}>
            <LineChart data={data.revenueByPeriod}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="period" tick={{ fontSize: 11 }} />
              <YAxis tickFormatter={(v: number) => `${(v / 1e6).toFixed(0)}M`} />
              <Tooltip formatter={(v: any) => formatCurrency(v)} />
              <Legend />
              <Line
                type="monotone"
                dataKey="grossRevenue"
                stroke="#10b981"
                strokeWidth={2}
                name={isEn ? 'Revenue' : 'Doanh thu'}
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="netRevenue"
                stroke="#8b5cf6"
                strokeWidth={2}
                name={isEn ? 'Net Revenue' : 'Doanh thu ròng'}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <p className="text-gray-400 text-center py-10">{isEn ? 'No data' : 'Chưa có dữ liệu'}</p>
        )}
      </div>

      {/* Financial Details Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Tax & Shipping */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="font-semibold text-zinc-900 mb-4">
            {isEn ? 'Tax & Shipping' : 'Thuế & Vận chuyển'}
          </h3>
          <div className="space-y-3">
            <div className="flex justify-between p-3 bg-blue-50 rounded-lg">
              <span className="text-sm text-gray-600">
                {isEn ? 'Collected VAT' : 'Thuế VAT thu'}
              </span>
              <span className="font-bold text-blue-700">
                {formatCurrency(data.taxAndShipping.totalTax)}
              </span>
            </div>
            <div className="flex justify-between p-3 bg-green-50 rounded-lg">
              <span className="text-sm text-gray-600">
                {isEn ? 'Shipping Fee' : 'Phí vận chuyển'}
              </span>
              <span className="font-bold text-green-700">
                {formatCurrency(data.taxAndShipping.totalShipping)}
              </span>
            </div>
            <div className="flex justify-between p-3 bg-orange-50 rounded-lg">
              <span className="text-sm text-gray-600">
                {isEn ? 'Cost of Goods Sold (COGS)' : 'Giá vốn (COGS)'}
              </span>
              <span className="font-bold text-orange-700">{formatCurrency(s.totalCogs)}</span>
            </div>
          </div>
        </div>

        {/* Discounts */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="font-semibold text-zinc-900 mb-4">{isEn ? 'Discounts' : 'Chiết khấu'}</h3>
          <div className="space-y-3">
            <div className="flex justify-between p-3 bg-red-50 rounded-lg">
              <span className="text-sm text-gray-600">
                {isEn ? 'Direct Discount' : 'Giảm giá trực tiếp'}
              </span>
              <span className="font-bold text-red-700">{formatCurrency(d.promotionDiscount)}</span>
            </div>
            <div className="flex justify-between p-3 bg-pink-50 rounded-lg">
              <span className="text-sm text-gray-600">{isEn ? 'Voucher' : 'Voucher'}</span>
              <span className="font-bold text-pink-700">{formatCurrency(d.voucherDiscount)}</span>
            </div>
            <div className="flex justify-between p-3 bg-purple-50 rounded-lg">
              <span className="text-sm text-gray-600">{isEn ? 'Gift Card' : 'Thẻ quà tặng'}</span>
              <span className="font-bold text-purple-700">
                {formatCurrency(d.giftcardDiscount)}
              </span>
            </div>
            <div className="flex justify-between p-3 bg-gray-100 rounded-lg border">
              <span className="text-sm font-medium text-gray-800">
                {isEn ? 'Total Discounts' : 'Tổng chiết khấu'}
              </span>
              <span className="font-bold text-red-600">{formatCurrency(d.totalDiscounts)}</span>
            </div>
            <p className="text-xs text-zinc-500">
              {d.ordersWithDiscount} {isEn ? 'orders with discount' : 'đơn có CK'} ({d.discountRate}
              %)
            </p>
          </div>
        </div>

        {/* Refunds */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="font-semibold text-zinc-900 mb-4">{isEn ? 'Refunds' : 'Hoàn tiền'}</h3>
          <div className="space-y-3">
            <div className="flex justify-between p-3 bg-green-50 rounded-lg">
              <span className="text-sm text-gray-600">{isEn ? 'Approved' : 'Đã duyệt'}</span>
              <div className="text-right">
                <span className="font-bold text-green-700">{formatCurrency(r.approved)}</span>
                <p className="text-xs text-zinc-500">
                  {r.approvedCount} {isEn ? 'requests' : 'yêu cầu'}
                </p>
              </div>
            </div>
            <div className="flex justify-between p-3 bg-yellow-50 rounded-lg">
              <span className="text-sm text-gray-600">{isEn ? 'Pending' : 'Đang chờ'}</span>
              <div className="text-right">
                <span className="font-bold text-yellow-700">{formatCurrency(r.pending)}</span>
                <p className="text-xs text-zinc-500">
                  {r.pendingCount} {isEn ? 'requests' : 'yêu cầu'}
                </p>
              </div>
            </div>
            <p className="text-xs text-zinc-500">
              {isEn ? 'Refund Rate' : 'Tỷ lệ hoàn tiền'}: {r.refundRate}%
            </p>
          </div>
        </div>
      </div>

      {/* Payment Methods & Order Status */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="font-semibold text-zinc-900 mb-4">
            {isEn ? 'Payment Methods' : 'Phương thức thanh toán'}
          </h3>
          {data.paymentMethods?.length > 0 ? (
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={data.paymentMethods}
                  dataKey="revenue"
                  nameKey="method"
                  cx="50%"
                  cy="50%"
                  outerRadius={90}
                  label={({ method, count }: any) => `${method} (${count})`}
                >
                  {data.paymentMethods.map((_: any, i: number) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(v: any) => formatCurrency(v)} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-gray-400 text-center py-8">
              {isEn ? 'No data' : 'Không có dữ liệu'}
            </p>
          )}
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="font-semibold text-zinc-900 mb-4">
            {isEn ? 'Top Products by Revenue' : 'Top sản phẩm theo doanh thu'}
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-zinc-500 border-b">
                  <th className="pb-2">{isEn ? 'Product' : 'Sản phẩm'}</th>
                  <th className="pb-2 text-right">{isEn ? 'Revenue' : 'Doanh thu'}</th>
                  <th className="pb-2 text-right">{isEn ? 'Profit' : 'LN'}</th>
                  <th className="pb-2 text-right">{isEn ? 'Margin' : 'Biên'}</th>
                </tr>
              </thead>
              <tbody>
                {data.topProducts?.slice(0, 8).map((p: any) => (
                  <tr key={p.productId} className="border-b last:border-0">
                    <td className="py-2 max-w-[200px] truncate">{p.name}</td>
                    <td className="py-2 text-right font-medium">{formatCurrency(p.revenue)}</td>
                    <td className="py-2 text-right text-green-600">{formatCurrency(p.profit)}</td>
                    <td className="py-2 text-right">
                      <span
                        className={`text-xs px-1.5 py-0.5 rounded ${p.margin > 30 ? 'bg-green-100 text-green-700' : p.margin > 15 ? 'bg-yellow-100 text-yellow-700' : 'bg-red-100 text-red-700'}`}
                      >
                        {p.margin}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

function AuditTab({ data }: { data: any }) {
  const { language } = useLanguage();
  const isEn = language === 'en';

  if (!data)
    return (
      <p className="text-center text-zinc-500 py-12">{isEn ? 'No data' : 'Không có dữ liệu'}</p>
    );

  const getSeverityColor = (s: string) => {
    if (s === 'critical') return 'bg-rose-100 text-rose-800 border-red-200';
    if (s === 'warning') return 'bg-amber-100 text-amber-800 border-yellow-200';
    return 'bg-blue-100 text-blue-800 border-blue-200';
  };

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label={isEn ? 'Total Actions' : 'Tổng hành động'}
          value={data.statistics.totalActions.toLocaleString()}
          icon={FileText}
          color="bg-blue-500"
        />
        <StatCard
          label={isEn ? 'Active Admins' : 'Admin hoạt động'}
          value={data.statistics.byAdmin.length}
          icon={Users}
          color="bg-green-500"
        />
        <StatCard
          label={isEn ? 'Sensitive Actions' : 'Hành động nhạy cảm'}
          value={data.sensitiveActions.length}
          icon={ShieldAlert}
          color="bg-red-500"
        />
        <StatCard
          label={isEn ? 'After Hours' : 'Ngoài giờ HC'}
          value={data.afterHoursActivity.length}
          icon={Clock}
          color="bg-amber-500"
        />
      </div>

      {/* Anomalies */}
      {data.anomalies?.length > 0 && (
        <div className="space-y-3">
          <h3 className="font-semibold text-zinc-900 flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-amber-500" />
            {isEn ? 'Anomaly Alerts' : 'Cảnh báo bất thường'}
          </h3>
          {data.anomalies.map((a: any, i: number) => (
            <div key={i} className={`p-4 rounded-lg border ${getSeverityColor(a.severity)}`}>
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-xs font-bold uppercase">{a.type}</span>
                  <p className="text-sm mt-1">{a.description}</p>
                </div>
                <span
                  className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${a.severity === 'critical' ? 'bg-red-600 text-white' : a.severity === 'warning' ? 'bg-yellow-600 text-white' : 'bg-blue-600 text-white'}`}
                >
                  {a.severity}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Activity by Admin */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="font-semibold text-zinc-900 mb-4">
            {isEn ? 'Activity by Admin' : 'Hoạt động theo Admin'}
          </h3>
          {data.statistics.byAdmin.length > 0 ? (
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={data.statistics.byAdmin.slice(0, 8)} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" />
                <YAxis dataKey="adminName" type="category" width={120} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar
                  dataKey="actions"
                  fill="#3b82f6"
                  name={isEn ? 'Actions' : 'Hành động'}
                  radius={[0, 4, 4, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-gray-400 text-center py-8">
              {isEn ? 'No data' : 'Không có dữ liệu'}
            </p>
          )}
        </div>

        {/* Activity by Module */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="font-semibold text-zinc-900 mb-4">
            {isEn ? 'Activity by Module' : 'Hoạt động theo Module'}
          </h3>
          {data.statistics.byModule.length > 0 ? (
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={data.statistics.byModule.slice(0, 8)}
                  dataKey="actions"
                  nameKey="module"
                  cx="50%"
                  cy="50%"
                  outerRadius={90}
                  label={(item: any) => `${item.module} (${item.actions})`}
                >
                  {data.statistics.byModule.slice(0, 8).map((_: any, i: number) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-gray-400 text-center py-8">
              {isEn ? 'No data' : 'Không có dữ liệu'}
            </p>
          )}
        </div>
      </div>

      {/* Security Events */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="font-semibold text-zinc-900 mb-4">
          {isEn ? 'Security Events' : 'Sự kiện bảo mật'}
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
          {data.security.summary.map((s: any) => (
            <div
              key={s.type}
              className={`p-3 rounded-lg ${s.type.includes('failed') || s.type.includes('unauthorized') ? 'bg-red-50' : s.type.includes('success') ? 'bg-green-50' : 'bg-gray-50'}`}
            >
              <p className="text-xs text-zinc-500 truncate">{s.type.replace(/_/g, ' ')}</p>
              <p className="text-xl font-bold">{s.count}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Sensitive Actions Table */}
      <div className="bg-white rounded-lg shadow">
        <div className="px-6 py-4 border-b">
          <h3 className="font-semibold text-zinc-900">
            {isEn ? 'Recent Sensitive Actions' : 'Hành động nhạy cảm gần đây'}
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 text-left text-zinc-500">
                <th className="px-4 py-3">{isEn ? 'Time' : 'Thời gian'}</th>
                <th className="px-4 py-3">{isEn ? 'Admin' : 'Admin'}</th>
                <th className="px-4 py-3">{isEn ? 'Action' : 'Hành động'}</th>
                <th className="px-4 py-3">{isEn ? 'Module' : 'Module'}</th>
                <th className="px-4 py-3">{isEn ? 'IP' : 'IP'}</th>
              </tr>
            </thead>
            <tbody>
              {data.sensitiveActions.slice(0, 20).map((a: any) => (
                <tr key={a.id} className="border-b hover:bg-gray-50">
                  <td className="px-4 py-2.5 text-xs text-zinc-500 whitespace-nowrap">
                    {new Date(a.time).toLocaleString(isEn ? 'en-US' : 'vi-VN')}
                  </td>
                  <td className="px-4 py-2.5 font-medium">{a.admin}</td>
                  <td className="px-4 py-2.5">
                    <span className="px-2 py-0.5 bg-red-100 text-red-700 text-xs rounded font-medium">
                      {a.action}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-gray-600">{a.module}</td>
                  <td className="px-4 py-2.5 text-xs text-gray-400 font-mono">{a.ip}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {data.sensitiveActions.length === 0 && (
            <p className="text-gray-400 text-center py-8">
              {isEn ? 'No sensitive actions found' : 'Không có hành động nhạy cảm nào'}
            </p>
          )}
        </div>
      </div>

      {/* Full Activity Log */}
      <div className="bg-white rounded-lg shadow">
        <div className="px-6 py-4 border-b flex items-center justify-between">
          <h3 className="font-semibold text-zinc-900">
            {isEn ? 'Full Activity Log' : 'Nhật ký hoạt động đầy đủ'}
          </h3>
          <span className="text-xs text-gray-400">
            {data.pagination.total} {isEn ? 'records' : 'bản ghi'}
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 text-left text-zinc-500">
                <th className="px-4 py-3">{isEn ? 'Time' : 'Thời gian'}</th>
                <th className="px-4 py-3">{isEn ? 'Admin' : 'Admin'}</th>
                <th className="px-4 py-3">{isEn ? 'Action' : 'Hành động'}</th>
                <th className="px-4 py-3">{isEn ? 'Module' : 'Module'}</th>
                <th className="px-4 py-3">{isEn ? 'Target' : 'Target'}</th>
                <th className="px-4 py-3">{isEn ? 'IP' : 'IP'}</th>
              </tr>
            </thead>
            <tbody>
              {data.logs.slice(0, 50).map((l: any) => (
                <tr key={l.id} className="border-b hover:bg-gray-50">
                  <td className="px-4 py-2 text-xs text-zinc-500 whitespace-nowrap">
                    {new Date(l.createdAt).toLocaleString(isEn ? 'en-US' : 'vi-VN')}
                  </td>
                  <td className="px-4 py-2 font-medium text-zinc-900">
                    {l.adminName || l.adminUsername}
                  </td>
                  <td className="px-4 py-2">
                    <span
                      className={`px-2 py-0.5 text-xs rounded font-medium ${l.action.startsWith('DELETE') ? 'bg-red-100 text-red-700' : l.action.startsWith('CREATE') ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'}`}
                    >
                      {l.action}
                    </span>
                  </td>
                  <td className="px-4 py-2 text-gray-600">{l.entityType}</td>
                  <td className="px-4 py-2 text-zinc-500 font-mono text-xs">{l.entityId || '-'}</td>
                  <td className="px-4 py-2 text-xs text-gray-400 font-mono">{l.ipAddress}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function CohortTab({ startDate, endDate }: { startDate: string; endDate: string }) {
  const { language } = useLanguage();
  const isEn = language === 'en';

  const [cohorts, setCohorts] = useState<
    Array<{
      cohortMonth: string;
      label: string;
      totalUsers: number;
      rates: (number | null)[];
    }>
  >([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchCohort = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/reports/cohort?start=${startDate}&end=${endDate}`, {
        cache: 'no-store',
      });
      const data = await res.json();
      if (data.success) {
        setCohorts(data.data.cohorts);
      } else {
        setError(data.error || 'Lỗi không xác định');
      }
    } catch (e) {
      setError('Không thể kết nối API');
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCohort();
  }, [startDate, endDate]); // eslint-disable-line react-hooks/exhaustive-deps

  const getCellStyle = (rate: number | null) => {
    if (rate === null) return 'bg-zinc-100 text-zinc-400';
    if (rate >= 50) return 'bg-emerald-500 text-white';
    if (rate >= 40) return 'bg-emerald-300 text-emerald-950';
    if (rate >= 30) return 'bg-amber-200 text-amber-950';
    if (rate >= 20) return 'bg-orange-200 text-orange-950';
    return 'bg-rose-100 text-rose-800';
  };

  const offsetLabels = isEn
    ? ['Month 0', 'Month 1', 'Month 2', 'Month 3', 'Month 4', 'Month 5']
    : ['Tháng 0', 'Tháng 1', 'Tháng 2', 'Tháng 3', 'Tháng 4', 'Tháng 5'];

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl shadow-sm border border-zinc-100 p-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-6">
          <div>
            <h3 className="text-xl font-bold text-zinc-900">
              {isEn ? 'Cohort Retention Analysis' : 'Phân Tích Retention Rate (Cohort Analysis)'}
            </h3>
            <p className="text-xs text-zinc-500 mt-1 max-w-xl">
              {isEn
                ? '% of new customers in each registration cohort who made a purchase in subsequent months.'
                : 'Tỷ lệ % khách hàng mới (theo tháng đăng ký) quay lại mua hàng trong các tháng tiếp theo.'}
            </p>
          </div>

          {/* Refresh button */}
          <div className="flex items-center gap-2 flex-shrink-0">
            <button
              onClick={() => fetchCohort()}
              disabled={loading}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-zinc-100 hover:bg-zinc-200 text-zinc-700 text-xs font-bold rounded-lg transition-colors disabled:opacity-50"
              title={isEn ? 'Refresh' : 'Làm mới'}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>{isEn ? 'Refresh' : 'Làm mới'}</span>
            </button>
          </div>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center gap-3 mb-4 text-[11px] font-semibold">
          <span className="flex items-center gap-1">
            <span className="w-3 h-3 rounded bg-emerald-500 inline-block" />
            ≥50%
          </span>
          <span className="flex items-center gap-1">
            <span className="w-3 h-3 rounded bg-emerald-300 inline-block" />
            40–50%
          </span>
          <span className="flex items-center gap-1">
            <span className="w-3 h-3 rounded bg-amber-200 inline-block" />
            30–40%
          </span>
          <span className="flex items-center gap-1">
            <span className="w-3 h-3 rounded bg-orange-200 inline-block" />
            20–30%
          </span>
          <span className="flex items-center gap-1">
            <span className="w-3 h-3 rounded bg-rose-100 inline-block" />
            &lt;20%
          </span>
          <span className="flex items-center gap-1">
            <span className="w-3 h-3 rounded bg-zinc-100 inline-block" />
            {isEn ? 'N/A (future)' : 'Chưa tới'}
          </span>
        </div>

        {/* Error */}
        {error && (
          <div className="flex items-center gap-2 p-4 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-sm mb-4">
            <AlertTriangle className="w-4 h-4 flex-shrink-0" />
            {error}
          </div>
        )}

        {/* Table */}
        {loading ? (
          <div className="space-y-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-10 bg-zinc-100 animate-pulse rounded-lg" />
            ))}
          </div>
        ) : cohorts.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-zinc-400">
            <Users className="w-12 h-12 mb-3 opacity-30" />
            <p className="text-sm font-medium">
              {isEn ? 'No cohort data available' : 'Chưa có dữ liệu cohort'}
            </p>
            <p className="text-xs mt-1">
              {isEn
                ? 'Users need to register and place orders first.'
                : 'Cần có user đăng ký và đặt hàng trước.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-center border-collapse">
              <thead>
                <tr className="bg-zinc-50 border-b border-zinc-100 text-[11px] font-bold text-zinc-500 uppercase tracking-wider">
                  <th className="p-3 text-left">
                    {isEn ? 'Cohort (Registration Month)' : 'Cohort (Tháng đăng ký)'}
                  </th>
                  <th className="p-3">{isEn ? 'New Users' : 'Khách mới'}</th>
                  {offsetLabels.map((l, i) => (
                    <th key={i} className="p-3 min-w-[80px]">
                      {l}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 font-medium">
                {cohorts.map((c) => (
                  <tr key={c.cohortMonth} className="hover:bg-zinc-50/60 transition-colors">
                    <td className="p-3 text-left font-bold text-zinc-900 whitespace-nowrap">
                      {c.label}
                    </td>
                    <td className="p-3 font-semibold text-zinc-700">
                      {c.totalUsers.toLocaleString()}
                    </td>
                    {c.rates.map((rate, i) => (
                      <td key={i} className="p-1.5">
                        <div
                          className={`py-1.5 px-2 rounded-lg text-xs font-extrabold ${getCellStyle(rate)}`}
                        >
                          {rate === null ? '–' : `${rate}%`}
                        </div>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Footer note */}
        {!loading && cohorts.length > 0 && (
          <p className="text-[11px] text-zinc-400 mt-4">
            {isEn
              ? '* Month 0 = registration month (always 100%). Subsequent months show % of users who placed at least 1 paid order.'
              : '* Tháng 0 = tháng đăng ký (luôn 100%). Các tháng sau là % user có ít nhất 1 đơn hàng đã thanh toán.'}
          </p>
        )}
      </div>
    </div>
  );
}
