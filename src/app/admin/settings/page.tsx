'use client';

import { useState, useEffect } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import { HasPermission } from '@/contexts/AdminAuthContext';
import AuditLogModal from '@/components/admin/AuditLogModal';
import { History } from 'lucide-react';

interface Settings {
  store_name: string;
  store_email: string;
  store_phone: string;
  store_address: string;
  store_city: string;
  store_country: string;
  store_currency: string;
  tax_rate: number;
  shipping_cost_domestic: number;
  shipping_cost_international: number;
  gift_wrap_fee: number;
  maintenance_mode: boolean;
  admin_ip_whitelist: string;
  // Dynamic fields
  facebook?: string;
  instagram?: string;
  youtube?: string;
  twitter?: string;
  copyright_text?: string;
  copyright_text_en?: string;
  shipping_fee: number;
  free_shipping_threshold: number;
  order_prefix: string;
  products_per_page: number;
  facebook_pixel_id: string;
  google_analytics_id: string;
  store_working_hours?: string;
  logo_url?: string;
}

export default function SettingsPage() {
  const [settings, setSettings] = useState<Settings>({
    store_name: 'TOAN Store',
    store_email: 'admin@toanstore.com',
    store_phone: '0123456789',
    store_address: '123 Main Street',
    store_city: 'Hanoi',
    store_country: 'Vietnam',
    store_currency: 'VND',
    tax_rate: 0.1,
    shipping_cost_domestic: 30000,
    shipping_cost_international: 100000,
    gift_wrap_fee: 25000,
    maintenance_mode: false,
    admin_ip_whitelist: '',
    facebook: '',
    instagram: '',
    youtube: '',
    twitter: '',
    copyright_text: '',
    copyright_text_en: '',
    shipping_fee: 30000,
    free_shipping_threshold: 500000,
    order_prefix: 'TS',
    products_per_page: 12,
    facebook_pixel_id: '',
    google_analytics_id: '',
    store_working_hours: 'Thứ 2 - Chủ Nhật: 8:00 - 22:00',
    logo_url: '',
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  // Audit Log State
  const [logModal, setLogModal] = useState({ isOpen: false });

  const openLogs = () => {
    setLogModal({ isOpen: true });
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const response = await fetch('/api/admin/settings');
      const data = await response.json();

      if (data.success && Array.isArray(data.data)) {
        // Convert array [{key, value}, ...] to object {key: value, ...}
        const settingsObj: any = {};
        let dbSocialLinks: any = {};
        data.data.forEach((item: any) => {
          if (item.key === 'social_links') {
            try {
              dbSocialLinks = typeof item.value === 'string' ? JSON.parse(item.value) : item.value;
            } catch (e) {
              console.error('Error parsing social_links:', e);
            }
          }
          settingsObj[item.key] = item.value;
        });

        // Map database values into the state format
        const formattedSettings: Partial<Settings> = {
          ...settingsObj,
          facebook: settingsObj.facebook || dbSocialLinks.facebook || '',
          instagram: settingsObj.instagram || dbSocialLinks.instagram || '',
          youtube: settingsObj.youtube || dbSocialLinks.youtube || '',
          twitter: settingsObj.twitter || dbSocialLinks.twitter || '',
          maintenance_mode:
            settingsObj.maintenance_mode === 'true' ||
            settingsObj.maintenance_mode === '1' ||
            settingsObj.maintenance_mode === true,
          // Numeric conversions
          tax_rate:
            settingsObj.tax_rate !== undefined
              ? parseFloat(settingsObj.tax_rate)
              : settings.tax_rate,
          shipping_cost_domestic:
            settingsObj.shipping_cost_domestic !== undefined
              ? parseFloat(settingsObj.shipping_cost_domestic)
              : settings.shipping_cost_domestic,
          shipping_cost_international:
            settingsObj.shipping_cost_international !== undefined
              ? parseFloat(settingsObj.shipping_cost_international)
              : settings.shipping_cost_international,
          gift_wrap_fee:
            settingsObj.gift_wrap_fee !== undefined
              ? parseFloat(settingsObj.gift_wrap_fee)
              : settings.gift_wrap_fee,
          shipping_fee:
            settingsObj.shipping_fee !== undefined
              ? parseFloat(settingsObj.shipping_fee)
              : settings.shipping_fee,
          free_shipping_threshold:
            settingsObj.free_shipping_threshold !== undefined
              ? parseFloat(settingsObj.free_shipping_threshold)
              : settings.free_shipping_threshold,
          products_per_page:
            settingsObj.products_per_page !== undefined
              ? parseInt(settingsObj.products_per_page, 10)
              : settings.products_per_page,
        };

        setSettings((prev) => ({ ...prev, ...formattedSettings }));
      }
    } catch (error) {
      console.error('Error fetching settings:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value, type } = e.target;

    if (type === 'checkbox') {
      setSettings((prev) => ({
        ...prev,
        [name]: (e.target as HTMLInputElement).checked,
      }));
    } else if (type === 'number') {
      setSettings((prev) => ({
        ...prev,
        [name]: parseFloat(value),
      }));
    } else {
      setSettings((prev) => ({
        ...prev,
        [name]: value,
      }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');

    try {
      const payload = {
        ...settings,
        social_links: JSON.stringify({
          facebook: settings.facebook || '',
          instagram: settings.instagram || '',
          youtube: settings.youtube || '',
          twitter: settings.twitter || '',
        }),
      };

      const response = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (response.ok || data.success) {
        setMessage('Cài đặt đã được lưu thành công!');
      } else {
        setMessage('Lỗi khi lưu cài đặt');
      }
    } catch (error) {
      setMessage('Có lỗi xảy ra');
      console.error(error);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex justify-center items-center h-64">
          <div className="text-center">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
            <p className="mt-2 text-gray-600">Đang tải...</p>
          </div>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex justify-between items-end">
          <div>
            <h1 className="text-3xl font-bold text-zinc-900">Cài đặt chung</h1>
            <p className="mt-1 text-sm text-zinc-500">
              Quản lý thông tin cửa hàng và cài đặt hệ thống
            </p>
          </div>
          <HasPermission do="view:audit_logs">
            <button
              onClick={openLogs}
              className="flex items-center gap-2 px-4 py-2 bg-white border border-zinc-200 text-zinc-700 rounded-lg hover:bg-gray-50 transition-colors text-sm font-medium shadow-sm"
            >
              <History size={18} />
              <span>Xem lịch sử thay đổi</span>
            </button>
          </HasPermission>
        </div>

        {/* Form */}
        <div className="bg-white rounded-lg shadow p-6">
          {message && (
            <div className="mb-4 p-4 bg-emerald-50 border border-emerald-100 text-emerald-700 rounded-lg font-medium text-sm">
              {message}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-8">
            {/* Thông tin cửa hàng */}
            <section>
              <h2 className="text-xl font-semibold mb-4">Thông tin cửa hàng</h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-zinc-700 mb-1">
                    Tên cửa hàng
                  </label>
                  <input
                    type="text"
                    name="store_name"
                    value={settings.store_name}
                    onChange={handleChange}
                    className="w-full px-4 py-2 border border-zinc-200 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">Email</label>
                    <input
                      type="email"
                      name="store_email"
                      value={settings.store_email}
                      onChange={handleChange}
                      className="w-full px-4 py-2 border border-zinc-200 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">
                      Điện thoại
                    </label>
                    <input
                      type="tel"
                      name="store_phone"
                      value={settings.store_phone}
                      onChange={handleChange}
                      className="w-full px-4 py-2 border border-zinc-200 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-zinc-700 mb-1">Địa chỉ</label>
                  <input
                    type="text"
                    name="store_address"
                    value={settings.store_address}
                    onChange={handleChange}
                    className="w-full px-4 py-2 border border-zinc-200 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">
                      Thành phố
                    </label>
                    <input
                      type="text"
                      name="store_city"
                      value={settings.store_city}
                      onChange={handleChange}
                      className="w-full px-4 py-2 border border-zinc-200 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">Quốc gia</label>
                    <input
                      type="text"
                      name="store_country"
                      value={settings.store_country}
                      onChange={handleChange}
                      className="w-full px-4 py-2 border border-zinc-200 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">
                      Giờ làm việc cửa hàng
                    </label>
                    <input
                      type="text"
                      name="store_working_hours"
                      value={settings.store_working_hours || ''}
                      onChange={handleChange}
                      placeholder="Thứ 2 - Chủ Nhật: 8:00 - 22:00"
                      className="w-full px-4 py-2 border border-zinc-200 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">
                      Đường dẫn Logo (Logo URL)
                    </label>
                    <input
                      type="text"
                      name="logo_url"
                      value={settings.logo_url || ''}
                      onChange={handleChange}
                      placeholder="/icons/icon-512x512.png hoặc https://..."
                      className="w-full px-4 py-2 border border-zinc-200 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-zinc-700 mb-1">
                    Nội dung bản quyền (Copyright)
                  </label>
                  <input
                    type="text"
                    name="copyright_text"
                    value={settings.copyright_text || ''}
                    onChange={handleChange}
                    placeholder="© 2026 TOAN Store, Inc. Bảo lưu mọi quyền."
                    className="w-full px-4 py-2 border border-zinc-200 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent"
                  />
                  <p className="mt-1 text-xs text-zinc-500 italic">
                    * Dòng chữ hiển thị ở cuối trang web (Footer).
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-zinc-700 mb-1">
                    Nội dung bản quyền - Tiếng Anh (English Copyright)
                  </label>
                  <input
                    type="text"
                    name="copyright_text_en"
                    value={settings.copyright_text_en || ''}
                    onChange={handleChange}
                    placeholder="© 2026 TOAN Store, Inc. All Rights Reserved."
                    className="w-full px-4 py-2 border border-zinc-200 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent"
                  />
                  <p className="mt-1 text-xs text-zinc-500 italic">
                    * Hiển thị khi khách hàng chuyển sang ngôn ngữ Tiếng Anh.
                  </p>
                </div>
              </div>
            </section>

            {/* Mạng xã hội */}
            <section className="border-t pt-6">
              <h2 className="text-xl font-semibold mb-4">Mạng xã hội & Liên kết</h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-zinc-700 mb-1">Facebook</label>
                  <input
                    type="text"
                    name="facebook"
                    value={(settings as any).facebook || ''}
                    onChange={handleChange}
                    placeholder="https://facebook.com/your-store"
                    className="w-full px-4 py-2 border border-zinc-200 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-700 mb-1">Instagram</label>
                  <input
                    type="text"
                    name="instagram"
                    value={(settings as any).instagram || ''}
                    onChange={handleChange}
                    placeholder="https://instagram.com/your-store"
                    className="w-full px-4 py-2 border border-zinc-200 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-700 mb-1">YouTube</label>
                  <input
                    type="text"
                    name="youtube"
                    value={(settings as any).youtube || ''}
                    onChange={handleChange}
                    placeholder="https://youtube.com/your-store"
                    className="w-full px-4 py-2 border border-zinc-200 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-700 mb-1">
                    Twitter (X)
                  </label>
                  <input
                    type="text"
                    name="twitter"
                    value={(settings as any).twitter || ''}
                    onChange={handleChange}
                    placeholder="https://twitter.com/your-store"
                    className="w-full px-4 py-2 border border-zinc-200 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent"
                  />
                </div>
              </div>
            </section>

            {/* Cấu hình Đơn hàng & Hiển thị */}
            <section className="border-t pt-6">
              <h2 className="text-xl font-semibold mb-4">Cấu hình Đơn hàng & Hiển thị</h2>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">
                      Tiền tố mã đơn hàng (order_prefix)
                    </label>
                    <input
                      type="text"
                      name="order_prefix"
                      value={settings.order_prefix}
                      onChange={handleChange}
                      placeholder="TS"
                      className="w-full px-4 py-2 border border-zinc-200 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">
                      Số sản phẩm mỗi trang (products_per_page)
                    </label>
                    <input
                      type="number"
                      name="products_per_page"
                      value={settings.products_per_page}
                      onChange={handleChange}
                      min="1"
                      className="w-full px-4 py-2 border border-zinc-200 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent"
                    />
                  </div>
                </div>
              </div>
            </section>

            {/* Cài đặt Tiếp thị & Phân tích */}
            <section className="border-t pt-6">
              <h2 className="text-xl font-semibold mb-4">Tiếp thị & Phân tích</h2>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">
                      Facebook Pixel ID
                    </label>
                    <input
                      type="text"
                      name="facebook_pixel_id"
                      value={settings.facebook_pixel_id || ''}
                      onChange={handleChange}
                      placeholder="Ví dụ: 123456789012345"
                      className="w-full px-4 py-2 border border-zinc-200 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">
                      Google Analytics ID
                    </label>
                    <input
                      type="text"
                      name="google_analytics_id"
                      value={settings.google_analytics_id || ''}
                      onChange={handleChange}
                      placeholder="Ví dụ: G-XXXXXXXXXX"
                      className="w-full px-4 py-2 border border-zinc-200 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent"
                    />
                  </div>
                </div>
              </div>
            </section>

            {/* Cài đặt tài chính */}
            <section className="border-t pt-6">
              <h2 className="text-xl font-semibold mb-4">Cài đặt tài chính</h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-zinc-700 mb-1">
                    Loại tiền tệ
                  </label>
                  <select
                    name="store_currency"
                    value={settings.store_currency}
                    onChange={handleChange}
                    className="w-full px-4 py-2 border border-zinc-200 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent"
                  >
                    <option value="VND">VND (Đồng Việt Nam)</option>
                    <option value="USD">USD (Đô la Mỹ)</option>
                    <option value="EUR">EUR (Euro)</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">
                      Thuế suất (%)
                    </label>
                    <input
                      type="number"
                      name="tax_rate"
                      value={settings.tax_rate}
                      onChange={handleChange}
                      step="0.01"
                      min="0"
                      max="100"
                      className="w-full px-4 py-2 border border-zinc-200 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">
                      Chi phí vận chuyển trong nước
                    </label>
                    <input
                      type="number"
                      name="shipping_cost_domestic"
                      value={settings.shipping_cost_domestic}
                      onChange={handleChange}
                      step="0.01"
                      min="0"
                      className="w-full px-4 py-2 border border-zinc-200 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">
                      Chi phí vận chuyển quốc tế
                    </label>
                    <input
                      type="number"
                      name="shipping_cost_international"
                      value={settings.shipping_cost_international}
                      onChange={handleChange}
                      step="0.01"
                      min="0"
                      className="w-full px-4 py-2 border border-zinc-200 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">
                      Phí vận chuyển mặc định (shipping_fee)
                    </label>
                    <input
                      type="number"
                      name="shipping_fee"
                      value={settings.shipping_fee}
                      onChange={handleChange}
                      step="1000"
                      min="0"
                      className="w-full px-4 py-2 border border-zinc-200 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">
                      Ngưỡng miễn phí vận chuyển (free_shipping_threshold)
                    </label>
                    <input
                      type="number"
                      name="free_shipping_threshold"
                      value={settings.free_shipping_threshold}
                      onChange={handleChange}
                      step="1000"
                      min="0"
                      className="w-full px-4 py-2 border border-zinc-200 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">
                      Phí gói quà
                    </label>
                    <input
                      type="number"
                      name="gift_wrap_fee"
                      value={settings.gift_wrap_fee}
                      onChange={handleChange}
                      step="1000"
                      min="0"
                      className="w-full px-4 py-2 border border-zinc-200 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent"
                    />
                  </div>
                </div>
              </div>
            </section>

            {/* Cài đặt hệ thống */}
            <section className="border-t pt-6">
              <h2 className="text-xl font-semibold mb-4">Cài đặt hệ thống</h2>
              <div className="flex items-center">
                <input
                  type="checkbox"
                  name="maintenance_mode"
                  checked={settings.maintenance_mode}
                  onChange={handleChange}
                  className="w-4 h-4 border-zinc-200 rounded focus:ring-black"
                />
                <label className="ml-2 text-sm font-medium text-zinc-700">
                  Bật chế độ bảo trì (khách hàng sẽ không thể truy cập)
                </label>
              </div>
            </section>

            {/* Cài đặt bảo mật */}
            <section className="border-t pt-6">
              <h2 className="text-xl font-semibold mb-4 text-zinc-600">Bảo mật & Quản trị</h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-zinc-700 mb-1">
                    IP Whitelist (Admin Panel)
                  </label>
                  <input
                    type="text"
                    name="admin_ip_whitelist"
                    placeholder="Ví dụ: 1.1.1.1, 8.8.8.8 (Để trống để bỏ qua check IP)"
                    value={settings.admin_ip_whitelist}
                    onChange={handleChange}
                    className="w-full px-4 py-2 border border-zinc-200 rounded-lg focus:ring-2 focus:ring-zinc-500 focus:border-transparent"
                  />
                  <p className="mt-1 text-xs text-zinc-500 italic">
                    * Các IP được phép truy cập vào trang Admin, cách nhau bởi dấu phẩy. Dùng * để
                    cho phép tất cả.
                  </p>
                </div>

                <div className="bg-gray-50 p-4 rounded-lg flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-semibold">Nhật ký hoạt động (Audit Logs)</h3>
                    <p className="text-xs text-zinc-500">
                      Xem lịch sử các thay đổi và đăng nhập của Admin.
                    </p>
                  </div>
                  <a
                    href="/admin/audit-logs"
                    className="text-xs font-bold text-black border border-black px-3 py-1 rounded hover:bg-black hover:text-white transition-colors"
                  >
                    Xem log →
                  </a>
                </div>
              </div>
            </section>

            {/* Buttons */}
            <div className="flex gap-4 pt-6 border-t">
              <HasPermission do="write:settings">
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2 bg-black text-white rounded-lg hover:bg-gray-800 disabled:opacity-50"
                >
                  {saving ? 'Đang lưu...' : 'Lưu cài đặt'}
                </button>
              </HasPermission>
            </div>
          </form>
        </div>
      </div>

      <AuditLogModal
        isOpen={logModal.isOpen}
        onClose={() => setLogModal({ isOpen: false })}
        entityType="settings"
        entityId="global"
        title="Lịch sử Cài đặt hệ thống"
      />
    </AdminLayout>
  );
}
