'use client';

import { useEffect, useState } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import { DragDropContext, Droppable, Draggable, DropResult } from '@hello-pangea/dnd';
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
  RefreshCw,
  ArrowUp,
  ArrowDown,
  GripVertical,
} from 'lucide-react';
import AuditLogModal from '@/components/admin/AuditLogModal';
import { useLanguage } from '@/contexts/LanguageContext';
import AdminMediaUpload from '@/components/admin/AdminMediaUpload';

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
  { id: 'men', name: 'Trang Nam (Men)', nameEn: 'Men Page' },
  { id: 'women', name: 'Trang Nữ (Women)', nameEn: 'Women Page' },
  { id: 'kids', name: 'Trang Trẻ Em (Kids)', nameEn: 'Kids Page' },
  { id: 'home', name: 'Trang Chủ (Home)', nameEn: 'Home Page' },
];

const SECTION_TYPES = [
  {
    id: 'hero_slide',
    name: 'Hero Slide (Banner lớn)',
    nameEn: 'Hero Slide (Large Banner)',
    icon: ImageIcon,
    description: 'Ảnh banner chính hiển thị ở đầu trang',
    descriptionEn: 'Main banner image displayed at top of the page',
  },
  {
    id: 'featured_collection',
    name: 'Bộ sưu tập nổi bật',
    nameEn: 'Featured Collection',
    icon: Star,
    description: 'Card sản phẩm/bộ sưu tập lớn',
    descriptionEn: 'Large product/collection cards',
  },
  {
    id: 'category_card',
    name: 'Danh mục (Category)',
    nameEn: 'Category Card',
    icon: FolderOpen,
    description: 'Ô nhỏ hiển thị danh mục sản phẩm + icon',
    descriptionEn: 'Small category cells with icon',
  },
  {
    id: 'athlete_card',
    name: 'Vận động viên (Athlete)',
    nameEn: 'Athlete Card',
    icon: Medal,
    description: 'Card giới thiệu phong cách vận động viên',
    descriptionEn: 'Introduce athlete styles & stories',
  },
  {
    id: 'banner_cta',
    name: 'Banner CTA',
    nameEn: 'Banner CTA',
    icon: Megaphone,
    description: 'Banner kêu gọi hành động (Call to Action)',
    descriptionEn: 'Call to Action banner',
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
  const { language } = useLanguage();
  const isEn = language === 'en';

  const [sections, setSections] = useState<PageSection[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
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
  }, [activePage]); // eslint-disable-line react-hooks/exhaustive-deps

  const fetchSections = async () => {
    try {
      setLoading(true);
      setRefreshing(true);
      const response = await fetch(`/api/admin/page-sections?page=${activePage}&t=${Date.now()}`, {
        cache: 'no-store',
      });
      const data = await response.json();
      if (data.success) {
        setSections(data.data || []);
      }
    } catch (error) {
      console.error('Error fetching sections:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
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
    if (!confirm(isEn ? 'Delete this content block?' : 'Xóa khối nội dung này?')) return;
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

  const handleMoveSection = async (section: PageSection, direction: 'up' | 'down') => {
    const currentOrder = section.displayOrder || 0;
    const newOrder = direction === 'up' ? Math.max(0, currentOrder - 1) : currentOrder + 1;
    try {
      await fetch('/api/admin/page-sections', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: section.id, display_order: newOrder }),
      });
      fetchSections();
    } catch {
      // Error handled
    }
  };

  // Drag & Drop handler using @hello-pangea/dnd
  const handleDragEnd = async (result: DropResult) => {
    if (!result.destination) return;
    const { source, destination } = result;
    if (source.index === destination.index && source.droppableId === destination.droppableId)
      return;

    const groupType = source.droppableId.replace('section-', '');
    const groupItems = sections.filter((s) => s.sectionType === groupType);
    const otherItems = sections.filter((s) => s.sectionType !== groupType);

    if (!groupItems[source.index]) return;

    const reorderedGroup = Array.from(groupItems);
    const [moved] = reorderedGroup.splice(source.index, 1);
    reorderedGroup.splice(destination.index, 0, moved);

    const updatedGroup = reorderedGroup.map((s, idx) => ({ ...s, displayOrder: idx }));
    setSections([...otherItems, ...updatedGroup]);

    try {
      await fetch('/api/admin/page-sections', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: moved.id, display_order: destination.index }),
      });
    } catch {
      fetchSections();
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6 text-black">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold">
              {isEn ? 'Page Content Management' : 'Quản lý Nội dung Trang'}
            </h1>
            <p className="text-zinc-500">
              {isEn
                ? 'Manage layout contents for Men, Women, Kids pages (Banners, Collections, Categories...)'
                : 'Quản lý nội dung hiển thị cho các trang Nam, Nữ, Trẻ em (Banner, Bộ sưu tập, Danh mục...).'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={fetchSections}
              disabled={refreshing}
              className="px-4 py-2.5 bg-white text-zinc-700 border border-zinc-200 rounded-xl hover:bg-zinc-50 transition-all font-semibold text-sm flex items-center gap-2 shadow-sm disabled:opacity-50"
              title={isEn ? 'Refresh Data' : 'Làm mới dữ liệu'}
            >
              <RefreshCw className={`w-4 h-4 text-zinc-500 ${refreshing ? 'animate-spin' : ''}`} />
              {isEn ? 'Refresh' : 'Làm mới'}
            </button>
            <button
              onClick={() => {
                resetForm();
                setFormData((f) => ({ ...f, page_slug: activePage }));
                setShowForm(true);
              }}
              className="px-6 py-2.5 bg-black text-white rounded-xl hover:bg-zinc-800 transition-all font-bold text-sm shadow-md flex items-center gap-2"
            >
              <Plus className="w-5 h-5" />
              {isEn ? 'Add Section' : 'Thêm Khối Mới'}
            </button>
          </div>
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
              {isEn ? p.nameEn : p.name}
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
            {isEn ? 'All' : 'Tất cả'}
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
              {isEn ? t.nameEn : t.name}
            </button>
          ))}
        </div>

        {/* Form */}
        {showForm && (
          <div className="bg-white rounded-lg shadow-lg p-6 animate-in fade-in slide-in-from-top-4">
            <h2 className="text-lg font-bold mb-4">
              {formData.id
                ? isEn
                  ? 'Edit Content'
                  : 'Sửa nội dung'
                : isEn
                  ? 'Add New Content'
                  : 'Thêm nội dung mới'}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">
                    {isEn ? 'Target Page *' : 'Trang đích *'}
                  </label>
                  <select
                    value={formData.page_slug}
                    onChange={(e) => setFormData({ ...formData, page_slug: e.target.value })}
                    className="w-full border p-2 rounded"
                  >
                    {PAGES.map((p) => (
                      <option key={p.id} value={p.id}>
                        {isEn ? p.nameEn : p.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">
                    {isEn ? 'Content Type *' : 'Loại nội dung *'}
                  </label>
                  <select
                    value={formData.section_type}
                    onChange={(e) => setFormData({ ...formData, section_type: e.target.value })}
                    className="w-full border p-2 rounded"
                  >
                    {SECTION_TYPES.map((t) => (
                      <option key={t.id} value={t.id}>
                        {isEn ? t.nameEn : t.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">
                    {isEn ? 'Title *' : 'Tiêu đề *'}
                  </label>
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
                  <label className="block text-sm font-medium mb-1">
                    {isEn ? 'Subtitle' : 'Phụ đề'}
                  </label>
                  <input
                    type="text"
                    value={formData.subtitle}
                    onChange={(e) => setFormData({ ...formData, subtitle: e.target.value })}
                    className="w-full border p-2 rounded outline-none focus:ring-1 focus:ring-black"
                    placeholder="VD: Fly Off the Track"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <AdminMediaUpload
                    label={isEn ? 'Desktop Image' : 'Hình ảnh Desktop'}
                    initialUrl={formData.image_url}
                    onUploadComplete={(url) => setFormData({ ...formData, image_url: url })}
                    onRemove={() => setFormData({ ...formData, image_url: '' })}
                  />
                </div>
                <div>
                  <AdminMediaUpload
                    label={isEn ? 'Mobile Image' : 'Hình ảnh Mobile'}
                    initialUrl={formData.mobile_image_url}
                    onUploadComplete={(url) => setFormData({ ...formData, mobile_image_url: url })}
                    onRemove={() => setFormData({ ...formData, mobile_image_url: '' })}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">
                    {isEn ? 'Link URL' : 'Đường dẫn (Link URL)'}
                  </label>
                  <input
                    type="text"
                    value={formData.link_url}
                    onChange={(e) => setFormData({ ...formData, link_url: e.target.value })}
                    className="w-full border p-2 rounded outline-none focus:ring-1 focus:ring-black"
                    placeholder="/categories?gender=men"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">
                    {isEn ? 'Button Text' : 'Text nút bấm'}
                  </label>
                  <input
                    type="text"
                    value={formData.link_text}
                    onChange={(e) => setFormData({ ...formData, link_text: e.target.value })}
                    className="w-full border p-2 rounded outline-none focus:ring-1 focus:ring-black"
                    placeholder="Shop Now"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">
                    {isEn ? 'Badge / Price' : 'Badge / Giá'}
                  </label>
                  <input
                    type="text"
                    value={formData.badge_text}
                    onChange={(e) => setFormData({ ...formData, badge_text: e.target.value })}
                    className="w-full border p-2 rounded outline-none focus:ring-1 focus:ring-black"
                    placeholder="From 1.500.000 ₫"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">
                    {isEn ? 'Icon (For Category)' : 'Icon (Cho danh mục)'}
                  </label>
                  <select
                    value={formData.icon}
                    onChange={(e) => setFormData({ ...formData, icon: e.target.value })}
                    className="w-full border p-2 rounded"
                  >
                    <option value="">{isEn ? '-- None --' : '-- Không có --'}</option>
                    {ICON_OPTIONS.map((i) => (
                      <option key={i} value={i}>
                        {i}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">
                    {isEn ? 'Display Order' : 'Thứ tự hiển thị'}
                  </label>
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
                  {isEn ? 'Display on website' : 'Hiển thị trên trang web'}
                </label>
              </div>

              <div className="flex gap-2 pt-2">
                <button type="submit" className="px-6 py-2 bg-black text-white rounded-lg">
                  {isEn ? 'Save' : 'Lưu lại'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="px-6 py-2 border rounded-lg"
                >
                  {isEn ? 'Cancel' : 'Hủy'}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Content List with Drag & Drop */}
        {loading ? (
          <div className="p-10 text-center text-gray-400">
            {isEn ? 'Loading data...' : 'Đang tải dữ liệu...'}
          </div>
        ) : Object.keys(groupedSections).length === 0 ? (
          <div className="p-10 text-center text-gray-400">
            {isEn
              ? 'No content configured for this page. Click "+ Add new content" to start.'
              : 'Chưa có nội dung nào cho trang này. Bấm "+ Thêm nội dung mới" để bắt đầu.'}
          </div>
        ) : (
          <DragDropContext onDragEnd={handleDragEnd}>
            {Object.entries(groupedSections).map(([type, items]) => (
              <div
                key={type}
                className="bg-white rounded-3xl shadow-sm border border-zinc-100 overflow-hidden mb-4"
              >
                <div className="px-6 py-4 bg-gray-50 border-b">
                  <h3 className="font-bold text-sm uppercase text-gray-600 flex items-center gap-2">
                    {(() => {
                      const t = SECTION_TYPES.find((t) => t.id === type);
                      if (!t) return type;
                      const Icon = t.icon;
                      return (
                        <>
                          <Icon className="w-4 h-4" /> {isEn ? t.nameEn : t.name}
                        </>
                      );
                    })()}
                  </h3>
                  <p className="text-xs text-gray-400 mt-1">
                    {isEn
                      ? SECTION_TYPES.find((t) => t.id === type)?.descriptionEn
                      : SECTION_TYPES.find((t) => t.id === type)?.description}
                  </p>
                </div>
                <Droppable droppableId={`section-${type}`}>
                  {(provided) => (
                    <div
                      ref={provided.innerRef}
                      {...provided.droppableProps}
                      className="divide-y divide-gray-100"
                    >
                      {items.map((s, index) => (
                        <Draggable key={s.id} draggableId={String(s.id)} index={index}>
                          {(dragProvided, snapshot) => (
                            <div
                              ref={dragProvided.innerRef}
                              {...dragProvided.draggableProps}
                              className={`px-6 py-4 flex items-center gap-4 transition-colors ${
                                snapshot.isDragging
                                  ? 'bg-blue-50 shadow-lg rounded-2xl'
                                  : 'hover:bg-gray-50'
                              }`}
                            >
                              {/* Drag Handle */}
                              <div
                                {...dragProvided.dragHandleProps}
                                className="cursor-grab active:cursor-grabbing text-zinc-300 hover:text-zinc-500 shrink-0"
                                title={isEn ? 'Drag to reorder' : 'Kéo để sắp xếp lại'}
                              >
                                <GripVertical className="w-4 h-4" />
                              </div>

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
                                {s.subtitle && (
                                  <p className="text-sm text-zinc-500 truncate">{s.subtitle}</p>
                                )}
                                {s.linkUrl && (
                                  <p className="text-xs text-zinc-500 truncate">{s.linkUrl}</p>
                                )}
                              </div>

                              {/* Order number */}
                              <span className="text-xs text-gray-400 font-mono shrink-0">
                                #{s.displayOrder}
                              </span>

                              {/* Status Toggle & Actions */}
                              <div className="flex items-center gap-2">
                                <button
                                  onClick={() => handleToggleActive(s)}
                                  className={`p-2 border rounded-xl transition-all ${
                                    s.isActive === 1
                                      ? 'bg-emerald-50 text-emerald-600 border-emerald-100 hover:bg-emerald-100'
                                      : 'bg-amber-50 text-amber-600 border-amber-100 hover:bg-amber-100'
                                  }`}
                                  title={
                                    s.isActive === 1
                                      ? isEn
                                        ? 'Hide'
                                        : 'Ẩn'
                                      : isEn
                                        ? 'Show'
                                        : 'Hiện'
                                  }
                                >
                                  {s.isActive === 1 ? (
                                    <ToggleRight className="w-4 h-4" />
                                  ) : (
                                    <ToggleLeft className="w-4 h-4" />
                                  )}
                                </button>
                                <button
                                  onClick={() => openLogs(s.id, s.title)}
                                  className="p-2 bg-indigo-50 text-indigo-600 border border-indigo-100 rounded-xl hover:bg-indigo-100 transition-all"
                                  title={isEn ? 'Audit logs' : 'Lịch sử'}
                                >
                                  <History className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={() => handleEdit(s)}
                                  className="p-2 bg-blue-50 text-blue-600 border border-blue-100 rounded-xl hover:bg-blue-100 transition-all"
                                  title={isEn ? 'Edit' : 'Sửa'}
                                >
                                  <Edit className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={() => handleDelete(s.id)}
                                  className="p-2 bg-red-50 text-red-600 border border-red-100 rounded-xl hover:bg-red-100 transition-all"
                                  title={isEn ? 'Delete' : 'Xóa'}
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          )}
                        </Draggable>
                      ))}
                      {provided.placeholder}
                    </div>
                  )}
                </Droppable>
              </div>
            ))}
          </DragDropContext>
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
