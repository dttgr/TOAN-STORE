'use client';

import { useState, useEffect } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import { HasPermission } from '@/contexts/AdminAuthContext';
import AuditLogModal from '@/components/admin/AuditLogModal';
import {
  History,
  RefreshCw,
  Store,
  DollarSign,
  Share2,
  Shield,
  Wrench,
  BarChart2,
  Cloud,
} from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { toast, Toaster } from 'react-hot-toast';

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
  media_provider?: string;
  r2_bucket_name?: string;
  r2_public_domain?: string;
  r2_account_id?: string;
}

export default function SettingsPage() {
  const { t: globalT } = useLanguage();
  const t = globalT.admin.settings;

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
    media_provider: 'r2',
    r2_bucket_name: 'toan-store',
    r2_public_domain: '',
    r2_account_id: '7364b96c03f7b65334b5939e3e3b96f1',
  });

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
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
      setRefreshing(true);
      const response = await fetch('/api/admin/settings', { cache: 'no-store' });
      const data = await response.json();

      if (data.success && Array.isArray(data.data)) {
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
      setRefreshing(false);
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
        setMessage(t.saveSuccess);
        toast.success(t.saveSuccess || 'Đã lưu cấu hình thành công!');
      } else {
        setMessage(t.saveFail);
        toast.error(t.saveFail || 'Lưu cấu hình thất bại!');
      }
    } catch (error) {
      setMessage(t.saveErr);
      toast.error(t.saveErr || 'Đã có lỗi xảy ra khi lưu cấu hình!');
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
            <p className="mt-2 text-gray-600">{t.loading}</p>
          </div>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <Toaster position="top-right" />
      <div className="space-y-6">
        {/* Header */}
        <div className="flex justify-between items-end">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-3xl font-bold text-zinc-900">{t.title}</h1>
              <button
                onClick={() => fetchSettings()}
                disabled={refreshing}
                className="flex items-center gap-2 px-4 py-2 bg-zinc-900 hover:bg-zinc-700 text-white rounded-xl transition-all font-semibold text-sm disabled:opacity-50"
              >
                <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
                Làm mới
              </button>
            </div>
            <p className="mt-1 text-sm text-zinc-500">{t.subtitle}</p>
          </div>
          <HasPermission do="view:audit_logs">
            <button
              onClick={openLogs}
              className="flex items-center gap-2 px-4 py-2 bg-white border border-zinc-200 text-zinc-700 rounded-lg hover:bg-gray-50 transition-colors text-sm font-medium shadow-sm"
            >
              <History size={18} />
              <span>{t.historyBtn}</span>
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
              <h2 className="text-xl font-semibold mb-4">{t.sectionStore}</h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-zinc-700 mb-1">
                    {t.storeName}
                  </label>
                  <input
                    type="text"
                    name="store_name"
                    value={settings.store_name}
                    onChange={handleChange}
                    className="w-full px-4 py-2 border border-zinc-200 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">
                      {t.email}
                    </label>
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
                      {t.phone}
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
                  <label className="block text-sm font-medium text-zinc-700 mb-1">
                    {t.address}
                  </label>
                  <input
                    type="text"
                    name="store_address"
                    value={settings.store_address}
                    onChange={handleChange}
                    className="w-full px-4 py-2 border border-zinc-200 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">{t.city}</label>
                    <input
                      type="text"
                      name="store_city"
                      value={settings.store_city}
                      onChange={handleChange}
                      className="w-full px-4 py-2 border border-zinc-200 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">
                      {t.country}
                    </label>
                    <input
                      type="text"
                      name="store_country"
                      value={settings.store_country}
                      onChange={handleChange}
                      className="w-full px-4 py-2 border border-zinc-200 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">
                      {t.workingHours}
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
                      {t.logoUrl}
                    </label>
                    <input
                      type="text"
                      name="logo_url"
                      value={settings.logo_url || ''}
                      onChange={handleChange}
                      placeholder={t.logoPlaceholder}
                      className="w-full px-4 py-2 border border-zinc-200 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-zinc-700 mb-1">
                    {t.copyright}
                  </label>
                  <input
                    type="text"
                    name="copyright_text"
                    value={settings.copyright_text || ''}
                    onChange={handleChange}
                    placeholder={t.copyrightPlaceholder}
                    className="w-full px-4 py-2 border border-zinc-200 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent"
                  />
                  <p className="mt-1 text-xs text-zinc-500 italic">{t.copyrightNote}</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-zinc-700 mb-1">
                    {t.copyrightEn}
                  </label>
                  <input
                    type="text"
                    name="copyright_text_en"
                    value={settings.copyright_text_en || ''}
                    onChange={handleChange}
                    placeholder={t.copyrightEnPlaceholder}
                    className="w-full px-4 py-2 border border-zinc-200 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent"
                  />
                  <p className="mt-1 text-xs text-zinc-500 italic">{t.copyrightEnNote}</p>
                </div>
              </div>
            </section>

            {/* Mạng xã hội */}
            <section className="border-t pt-6">
              <h2 className="text-xl font-semibold mb-4">{t.sectionSocial}</h2>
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
              <h2 className="text-xl font-semibold mb-4">{t.sectionOrder}</h2>
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">
                      {t.orderPrefix}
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
                      {t.productsPerPage}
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
              <h2 className="text-xl font-semibold mb-4">{t.sectionMarketing}</h2>
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">
                      {t.pixelId}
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
                      {t.analyticsId}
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

            {/* Cấu hình Lưu trữ & Cloudflare R2 Storage */}
            <section className="border-t pt-6">
              <h2 className="text-xl font-semibold mb-4">
                Cấu hình Lưu trữ tệp tin (Media & Storage)
              </h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-zinc-700 mb-1">
                    Nhà cung cấp lưu trữ ảnh (Storage Provider)
                  </label>
                  <select
                    name="media_provider"
                    value={settings.media_provider || 'r2'}
                    onChange={handleChange}
                    className="w-full px-4 py-2 border border-zinc-200 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent font-medium"
                  >
                    <option value="r2">Cloudflare R2 Storage (S3 API - Khuyên dùng)</option>
                    <option value="cloudinary">Cloudinary CDN (Cloudinary Free / Paid)</option>
                    <option value="local">Lưu trên Server nội bộ (Local Storage)</option>
                  </select>
                  <p className="text-xs text-zinc-500 mt-1">
                    Hệ thống đã cấu hình Cloudflare R2 Storage với kho lưu trữ tốc độ cao và chi phí
                    tối ưu.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-zinc-50 p-4 rounded-xl border border-zinc-200">
                  <div>
                    <label className="block text-xs font-bold text-zinc-600 mb-1 uppercase">
                      Cloudflare Account ID
                    </label>
                    <input
                      type="text"
                      name="r2_account_id"
                      value={settings.r2_account_id || ''}
                      onChange={handleChange}
                      placeholder="Nhập Cloudflare Account ID"
                      className="w-full px-3 py-2 border border-zinc-200 rounded-lg text-xs font-medium focus:ring-2 focus:ring-black outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-zinc-600 mb-1 uppercase">
                      Tên R2 Bucket
                    </label>
                    <input
                      type="text"
                      name="r2_bucket_name"
                      value={settings.r2_bucket_name || 'toan-store'}
                      onChange={handleChange}
                      placeholder="toan-store"
                      className="w-full px-3 py-2 border border-zinc-200 rounded-lg text-xs font-medium focus:ring-2 focus:ring-black outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-zinc-600 mb-1 uppercase">
                      Tên miền Public CDN (Domain)
                    </label>
                    <input
                      type="text"
                      name="r2_public_domain"
                      value={settings.r2_public_domain || ''}
                      onChange={handleChange}
                      placeholder="vd: https://media.toanstore.com"
                      className="w-full px-3 py-2 border border-zinc-200 rounded-lg text-xs font-medium focus:ring-2 focus:ring-black outline-none"
                    />
                  </div>
                </div>
              </div>
            </section>

            {/* Cài đặt tài chính */}
            <section className="border-t pt-6">
              <h2 className="text-xl font-semibold mb-4">{t.sectionFinance}</h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-zinc-700 mb-1">
                    {t.currency}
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

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">
                      {t.taxRate}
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

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">
                      {t.shippingCostDomestic}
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
                      {t.shippingCostInternational}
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

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">
                      {t.shippingFee}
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
                      {t.freeShippingThreshold}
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

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">
                      {t.giftWrapFee}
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
              <h2 className="text-xl font-semibold mb-4">{t.sectionSystem}</h2>
              <div className="flex items-center">
                <input
                  type="checkbox"
                  name="maintenance_mode"
                  checked={settings.maintenance_mode}
                  onChange={handleChange}
                  className="w-4 h-4 border-zinc-200 rounded focus:ring-black"
                />
                <label className="ml-2 text-sm font-medium text-zinc-700">
                  {t.maintenanceMode}
                </label>
              </div>
            </section>

            {/* Cài đặt bảo mật */}
            <section className="border-t pt-6">
              <h2 className="text-xl font-semibold mb-4 text-zinc-600">{t.sectionSecurity}</h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-zinc-700 mb-1">
                    {t.ipWhitelist}
                  </label>
                  <input
                    type="text"
                    name="admin_ip_whitelist"
                    placeholder={t.ipWhitelistPlaceholder}
                    value={settings.admin_ip_whitelist}
                    onChange={handleChange}
                    className="w-full px-4 py-2 border border-zinc-200 rounded-lg focus:ring-2 focus:ring-zinc-500 focus:border-transparent"
                  />
                  <p className="mt-1 text-xs text-zinc-500 italic">{t.ipWhitelistNote}</p>
                </div>

                <div className="bg-gray-50 p-4 rounded-lg flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-semibold">{t.auditLogsTitle}</h3>
                    <p className="text-xs text-zinc-500">{t.auditLogsDesc}</p>
                  </div>
                  <a
                    href="/admin/audit-logs"
                    className="text-xs font-bold text-black border border-black px-3 py-1 rounded hover:bg-black hover:text-white transition-colors"
                  >
                    {t.viewLogsBtn}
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
                  className="px-6 py-2 bg-black text-white rounded-lg hover:bg-gray-800 disabled:opacity-50 font-bold"
                >
                  {saving ? t.savingBtn : t.saveBtn}
                </button>
              </HasPermission>
            </div>
          </form>
        </div>
      </div>

      <AuditLogModal
        isOpen={logModal.isOpen}
        onClose={() => setLogModal({ isOpen: false })}
        entityType="site_settings"
        entityId="global"
        title={t.modalHistoryTitle}
      />
    </AdminLayout>
  );
}
