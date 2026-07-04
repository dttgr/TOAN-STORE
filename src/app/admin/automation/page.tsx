'use client';

import { useEffect, useState } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import {
  Cpu,
  AlertTriangle,
  Clock,
  BarChart3,
  Mail,
  Trash2,
  ShieldCheck,
  Save,
  RefreshCw,
  Settings2,
  ShoppingCart,
  Coins,
  Heart,
  Eye,
  History,
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import { motion } from 'framer-motion';

const AUTOMATION_KEYS = [
  {
    key: 'automation_low_stock_enabled',
    label: 'Cảnh báo kho thấp',
    description: 'Tự động gửi tin nhắn Telegram khi sản phẩm sắp hết hàng.',
    icon: AlertTriangle,
    type: 'boolean',
    group: 'inventory',
  },
  {
    key: 'automation_low_stock_threshold',
    label: 'Ngưỡng kho thấp',
    description: 'Số lượng tối thiểu để kích hoạt cảnh báo.',
    icon: Settings2,
    type: 'number',
    group: 'inventory',
  },
  {
    key: 'automation_cleanup_reservations_enabled',
    label: 'Giải phóng hàng giữ chỗ',
    description: 'Tự động trả lại hàng vào kho nếu khách không thanh toán sau 30p.',
    icon: RefreshCw,
    type: 'boolean',
    group: 'inventory',
  },
  {
    key: 'automation_auto_cancel_orders_enabled',
    label: 'Tự động hủy đơn hàng',
    description: 'Hủy các đơn hàng chờ thanh toán đã quá hạn.',
    icon: Trash2,
    type: 'boolean',
    group: 'orders',
  },
  {
    key: 'automation_auto_cancel_orders_hours',
    label: 'Thời gian hủy (giờ)',
    description: 'Thời gian chờ tối đa trước khi tự động hủy đơn.',
    icon: Clock,
    type: 'number',
    group: 'orders',
  },
  {
    key: 'automation_daily_sales_report_enabled',
    label: 'Báo cáo doanh thu ngày',
    description: 'Tự động tổng hợp và gửi báo cáo mỗi tối qua Telegram.',
    icon: BarChart3,
    type: 'boolean',
    group: 'reporting',
  },
  {
    key: 'automation_daily_sales_report_time',
    label: 'Giờ gửi báo cáo',
    description: 'Thời gian cố định để gửi báo cáo tổng kết ngày.',
    icon: Clock,
    type: 'time',
    group: 'reporting',
  },
  {
    key: 'automation_abandoned_cart_enabled',
    label: 'Nhắc nhở giỏ hàng',
    description: 'Gửi email khuyến mãi cho khách hàng bỏ quên giỏ hàng sau 24h.',
    icon: ShoppingCart,
    type: 'boolean',
    group: 'marketing',
  },
  {
    key: 'automation_customer_birthday_voucher_enabled',
    label: 'Voucher mừng sinh nhật',
    description: 'Tự động gửi mã giảm giá cho khách hàng vào ngày sinh nhật.',
    icon: Mail,
    type: 'boolean',
    group: 'marketing',
  },
  {
    key: 'automation_wishlist_alerts_enabled',
    label: 'Nhắc nhở giảm giá Wishlist',
    description: 'Tự động gửi email thông báo khi sản phẩm trong Wishlist giảm giá.',
    icon: Heart,
    type: 'boolean',
    group: 'marketing',
  },
  {
    key: 'automation_monthly_digest_enabled',
    label: 'Bản tin thành viên VIP',
    description: 'Tự động gửi email tổng hợp điểm và quyền lợi VIP hàng tháng cho hội viên.',
    icon: Mail,
    type: 'boolean',
    group: 'marketing',
  },
  {
    key: 'automation_customer_survey_enabled',
    label: 'Khảo sát ý kiến khách hàng',
    description: 'Tự động gửi email khảo sát ý kiến sau khi đơn hàng giao thành công.',
    icon: Mail,
    type: 'boolean',
    group: 'marketing',
  },
  {
    key: 'automation_wishlist_restock_enabled',
    label: 'Thông báo hàng về Wishlist',
    description:
      'Tự động gửi email thông báo khi sản phẩm trong danh sách yêu thích có hàng trở lại.',
    icon: Heart,
    type: 'boolean',
    group: 'marketing',
  },
  {
    key: 'automation_cleanup_points_enabled',
    label: 'Dọn dẹp điểm thưởng',
    description: 'Tự động dọn dẹp và hủy các điểm thưởng đã hết hạn sử dụng.',
    icon: Coins,
    type: 'boolean',
    group: 'system',
  },
  {
    key: 'automation_sync_impressions_enabled',
    label: 'Đồng bộ lượt xem Banner',
    description: 'Tự động đồng bộ lượt hiển thị banner từ Redis về CSDL MySQL.',
    icon: Eye,
    type: 'boolean',
    group: 'system',
  },
  {
    key: 'automation_cleanup_logs_enabled',
    label: 'Dọn dẹp nhật ký hệ thống',
    description: 'Tự động xóa nhật ký hoạt động của admin đã quá hạn.',
    icon: History,
    type: 'boolean',
    group: 'system',
  },
  {
    key: 'automation_cleanup_logs_days',
    label: 'Hạn lưu nhật ký (ngày)',
    description: 'Số ngày lưu trữ tối đa trước khi tự động dọn dẹp.',
    icon: Clock,
    type: 'number',
    group: 'system',
  },
];

const GROUP_COLORS: Record<string, string> = {
  inventory: 'bg-amber-50 text-amber-600 border-amber-100/50',
  orders: 'bg-sky-50 text-sky-600 border-sky-100/50',
  reporting: 'bg-emerald-50 text-emerald-600 border-emerald-100/50',
  marketing: 'bg-indigo-50 text-indigo-600 border-indigo-100/50',
  system: 'bg-rose-50 text-rose-600 border-rose-100/50',
};

export default function AutomationPage() {
  const [settings, setSettings] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const response = await fetch('/api/admin/settings');
      const data = await response.json();
      if (data.success) {
        const settingsMap: Record<string, any> = {};
        data.data.forEach((s: any) => {
          settingsMap[s.key] = s.value;
        });

        // Fill defaults if missing
        const finalSettings = { ...settingsMap };
        if (finalSettings.automation_low_stock_threshold === undefined)
          finalSettings.automation_low_stock_threshold = 5;
        if (finalSettings.automation_low_stock_enabled === undefined)
          finalSettings.automation_low_stock_enabled = true;
        if (finalSettings.automation_cleanup_reservations_enabled === undefined)
          finalSettings.automation_cleanup_reservations_enabled = true;
        if (finalSettings.automation_auto_cancel_orders_hours === undefined)
          finalSettings.automation_auto_cancel_orders_hours = 24;
        if (finalSettings.automation_auto_cancel_orders_enabled === undefined)
          finalSettings.automation_auto_cancel_orders_enabled = true;
        if (finalSettings.automation_daily_sales_report_enabled === undefined)
          finalSettings.automation_daily_sales_report_enabled = true;
        if (finalSettings.automation_daily_sales_report_time === undefined)
          finalSettings.automation_daily_sales_report_time = '22:00';
        if (finalSettings.automation_abandoned_cart_enabled === undefined)
          finalSettings.automation_abandoned_cart_enabled = true;
        if (finalSettings.automation_customer_birthday_voucher_enabled === undefined)
          finalSettings.automation_customer_birthday_voucher_enabled = true;
        if (finalSettings.automation_wishlist_alerts_enabled === undefined)
          finalSettings.automation_wishlist_alerts_enabled = true;
        if (finalSettings.automation_monthly_digest_enabled === undefined)
          finalSettings.automation_monthly_digest_enabled = true;
        if (finalSettings.automation_customer_survey_enabled === undefined)
          finalSettings.automation_customer_survey_enabled = true;
        if (finalSettings.automation_wishlist_restock_enabled === undefined)
          finalSettings.automation_wishlist_restock_enabled = true;
        if (finalSettings.automation_cleanup_points_enabled === undefined)
          finalSettings.automation_cleanup_points_enabled = true;
        if (finalSettings.automation_sync_impressions_enabled === undefined)
          finalSettings.automation_sync_impressions_enabled = true;
        if (finalSettings.automation_cleanup_logs_enabled === undefined)
          finalSettings.automation_cleanup_logs_enabled = true;
        if (finalSettings.automation_cleanup_logs_days === undefined)
          finalSettings.automation_cleanup_logs_days = 90;

        setSettings(finalSettings);
      }
    } catch (error) {
      console.error('Error fetching settings:', error);
      toast.error('Không thể tải cấu hình');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const response = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      });

      const data = await response.json();
      if (data.success) {
        toast.success('Đã lưu cấu hình tự động hóa');
      } else {
        toast.error(data.message || 'Lỗi khi lưu');
      }
    } catch (error) {
      console.error('Error saving settings:', error);
      toast.error('Lỗi kết nối server');
    } finally {
      setSaving(false);
    }
  };

  const updateSetting = (key: string, value: any) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
  };

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center min-h-[400px]">
          <RefreshCw className="w-8 h-8 animate-spin text-zinc-400" />
        </div>
      </AdminLayout>
    );
  }

  const groups = ['inventory', 'orders', 'reporting', 'marketing', 'system'];
  const groupLabels: Record<string, string> = {
    inventory: 'Quản lý Kho hàng',
    orders: 'Xử lý Đơn hàng',
    reporting: 'Báo cáo & Phân tích',
    marketing: 'Tiếp thị tự động',
    system: 'Hệ thống',
  };

  return (
    <AdminLayout>
      <div className="max-w-5xl mx-auto">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold text-zinc-900 flex items-center gap-3">
              <div className="p-2 bg-zinc-900 text-white rounded-xl">
                <Cpu className="w-6 h-6" />
              </div>
              Trung tâm Tự động hóa
            </h1>
            <p className="text-zinc-500 mt-2">
              Quản lý và cấu hình các tác vụ định kỳ của toàn hệ thống tại một nơi duy nhất.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={async () => {
                const confirmed = confirm(
                  'Bạn có muốn kích hoạt tất cả tác vụ tự động ngay bây giờ?'
                );
                if (!confirmed) return;

                toast.promise(
                  fetch('/api/admin/automation/run-tasks').then((r) => r.json()),
                  {
                    loading: 'Đang thực thi các tác vụ...',
                    success: (data) => {
                      const res = data.data;
                      return `Hoàn tất: Hủy ${res.orders_cancelled} đơn, Gửi ${res.birthday_vouchers_sent} Voucher, Gửi ${res.wishlist_alerts_sent} mail Wishlist, Nhắc ${res.abandoned_carts_processed} giỏ hàng, Gửi ${res.monthly_digests_sent} Bản tin VIP, Gửi ${res.customer_surveys_sent} Khảo sát, Gửi ${res.wishlist_restocks_sent} Restock, Đồng bộ ${res.impressions_synced} banner, Dọn dẹp ${res.points_cleaned} user, Xóa ${res.logs_cleaned} logs.`;
                    },
                    error: 'Thực thi thất bại',
                  }
                );
              }}
              className="flex items-center justify-center gap-2 px-6 py-3 bg-white text-zinc-900 border border-zinc-200 rounded-xl hover:bg-zinc-50 transition-all font-bold shadow-sm"
            >
              <RefreshCw className="w-5 h-5" />
              Chạy tác vụ ngay
            </button>

            <button
              onClick={handleSave}
              disabled={saving}
              className="flex items-center justify-center gap-2 px-6 py-3 bg-zinc-900 text-white rounded-xl hover:bg-zinc-800 transition-all font-bold shadow-lg shadow-zinc-200 disabled:opacity-50"
            >
              {saving ? (
                <RefreshCw className="w-5 h-5 animate-spin" />
              ) : (
                <Save className="w-5 h-5" />
              )}
              Lưu cấu hình
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-8">
          {groups.map((group) => (
            <section key={group} className="space-y-4">
              <h2 className="text-lg font-bold text-zinc-800 flex items-center gap-2 px-2">
                <div className="w-1.5 h-6 bg-zinc-900 rounded-full" />
                {groupLabels[group]}
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {AUTOMATION_KEYS.filter((k) => k.group === group).map((item) => (
                  <motion.div
                    key={item.key}
                    whileHover={{ y: -2 }}
                    className="bg-white p-5 rounded-2xl border border-zinc-100 shadow-sm hover:shadow-md transition-all"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex gap-4">
                        <div
                          className={`p-3 rounded-xl border ${GROUP_COLORS[item.group] || 'bg-zinc-50 text-zinc-900 border-zinc-150'}`}
                        >
                          <item.icon className="w-6 h-6" />
                        </div>
                        <div>
                          <h3 className="font-bold text-zinc-900">{item.label}</h3>
                          <p className="text-xs text-zinc-500 mt-1 leading-relaxed">
                            {item.description}
                          </p>
                        </div>
                      </div>

                      {item.type === 'boolean' ? (
                        <button
                          onClick={() => updateSetting(item.key, !settings[item.key])}
                          className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${
                            settings[item.key] ? 'bg-zinc-900' : 'bg-zinc-200'
                          }`}
                        >
                          <span
                            className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                              settings[item.key] ? 'translate-x-6' : 'translate-x-1'
                            }`}
                          />
                        </button>
                      ) : (
                        <div className="w-24">
                          <input
                            type={item.type}
                            value={settings[item.key] || ''}
                            onChange={(e) =>
                              updateSetting(
                                item.key,
                                item.type === 'number' ? Number(e.target.value) : e.target.value
                              )
                            }
                            className="w-full px-3 py-2 bg-zinc-50 border border-zinc-100 rounded-lg text-sm font-bold focus:outline-none focus:ring-2 focus:ring-zinc-900 transition-all text-center"
                          />
                        </div>
                      )}
                    </div>
                  </motion.div>
                ))}
              </div>
            </section>
          ))}
        </div>

        <div className="mt-12 p-6 bg-zinc-900 rounded-3xl text-white flex flex-col md:flex-row items-center gap-6 overflow-hidden relative">
          <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/2 blur-3xl" />
          <div className="p-4 bg-white/10 rounded-2xl backdrop-blur-md">
            <ShieldCheck className="w-10 h-10" />
          </div>
          <div className="flex-1 text-center md:text-left">
            <h3 className="text-xl font-bold">Hệ thống Tự động hóa tập trung</h3>
            <p className="text-zinc-400 mt-1 text-sm">
              Tất cả các tác vụ nền được đồng bộ hóa và quản trị thông qua endpoint
              <code className="mx-1 px-1.5 py-0.5 bg-white/10 rounded text-xs">
                /api/admin/automation/run-tasks
              </code>
              . Dữ liệu cấu hình được lưu trữ an toàn trong bảng{' '}
              <span className="text-white font-medium">site_settings</span>.
            </p>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
