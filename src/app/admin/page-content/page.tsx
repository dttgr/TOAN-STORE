'use client';

import { useEffect, useState } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import {
  Image as ImageIcon,
  Star,
  FolderOpen,
  Medal,
  Megaphone,
  Plus,
  Edit,
  Trash2,
  Eye,
  X,
  Check,
  History,
  ToggleLeft,
  ToggleRight,
} from 'lucide-react';
import AuditLogModal from '@/components/admin/AuditLogModal';

interface PageSection {
  id: number;
  pageSlug: string;
  sectionType: string;
  title: string;
  subtitle: string | null;
  imageUrl: string | null;
  mobileImageUrl: string | null;
  linkUrl: string | null;
  linkText: string | null;
  badgeText: string | null;
  icon: string | null;
  extraData: any;
  displayOrder: number;
  isActive: number;
}

const PAGES = [
  { id: 'men', name: 'Trang Nam (Men)' },
  { id: 'women', name: 'Trang Nữ (Women)' },
  { id: 'kids', name: 'Trang Trẻ Em (Kids)' },
  { id: 'home', name: 'Trang Chủ (Home)' },
];

const SECTION_TYPES = [
  {
    id: 'hero_slide',
    name: 'Hero Slide (Banner lớn)',
    icon: ImageIcon,
    description: 'Ảnh banner chính hiển thị ở đầu trang',
  },
  {
    id: 'featured_collection',
    name: 'Bộ sưu tập nổi bật',
    icon: Star,
    description: 'Card sản phẩm/bộ sưu tập lớn',
  },
  {
    id: 'category_card',
    name: 'Danh mục (Category)',
    icon: FolderOpen,
    description: 'Ô nhỏ hiển thị danh mục sản phẩm + icon',
  },
  {
    id: 'athlete_card',
    name: 'Vận động viên (Athlete)',
    icon: Medal,
    description: 'Card giới thiệu phong cách vận động viên',
  },
  {
    id: 'banner_cta',
    name: 'Banner CTA',
    icon: Megaphone,
    description: 'Banner kêu gọi hành động (Call to Action)',
  },
];

const ICON_OPTIONS = [
  'Footprints',
  'Shirt',
  'Backpack',
  'Dumbbell',
  'Trophy',
  'Timer',
  'Baby',
  'School',
  'Heart',
  'Star',
  'Zap',
  'ShoppingBag',
];

const defaultFormData = {
  id: null as number | null,
  page_slug: 'men',
  section_type: 'hero_slide',
  title: '',
  subtitle: '',
  image_url: '',
  mobile_image_url: '',
  link_url: '',
  link_text: '',
  badge_text: '',
  icon: '',
  display_order: 0,
  is_active: true,
};

