'use client';

import { useEffect, useState } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import { HasPermission } from '@/contexts/AdminAuthContext';
import AuditLogModal from '@/components/admin/AuditLogModal';
import {
  History,
  Edit,
  Trash2,
  ToggleLeft,
  ToggleRight,
  Eye,
  Plus,
  RefreshCw,
  MapPin,
  BarChart3,
} from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { toast } from 'react-hot-toast';

interface Banner {
  id: number;
  title: string;
  description: string;
  image_url: string;
  mobile_image_url?: string;
  link_url: string;
  link_text?: string;
  position: string;
  display_order: number;
  start_date?: string;
  end_date?: string;
  is_active: number;
  click_count: number;
  impression_count: number;
  created_at: string;
  updated_at: string;
}

export default function AdminBannersPage() {
  const { language, t: globalT } = useLanguage();
  const t = globalT.admin.banners;

  const [banners, setBanners] = useState<Banner[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingBanner, setEditingBanner] = useState<Banner | null>(null);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    image_url: '',
    mobile_image_url: '',
    link_url: '',
    link_text: '',
    position: 'homepage',
    display_order: '1',
    start_date: '',
    end_date: '',
    is_active: 1,
  });

  // Audit Log State
  const [logModal, setLogModal] = useState<{
    isOpen: boolean;
    bannerId: number | null;
    bannerTitle: string;
  }>({
    isOpen: false,
    bannerId: null,
    bannerTitle: '',
  });

  const openLogs = (id: number, title: string) => {
    setLogModal({ isOpen: true, bannerId: id, bannerTitle: title });
  };

  useEffect(() => {
    fetchBanners();
  }, []);

  const fetchBanners = async () => {
    try {
      setRefreshing(true);
      const response = await fetch('/api/admin/banners', { cache: 'no-store' });
      const data = await response.json();

      if (data.success) {
        setBanners(data.data || []);
      }
    } catch (error) {
      console.error('Error fetching banners:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const method = editingBanner ? 'PUT' : 'POST';
      const body = editingBanner ? { id: editingBanner.id, ...formData } : formData;

      const response = await fetch('/api/admin/banners', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      if (response.ok) {
        fetchBanners();
        resetForm();
      }
    } catch (error) {
      console.error('Error saving banner:', error);
    }
  };

  const deleteBanner = async (bannerId: number) => {
    if (!confirm(t.toastDeleteConfirm || 'Bạn có chắc muốn xóa banner này?')) return;

    try {
      const response = await fetch(`/api/admin/banners?id=${bannerId}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        toast.success(
          language === 'en'
            ? 'Banner deleted and moved to Trash'
            : 'Đã xóa banner và chuyển vào Thùng rác'
        );
        fetchBanners();
      } else {
        toast.error(language === 'en' ? 'Failed to delete banner' : 'Lỗi khi xóa banner');
      }
    } catch (error) {
      console.error('Error deleting banner:', error);
      toast.error(language === 'en' ? 'Server error' : 'Lỗi kết nối máy chủ');
    }
  };

  const toggleBannerStatus = async (bannerId: number, currentStatus: number) => {
    try {
      const nextStatus = currentStatus === 1 ? 0 : 1;
      const response = await fetch('/api/admin/banners', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: bannerId,
          is_active: nextStatus,
        }),
      });

      if (response.ok) {
        toast.success(
          nextStatus === 1
            ? language === 'en'
              ? 'Banner activated'
              : 'Đã kích hoạt banner'
            : language === 'en'
              ? 'Banner deactivated'
              : 'Đã ẩn banner'
        );
        fetchBanners();
      } else {
        toast.error(language === 'en' ? 'Failed to update status' : 'Lỗi cập nhật trạng thái');
      }
    } catch (error) {
      console.error('Error updating banner:', error);
      toast.error(language === 'en' ? 'Server error' : 'Lỗi kết nối máy chủ');
    }
  };

  const editBanner = (banner: Banner) => {
    setEditingBanner(banner);
    setFormData({
      title: banner.title,
      description: banner.description || '',
      image_url: banner.image_url,
      mobile_image_url: banner.mobile_image_url || '',
      link_url: banner.link_url || '',
      link_text: banner.link_text || '',
      position: banner.position || 'homepage',
      display_order: banner.display_order.toString(),
      start_date: banner.start_date || '',
      end_date: banner.end_date || '',
      is_active: banner.is_active,
    });
    setShowForm(true);
  };

  const resetForm = () => {
    setShowForm(false);
    setEditingBanner(null);
    setFormData({
      title: '',
      description: '',
      image_url: '',
      mobile_image_url: '',
      link_url: '',
      link_text: '',
      position: 'homepage',
      display_order: '1',
      start_date: '',
      end_date: '',
      is_active: 1,
    });
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-zinc-900">{t.title}</h1>
            <p className="mt-1 text-sm text-zinc-500">{t.subtitle}</p>
          </div>
          <HasPermission do="write:banners">
            <button
              onClick={() => setShowForm(!showForm)}
              className="flex items-center gap-2 px-6 py-3 bg-black text-white rounded-xl hover:bg-zinc-800 transition-all font-bold shadow-lg shadow-zinc-200"
            >
              {showForm ? t.btnCancel : t.btnAddNew}
            </button>
          </HasPermission>
        </div>

        {/* Banner Form */}
        {showForm && (
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-semibold mb-4">
              {editingBanner ? t.modalEditTitle : t.modalAddTitle}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-zinc-700 mb-2">
                  {t.labelTitle}
                </label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full px-4 py-2 border border-zinc-200 rounded-md focus:ring-2 focus:ring-black focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-zinc-700 mb-2">
                  {t.labelDesc}
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={3}
                  className="w-full px-4 py-2 border border-zinc-200 rounded-md focus:ring-2 focus:ring-black focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-zinc-700 mb-2">
                  {t.labelImage}
                </label>
                <input
                  type="url"
                  required
                  value={formData.image_url}
                  onChange={(e) => setFormData({ ...formData, image_url: e.target.value })}
                  className="w-full px-4 py-2 border border-zinc-200 rounded-md focus:ring-2 focus:ring-black focus:border-transparent"
                />
                {formData.image_url && (
                  <img
                    src={formData.image_url}
                    alt="Preview"
                    className="mt-2 h-40 object-cover rounded"
                  />
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-zinc-700 mb-2">
                  {t.labelLink}
                </label>
                <input
                  type="url"
                  value={formData.link_url}
                  onChange={(e) => setFormData({ ...formData, link_url: e.target.value })}
                  className="w-full px-4 py-2 border border-zinc-200 rounded-md focus:ring-2 focus:ring-black focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-zinc-700 mb-2">
                  {t.labelLinkText}
                </label>
                <input
                  type="text"
                  value={formData.link_text}
                  onChange={(e) => setFormData({ ...formData, link_text: e.target.value })}
                  placeholder={t.placeholderLinkText}
                  className="w-full px-4 py-2 border border-zinc-200 rounded-md focus:ring-2 focus:ring-black focus:border-transparent"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-zinc-700 mb-2">
                    {t.labelPosition}
                  </label>
                  <select
                    value={formData.position}
                    onChange={(e) => setFormData({ ...formData, position: e.target.value })}
                    className="w-full px-4 py-2 border border-zinc-200 rounded-md focus:ring-2 focus:ring-black focus:border-transparent"
                  >
                    <option value="homepage">Homepage</option>
                    <option value="home_featured">Featured Section (Home)</option>
                    <option value="category">Category</option>
                    <option value="product">Product</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-700 mb-2">
                    {t.labelOrder}
                  </label>
                  <input
                    type="number"
                    value={formData.display_order}
                    onChange={(e) => setFormData({ ...formData, display_order: e.target.value })}
                    className="w-full px-4 py-2 border border-zinc-200 rounded-md focus:ring-2 focus:ring-black focus:border-transparent"
                  />
                </div>
              </div>

              <div>
                <button
                  type="submit"
                  className="px-6 py-2 bg-black text-white rounded-md hover:bg-gray-800 transition-colors"
                >
                  {editingBanner ? t.btnUpdate : t.btnCreate}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Banners Grid */}
        <div className="bg-white rounded-lg shadow">
          {loading ? (
            <div className="flex items-center justify-center h-64">
              <div className="text-center">
                <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
                <p className="mt-2 text-gray-600">{t.loading}</p>
              </div>
            </div>
          ) : (
            <div className="p-6 space-y-4">
              {banners.length === 0 ? (
                <div className="text-center text-zinc-500 py-8">{t.noData}</div>
              ) : (
                banners.map((banner) => (
                  <div
                    key={banner.id}
                    className="border border-zinc-200 rounded-lg p-4 flex items-center space-x-4 hover:bg-gray-50"
                  >
                    <img
                      src={banner.image_url}
                      alt={banner.title}
                      className="w-32 h-20 object-cover rounded"
                    />
                    <div className="flex-1">
                      <h3 className="font-semibold text-zinc-900">{banner.title}</h3>
                      {banner.description && (
                        <p className="text-sm text-gray-600 mt-1">{banner.description}</p>
                      )}
                      <div className="flex flex-wrap items-center gap-3 mt-2">
                        <span className="text-xs text-zinc-500 font-medium">
                          {t.labelOrder}: #{banner.display_order}
                        </span>
                        <span className="text-xs px-2.5 py-0.5 rounded-md bg-zinc-100 text-zinc-700 font-medium border border-zinc-200 inline-flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-zinc-500" />
                          {banner.position}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 text-xs font-bold rounded-full border ${
                            banner.is_active === 1
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-zinc-100 text-zinc-600 border-zinc-200'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              banner.is_active === 1
                                ? 'bg-emerald-500 animate-pulse'
                                : 'bg-zinc-400'
                            }`}
                          />
                          {banner.is_active === 1 ? t.statusActive : t.statusInactive}
                        </span>
                        <span className="text-xs px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-semibold border border-indigo-100 inline-flex items-center gap-1">
                          <BarChart3 className="w-3 h-3 text-indigo-600" />
                          CTR:{' '}
                          {banner.impression_count > 0
                            ? ((banner.click_count / banner.impression_count) * 100).toFixed(1)
                            : '0.0'}
                          % ({banner.click_count || 0} clicks / {banner.impression_count || 0}{' '}
                          views)
                        </span>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <div className="flex items-center justify-end gap-2">
                        <HasPermission do="write:banners">
                          <button
                            onClick={() => toggleBannerStatus(banner.id, banner.is_active)}
                            className={`p-2 border rounded-xl transition-all ${
                              banner.is_active === 1
                                ? 'bg-emerald-50 text-emerald-600 border-emerald-100 hover:bg-emerald-100 hover:text-emerald-700'
                                : 'bg-amber-50 text-amber-600 border-amber-100 hover:bg-amber-100 hover:text-amber-700'
                            }`}
                            title={t.tooltipToggleStatus}
                          >
                            {banner.is_active === 1 ? (
                              <ToggleRight className="w-4 h-4" />
                            ) : (
                              <ToggleLeft className="w-4 h-4" />
                            )}
                          </button>
                        </HasPermission>

                        <HasPermission do="view:audit_logs">
                          <button
                            onClick={() => openLogs(banner.id, banner.title)}
                            className="p-2 bg-indigo-50 text-indigo-600 border border-indigo-100 rounded-xl hover:bg-indigo-100 hover:text-indigo-700 transition-all"
                            title={t.tooltipHistory}
                          >
                            <History className="w-4 h-4" />
                          </button>
                        </HasPermission>

                        <HasPermission do="write:banners">
                          <button
                            onClick={() => {
                              setEditingBanner(null);
                              resetForm();
                              setShowForm(true);
                            }}
                            className="p-2 bg-emerald-50 text-emerald-600 border border-emerald-100 rounded-xl hover:bg-emerald-100 hover:text-emerald-700 transition-all"
                            title={t.tooltipAddNew}
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                        </HasPermission>
                      </div>

                      <div className="flex items-center justify-end gap-2">
                        <a
                          href={banner.image_url}
                          target="_blank"
                          className="p-2 bg-sky-50 text-sky-600 border border-sky-100 rounded-xl hover:bg-sky-100 hover:text-sky-700 transition-all"
                          title={t.tooltipViewImage}
                        >
                          <Eye className="w-4 h-4" />
                        </a>

                        <HasPermission do="write:banners">
                          <button
                            onClick={() => editBanner(banner)}
                            className="p-2 bg-blue-50 text-blue-600 border border-blue-100 rounded-xl hover:bg-blue-100 hover:text-blue-700 transition-all"
                            title={t.tooltipEdit}
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                        </HasPermission>

                        <HasPermission do="delete:banners">
                          <button
                            onClick={() => deleteBanner(banner.id)}
                            className="p-2 bg-red-50 text-red-600 border border-red-100 rounded-xl hover:bg-red-100 hover:text-red-700 transition-all"
                            title={t.tooltipDelete}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </HasPermission>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>

      <AuditLogModal
        isOpen={logModal.isOpen}
        onClose={() => setLogModal({ ...logModal, isOpen: false })}
        entityType="banners"
        entityId={logModal.bannerId || ''}
        title={t.title + ': ' + logModal.bannerTitle}
      />
    </AdminLayout>
  );
}
