'use client';

import { useEffect, useState } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import { formatCurrency } from '@/lib/utils/date-utils';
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
} from 'lucide-react';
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

type Tab = 'financial' | 'audit';

export default function ReportsPage() {
  const [tab, setTab] = useState<Tab>('financial');
  const [financial, setFinancial] = useState<any>(null);
  const [audit, setAudit] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [startDate, setStartDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    return d.toISOString().split('T')[0];
  });
  const [endDate, setEndDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [groupBy, setGroupBy] = useState('day');

  const fetchFinancial = async () => {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/admin/reports/financial?start=${startDate}&end=${endDate}&group=${groupBy}`
      );
      const data = await res.json();
      if (data.success) setFinancial(data.data);
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  const fetchAudit = async () => {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/admin/reports/audit?start=${startDate}&end=${endDate}&limit=100`
      );
      const data = await res.json();
      if (data.success) setAudit(data.data);
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  useEffect(() => {
    if (tab === 'financial') fetchFinancial();
    else fetchAudit();
  }, [tab, startDate, endDate, groupBy]);

  const pct = (v: number) => (v >= 0 ? '+' : '') + v.toFixed(1) + '%';

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-zinc-900">Báo cáo & Kiểm toán</h1>
            <p className="text-sm text-zinc-500 mt-1">
              Phân tích tài chính và giám sát hoạt động quản trị
            </p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setTab('financial')}
              className={`px-4 py-2 text-sm font-medium rounded-lg transition ${tab === 'financial' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-zinc-700 hover:bg-gray-200'}`}
            >
              <DollarSign className="inline h-4 w-4 mr-1" />
              Tài chính
            </button>
            <button
              onClick={() => setTab('audit')}
              className={`px-4 py-2 text-sm font-medium rounded-lg transition ${tab === 'audit' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-zinc-700 hover:bg-gray-200'}`}
            >
              <ShieldAlert className="inline h-4 w-4 mr-1" />
              Kiểm toán
            </button>
          </div>
        </div>

        {/* Date filters */}
        <div className="bg-white rounded-3xl shadow-sm border border-zinc-100 p-6 flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-zinc-700">Từ:</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="border rounded-md px-3 py-1.5 text-sm"
            />
          </div>
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-zinc-700">Đến:</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="border rounded-md px-3 py-1.5 text-sm"
            />
          </div>
          {tab === 'financial' && (
            <div className="flex gap-1">
              {[
                { v: 'day', l: 'Ngày' },
                { v: 'week', l: 'Tuần' },
                { v: 'month', l: 'Tháng' },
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
            Làm mới
          </button>
        </div>

        {loading ? (
          <TableSkeleton rows={6} columns={5} />
        ) : tab === 'financial' ? (
          <FinancialTab data={financial} />
        ) : (
          <AuditTab data={audit} />
        )}
      </div>
    </AdminLayout>
  );
}

function StatCard({ label, value, sub, icon: Icon, color, change }: any) {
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
          <span>{(change >= 0 ? '+' : '') + change.toFixed(1)}% so với kỳ trước</span>
        </div>
      )}
    </div>
  );
}