export default function AdminPageContent() {
  const [sections, setSections] = useState<PageSection[]>([]);
  const [loading, setLoading] = useState(true);
  const [activePage, setActivePage] = useState('men');
  const [activeType, setActiveType] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({ ...defaultFormData });

  // Audit Log State
  const [logModal, setLogModal] = useState<{
    isOpen: boolean;
    sectionId: number | null;
    sectionTitle: string;
  }>({
    isOpen: false,
    sectionId: null,
    sectionTitle: '',
  });

  const openLogs = (id: number, title: string) => {
    setLogModal({ isOpen: true, sectionId: id, sectionTitle: title });
  };

  useEffect(() => {
    fetchSections();
  }, [activePage]);

  const fetchSections = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/admin/page-sections?page=${activePage}`);
      const data = await response.json();
      if (data.success) {
        setSections(data.data);
      }
    } catch (error) {
      console.error('Error fetching sections:', error);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({ ...defaultFormData, page_slug: activePage });
    setShowForm(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const method = formData.id ? 'PUT' : 'POST';
      const response = await fetch('/api/admin/page-sections', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      if (response.ok) {
        resetForm();
        fetchSections();
      }
    } catch (error) {
      console.error('Error saving section:', error);
    }
  };

  const handleEdit = (s: PageSection) => {
    setFormData({
      id: s.id,
      page_slug: s.pageSlug,
      section_type: s.sectionType,
      title: s.title,
      subtitle: s.subtitle || '',
      image_url: s.imageUrl || '',
      mobile_image_url: s.mobileImageUrl || '',
      link_url: s.linkUrl || '',
      link_text: s.linkText || '',
      badge_text: s.badgeText || '',
      icon: s.icon || '',
      display_order: s.displayOrder,
      is_active: s.isActive === 1,
    });
    setShowForm(true);
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Xóa khối nội dung này?')) return;
    try {
      await fetch(`/api/admin/page-sections?id=${id}`, { method: 'DELETE' });
      fetchSections();
    } catch (e) {
      console.error(e);
    }
  };

  const handleToggleActive = async (s: PageSection) => {
    try {
      await fetch('/api/admin/page-sections', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: s.id, is_active: s.isActive === 1 ? false : true }),
      });
      fetchSections();
    } catch (e) {
      console.error(e);
    }
  };

  // Group sections by type for display
  const groupedSections: Record<string, PageSection[]> = {};
  const filteredSections = activeType
    ? sections.filter((s) => s.sectionType === activeType)
    : sections;
  filteredSections.forEach((s) => {
    if (!groupedSections[s.sectionType]) groupedSections[s.sectionType] = [];
    groupedSections[s.sectionType].push(s);
  });

  const getTypeName = (typeId: string) => {
    return SECTION_TYPES.find((t) => t.id === typeId)?.name || typeId;
  };

  return (
    <AdminLayout>
      <div className="space-y-6 text-black">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold">Quản lý Nội dung Trang</h1>
            <p className="text-zinc-500">
              Quản lý nội dung cho các trang Men, Women, Kids (Banner, Bộ sưu tập, Danh mục...)
            </p>
          </div>
          <button
            onClick={() => {
              resetForm();
              setFormData((f) => ({ ...f, page_slug: activePage }));
              setShowForm(true);
            }}
            className="px-4 py-2 bg-black text-white rounded-lg hover:bg-gray-800 transition-colors flex items-center gap-2 font-bold text-sm"
          >
            <Plus className="w-4 h-4" /> Thêm nội dung mới
          </button>
        </div>

        {/* Page Tabs */}
        <div className="flex gap-4 border-b">
          {PAGES.map((p) => (
            <button
              key={p.id}
              onClick={() => {
                setActivePage(p.id);
                setActiveType(null);
              }}
              className={`pb-2 px-1 text-sm font-medium transition-colors ${
                activePage === p.id
                  ? 'border-b-2 border-black text-black'
                  : 'text-gray-400 hover:text-black'
              }`}
            >
              {p.name}
            </button>
          ))}
        </div>

        {/* Section Type Filter */}
        <div className="flex gap-2 flex-wrap">
          <button
            onClick={() => setActiveType(null)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
              !activeType
                ? 'bg-black text-white shadow-sm'
                : 'bg-white text-zinc-700 border border-zinc-200 hover:bg-zinc-50 hover:border-zinc-900 shadow-2xs'
            }`}
          >
            Tất cả
          </button>
          {SECTION_TYPES.map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveType(t.id)}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
                activeType === t.id
                  ? 'bg-black text-white shadow-sm'
                  : 'bg-white text-zinc-700 border border-zinc-200 hover:bg-zinc-50 hover:border-zinc-900 shadow-2xs'
              }`}
            >
              <t.icon className="w-3.5 h-3.5" />
              {t.name}
            </button>
          ))}
        </div>

        {/* Form */}
        {showForm && (
          <div className="bg-white rounded-lg shadow-lg p-6 animate-in fade-in slide-in-from-top-4">
            <h2 className="text-lg font-bold mb-4">
              {formData.id ? 'Sửa nội dung' : 'Thêm nội dung mới'}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Trang đích *</label>
                  <select
                    value={formData.page_slug}
                    onChange={(e) => setFormData({ ...formData, page_slug: e.target.value })}
                    className="w-full border p-2 rounded"
                  >
                    {PAGES.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Loại nội dung *</label>
                  <select
                    value={formData.section_type}
                    onChange={(e) => setFormData({ ...formData, section_type: e.target.value })}
                    className="w-full border p-2 rounded"
                  >
                    {SECTION_TYPES.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Tiêu đề *</label>
                  <input
                    type="text"
                    required
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    className="w-full border p-2 rounded outline-none focus:ring-1 focus:ring-black"
                    placeholder="VD: Professional Essentials"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Phụ đề</label>
                  <input
                    type="text"
                    value={formData.subtitle}
                    onChange={(e) => setFormData({ ...formData, subtitle: e.target.value })}
                    className="w-full border p-2 rounded outline-none focus:ring-1 focus:ring-black"
                    placeholder="VD: Fly Off the Track"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">URL Hình ảnh</label>
                <input
                  type="text"
                  value={formData.image_url}
                  onChange={(e) => setFormData({ ...formData, image_url: e.target.value })}
                  className="w-full border p-2 rounded outline-none focus:ring-1 focus:ring-black"
                  placeholder="https://images.unsplash.com/..."
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Đường dẫn (Link URL)</label>
                  <input
                    type="text"
                    value={formData.link_url}
                    onChange={(e) => setFormData({ ...formData, link_url: e.target.value })}
                    className="w-full border p-2 rounded outline-none focus:ring-1 focus:ring-black"
                    placeholder="/categories?gender=men"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Text nút bấm</label>
                  <input
                    type="text"
                    value={formData.link_text}
                    onChange={(e) => setFormData({ ...formData, link_text: e.target.value })}
                    className="w-full border p-2 rounded outline-none focus:ring-1 focus:ring-black"
                    placeholder="Shop Now"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Badge / Giá</label>
                  <input
                    type="text"
                    value={formData.badge_text}
                    onChange={(e) => setFormData({ ...formData, badge_text: e.target.value })}
                    className="w-full border p-2 rounded outline-none focus:ring-1 focus:ring-black"
                    placeholder="From 1.500.000 ₫"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Icon (Cho danh mục)</label>
                  <select
                    value={formData.icon}
                    onChange={(e) => setFormData({ ...formData, icon: e.target.value })}
                    className="w-full border p-2 rounded"
                  >
                    <option value="">-- Không có --</option>
                    {ICON_OPTIONS.map((i) => (
                      <option key={i} value={i}>
                        {i}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Thứ tự hiển thị</label>
                  <input
                    type="number"
                    value={formData.display_order}
                    onChange={(e) =>
                      setFormData({ ...formData, display_order: parseInt(e.target.value) || 0 })
                    }
                    className="w-full border p-2 rounded outline-none focus:ring-1 focus:ring-black"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="is_active"
                  checked={formData.is_active}
                  onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                  className="w-4 h-4"
                />
                <label htmlFor="is_active" className="text-sm font-medium">
                  Hiển thị trên trang web
                </label>
              </div>

              <div className="flex gap-2 pt-2">
                <button type="submit" className="px-6 py-2 bg-black text-white rounded-lg">
                  Lưu lại
                </button>
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="px-6 py-2 border rounded-lg"
                >
                  Hủy
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Content List */}
        {loading ? (
          <div className="p-10 text-center text-gray-400">Đang tải dữ liệu...</div>
        ) : Object.keys(groupedSections).length === 0 ? (
          <div className="p-10 text-center text-gray-400">
            Chưa có nội dung nào cho trang này. Bấm &quot;+ Thêm nội dung mới&quot; để bắt đầu.
          </div>
        ) : (
          Object.entries(groupedSections).map(([type, items]) => (
            <div
              key={type}
              className="bg-white rounded-3xl shadow-sm border border-zinc-100 overflow-hidden"
            >
              <div className="px-6 py-4 bg-gray-50 border-b">
                <h3 className="font-bold text-sm uppercase text-gray-600 flex items-center gap-2">
                  {(() => {
                    const t = SECTION_TYPES.find((t) => t.id === type);
                    if (!t) return getTypeName(type);
                    const Icon = t.icon;
                    return (
                      <>
                        <Icon className="w-4 h-4" /> {t.name}
                      </>
                    );
                  })()}
                </h3>
                <p className="text-xs text-gray-400 mt-1">
                  {SECTION_TYPES.find((t) => t.id === type)?.description}
                </p>
              </div>
              <div className="divide-y divide-gray-100">
                {items.map((s) => (
                  <div
                    key={s.id}
                    className="px-6 py-4 flex items-center gap-4 hover:bg-gray-50 transition-colors"
                  >
                    {/* Thumbnail */}
                    {s.imageUrl && (
                      <div className="w-20 h-14 relative rounded overflow-hidden flex-shrink-0 bg-gray-100">
                        <img
                          src={s.imageUrl}
                          alt={s.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}
                    {!s.imageUrl && s.icon && (
                      <div className="w-20 h-14 flex items-center justify-center bg-gray-100 rounded flex-shrink-0">
                        <span className="text-xs text-zinc-500">{s.icon}</span>
                      </div>
                    )}

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-medium truncate">{s.title}</p>
                        {s.badgeText && (
                          <span className="text-xs bg-gray-200 px-2 py-0.5 rounded-full whitespace-nowrap">
                            {s.badgeText}
                          </span>
                        )}
                      </div>
                      {s.subtitle && <p className="text-sm text-zinc-500 truncate">{s.subtitle}</p>}
                      {s.linkUrl && <p className="text-xs text-zinc-500 truncate">{s.linkUrl}</p>}
                    </div>

                    {/* Order */}
                    <span className="text-xs text-gray-400 whitespace-nowrap">
                      #{s.displayOrder}
                    </span>

                    {/* Status Toggle & Actions */}
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleToggleActive(s)}
                        className={`p-2 border rounded-xl transition-all ${
                          s.isActive === 1
                            ? 'bg-emerald-50 text-emerald-600 border-emerald-100 hover:bg-emerald-100 hover:text-emerald-700'
                            : 'bg-amber-50 text-amber-600 border-amber-100 hover:bg-amber-100 hover:text-amber-700'
                        }`}
                        title={s.isActive === 1 ? 'Ẩn nội dung' : 'Hiển thị nội dung'}
                      >
                        {s.isActive === 1 ? (
                          <ToggleRight className="w-4 h-4" />
                        ) : (
                          <ToggleLeft className="w-4 h-4" />
                        )}
                      </button>

                      <button
                        onClick={() => openLogs(s.id, s.title)}
                        className="p-2 bg-indigo-50 text-indigo-600 border border-indigo-100 rounded-xl hover:bg-indigo-100 hover:text-indigo-700 transition-all"
                        title="Lịch sử thay đổi"
                      >
                        <History className="w-4 h-4" />
                      </button>

                      <button
                        onClick={() => handleEdit(s)}
                        className="p-2 bg-blue-50 text-blue-600 border border-blue-100 rounded-xl hover:bg-blue-100 hover:text-blue-700 transition-all"
                        title="Chỉnh sửa"
                      >
                        <Edit className="w-4 h-4" />
                      </button>

                      <button
                        onClick={() => handleDelete(s.id)}
                        className="p-2 bg-red-50 text-red-600 border border-red-100 rounded-xl hover:bg-red-100 hover:text-red-700 transition-all"
                        title="Xóa"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))
        )}
      </div>

      <AuditLogModal
        isOpen={logModal.isOpen}
        onClose={() => setLogModal({ ...logModal, isOpen: false })}
        entityType="page_sections"
        entityId={logModal.sectionId || ''}
        title={logModal.sectionTitle}
      />
    </AdminLayout>
  );
}