function FinancialTab({ data }: { data: any }) {
  if (!data) return <p className="text-center text-zinc-500 py-12">Không có dữ liệu</p>;
  const s = data.summary;
  const c = data.comparison;
  const d = data.discounts;
  const r = data.refunds;

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Tổng doanh thu"
          value={formatCurrency(s.grossRevenue)}
          icon={DollarSign}
          color="bg-green-500"
          change={c.revenueGrowth}
        />
        <StatCard
          label="Lợi nhuận gộp"
          value={formatCurrency(s.grossProfit)}
          sub={`Biên LN: ${s.grossMargin}%`}
          icon={TrendingUp}
          color="bg-purple-500"
        />
        <StatCard
          label="Đơn hàng"
          value={s.totalOrders.toLocaleString()}
          sub={`Đã giao: ${s.deliveredOrders}`}
          icon={Package}
          color="bg-blue-500"
          change={c.orderGrowth}
        />
        <StatCard
          label="Giá trị TB/đơn"
          value={formatCurrency(s.avgOrderValue)}
          icon={BarChart3}
          color="bg-amber-500"
          change={c.avgOrderGrowth}
        />
      </div>

      {/* Revenue Chart */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-lg font-semibold text-zinc-900 mb-4">Biểu đồ doanh thu</h2>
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
                name="Doanh thu"
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="netRevenue"
                stroke="#8b5cf6"
                strokeWidth={2}
                name="Doanh thu ròng"
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <p className="text-gray-400 text-center py-10">Chưa có dữ liệu</p>
        )}
      </div>

      {/* Financial Details Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Tax & Shipping */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="font-semibold text-zinc-900 mb-4">Thuế & Vận chuyển</h3>
          <div className="space-y-3">
            <div className="flex justify-between p-3 bg-blue-50 rounded-lg">
              <span className="text-sm text-gray-600">Thuế VAT thu</span>
              <span className="font-bold text-blue-700">
                {formatCurrency(data.taxAndShipping.totalTax)}
              </span>
            </div>
            <div className="flex justify-between p-3 bg-green-50 rounded-lg">
              <span className="text-sm text-gray-600">Phí vận chuyển</span>
              <span className="font-bold text-green-700">
                {formatCurrency(data.taxAndShipping.totalShipping)}
              </span>
            </div>
            <div className="flex justify-between p-3 bg-orange-50 rounded-lg">
              <span className="text-sm text-gray-600">Giá vốn (COGS)</span>
              <span className="font-bold text-orange-700">{formatCurrency(s.totalCogs)}</span>
            </div>
          </div>
        </div>

        {/* Discounts */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="font-semibold text-zinc-900 mb-4">Chiết khấu</h3>
          <div className="space-y-3">
            <div className="flex justify-between p-3 bg-red-50 rounded-lg">
              <span className="text-sm text-gray-600">Giảm giá trực tiếp</span>
              <span className="font-bold text-red-700">{formatCurrency(d.promotionDiscount)}</span>
            </div>
            <div className="flex justify-between p-3 bg-pink-50 rounded-lg">
              <span className="text-sm text-gray-600">Voucher</span>
              <span className="font-bold text-pink-700">{formatCurrency(d.voucherDiscount)}</span>
            </div>
            <div className="flex justify-between p-3 bg-purple-50 rounded-lg">
              <span className="text-sm text-gray-600">Thẻ quà tặng</span>
              <span className="font-bold text-purple-700">
                {formatCurrency(d.giftcardDiscount)}
              </span>
            </div>
            <div className="flex justify-between p-3 bg-gray-100 rounded-lg border">
              <span className="text-sm font-medium text-gray-800">Tổng chiết khấu</span>
              <span className="font-bold text-red-600">{formatCurrency(d.totalDiscounts)}</span>
            </div>
            <p className="text-xs text-zinc-500">
              {d.ordersWithDiscount} đơn có CK ({d.discountRate}%)
            </p>
          </div>
        </div>

        {/* Refunds */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="font-semibold text-zinc-900 mb-4">Hoàn tiền</h3>
          <div className="space-y-3">
            <div className="flex justify-between p-3 bg-green-50 rounded-lg">
              <span className="text-sm text-gray-600">Đã duyệt</span>
              <div className="text-right">
                <span className="font-bold text-green-700">{formatCurrency(r.approved)}</span>
                <p className="text-xs text-zinc-500">{r.approvedCount} yêu cầu</p>
              </div>
            </div>
            <div className="flex justify-between p-3 bg-yellow-50 rounded-lg">
              <span className="text-sm text-gray-600">Đang chờ</span>
              <div className="text-right">
                <span className="font-bold text-yellow-700">{formatCurrency(r.pending)}</span>
                <p className="text-xs text-zinc-500">{r.pendingCount} yêu cầu</p>
              </div>
            </div>
            <p className="text-xs text-zinc-500">Tỷ lệ hoàn tiền: {r.refundRate}%</p>
          </div>
        </div>
      </div>

      {/* Payment Methods & Order Status */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="font-semibold text-zinc-900 mb-4">Phương thức thanh toán</h3>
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
            <p className="text-gray-400 text-center py-8">Không có dữ liệu</p>
          )}
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="font-semibold text-zinc-900 mb-4">Top sản phẩm theo doanh thu</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-zinc-500 border-b">
                  <th className="pb-2">Sản phẩm</th>
                  <th className="pb-2 text-right">Doanh thu</th>
                  <th className="pb-2 text-right">LN</th>
                  <th className="pb-2 text-right">Biên</th>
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
  if (!data) return <p className="text-center text-zinc-500 py-12">Không có dữ liệu</p>;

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
          label="Tổng hành động"
          value={data.statistics.totalActions.toLocaleString()}
          icon={FileText}
          color="bg-blue-500"
        />
        <StatCard
          label="Admin hoạt động"
          value={data.statistics.byAdmin.length}
          icon={Users}
          color="bg-green-500"
        />
        <StatCard
          label="Hành động nhạy cảm"
          value={data.sensitiveActions.length}
          icon={ShieldAlert}
          color="bg-red-500"
        />
        <StatCard
          label="Ngoài giờ HC"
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
            Cảnh báo bất thường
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
          <h3 className="font-semibold text-zinc-900 mb-4">Hoạt động theo Admin</h3>
          {data.statistics.byAdmin.length > 0 ? (
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={data.statistics.byAdmin.slice(0, 8)} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" />
                <YAxis dataKey="adminName" type="category" width={120} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="actions" fill="#3b82f6" name="Hành động" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-gray-400 text-center py-8">Không có dữ liệu</p>
          )}
        </div>

        {/* Activity by Module */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="font-semibold text-zinc-900 mb-4">Hoạt động theo Module</h3>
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
                  label={({ module, actions }: any) => `${module} (${actions})`}
                >
                  {data.statistics.byModule.slice(0, 8).map((_: any, i: number) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-gray-400 text-center py-8">Không có dữ liệu</p>
          )}
        </div>
      </div>

      {/* Security Events */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="font-semibold text-zinc-900 mb-4">Sự kiện bảo mật</h3>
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
          <h3 className="font-semibold text-zinc-900">Hành động nhạy cảm gần đây</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 text-left text-zinc-500">
                <th className="px-4 py-3">Thời gian</th>
                <th className="px-4 py-3">Admin</th>
                <th className="px-4 py-3">Hành động</th>
                <th className="px-4 py-3">Module</th>
                <th className="px-4 py-3">IP</th>
              </tr>
            </thead>
            <tbody>
              {data.sensitiveActions.slice(0, 20).map((a: any) => (
                <tr key={a.id} className="border-b hover:bg-gray-50">
                  <td className="px-4 py-2.5 text-xs text-zinc-500 whitespace-nowrap">
                    {new Date(a.time).toLocaleString('vi-VN')}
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
            <p className="text-gray-400 text-center py-8">Không có hành động nhạy cảm nào</p>
          )}
        </div>
      </div>

      {/* Full Activity Log */}
      <div className="bg-white rounded-lg shadow">
        <div className="px-6 py-4 border-b flex items-center justify-between">
          <h3 className="font-semibold text-zinc-900">Nhật ký hoạt động đầy đủ</h3>
          <span className="text-xs text-gray-400">{data.pagination.total} bản ghi</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 text-left text-zinc-500">
                <th className="px-4 py-3">Thời gian</th>
                <th className="px-4 py-3">Admin</th>
                <th className="px-4 py-3">Hành động</th>
                <th className="px-4 py-3">Module</th>
                <th className="px-4 py-3">Target</th>
                <th className="px-4 py-3">IP</th>
              </tr>
            </thead>
            <tbody>
              {data.logs.slice(0, 50).map((l: any) => (
                <tr key={l.id} className="border-b hover:bg-gray-50">
                  <td className="px-4 py-2 text-xs text-zinc-500 whitespace-nowrap">
                    {new Date(l.createdAt).toLocaleString('vi-VN')}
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
