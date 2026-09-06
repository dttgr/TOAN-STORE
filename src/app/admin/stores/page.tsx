'use client';

import { useState, useEffect } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import { toast } from 'react-hot-toast';
import { useLanguage } from '@/contexts/LanguageContext';
import {
  Edit,
  Trash2,
  Plus,
  X,
  MapPin,
  Clock,
  ToggleLeft,
  ToggleRight,
  Search,
  Globe,
  History,
  RefreshCw,
} from 'lucide-react';
import { HasPermission } from '@/contexts/AdminAuthContext';
import AuditLogModal from '@/components/admin/AuditLogModal';

interface StoreHour {
  dayOfWeek: number;
  openTime: string | null;
  closeTime: string | null;
  isClosed: number;
}

interface Store {
  id: number;
  name: string;
  slug: string;
  storeCode: string | null;
  address: string;
  city: string;
  state: string | null;
  country: string | null;
  postalCode: string | null;
  phone: string | null;
  email: string | null;
  latitude: string | null;
  longitude: string | null;
  description: string | null;
  features: any;
  imageUrl: string | null;
  isActive: number;
  openingDate: string | null;
  hours?: StoreHour[];
}

const DAYS_OF_WEEK = [
  { value: 1, label: 'Thứ Hai', labelEn: 'Monday' },
  { value: 2, label: 'Thứ Ba', labelEn: 'Tuesday' },
  { value: 3, label: 'Thứ Tư', labelEn: 'Wednesday' },
  { value: 4, label: 'Thứ Năm', labelEn: 'Thursday' },
  { value: 5, label: 'Thứ Sáu', labelEn: 'Friday' },
  { value: 6, label: 'Thứ Bảy', labelEn: 'Saturday' },
  { value: 0, label: 'Chủ Nhật', labelEn: 'Sunday' },
];

export default function StoresAdminPage() {
  const { language } = useLanguage();
  const isEn = language === 'en';

  const [stores, setStores] = useState<Store[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [logModal, setLogModal] = useState<{ isOpen: boolean; id?: number; title?: string }>({
    isOpen: false,
  });

  // Initialize form state
  const getInitialHours = () =>
    DAYS_OF_WEEK.map((d) => ({
      dayOfWeek: d.value,
      openTime: '08:30',
      closeTime: '22:00',
      isClosed: 0,
    }));

  const [formData, setFormData] = useState({
    name: '',
    storeCode: '',
    address: '',
    city: '',
    state: '',
    country: 'Vietnam',
    postalCode: '',
    phone: '',
    email: '',
    latitude: '',
    longitude: '',
    description: '',
    featuresInput: '',
    imageUrl: '',
    is_active: true,
    openingDate: '',
    hours: getInitialHours(),
  });

  useEffect(() => {
    fetchStores();
  }, []);

  const fetchStores = async () => {
    try {
      setLoading(true);
      setRefreshing(true);
      const res = await fetch('/api/admin/stores', { cache: 'no-store' });
      const data = await res.json();
      if (data.success) {
        setStores(data.data);
      } else {
        toast.error(data.message || 'Lỗi tải danh sách cửa hàng');
      }
    } catch (error) {
      console.error(error);
      toast.error('Lỗi kết nối server');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleToggleActive = async (id: number, currentActive: number) => {
    try {
      const nextActive = currentActive ? 0 : 1;
      const res = await fetch('/api/admin/stores', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, is_active: nextActive }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success('Cập nhật trạng thái thành công');
        // Update local state directly
        setStores(stores.map((s) => (s.id === id ? { ...s, isActive: nextActive } : s)));
      } else {
        toast.error(data.message || 'Lỗi cập nhật trạng thái');
      }
    } catch (error) {
      console.error(error);
      toast.error('Lỗi kết nối server');
    }
  };

  const handleHourChange = (dayOfWeek: number, field: string, value: any) => {
    setFormData((prev) => ({
      ...prev,
      hours: prev.hours.map((h) => (h.dayOfWeek === dayOfWeek ? { ...h, [field]: value } : h)),
    }));
  };

  const openEdit = (store: Store) => {
    setEditingId(store.id);

    // Map storeHours from API or fallback to defaults
    const mappedHours = getInitialHours().map((defHour) => {
      const dbHour = store.hours?.find((h) => h.dayOfWeek === defHour.dayOfWeek);
      if (dbHour) {
        // time format from DB is HH:MM:SS, parse to HH:MM for input
        const parseTime = (t: string | null) => {
          if (!t) return '08:30';
          return t.substring(0, 5);
        };
        return {
          dayOfWeek: dbHour.dayOfWeek,
          openTime: parseTime(dbHour.openTime),
          closeTime: parseTime(dbHour.closeTime),
          isClosed: dbHour.isClosed,
        };
      }
      return defHour;
    });

    let featuresStr = '';
    if (store.features) {
      try {
        const parsed =
          typeof store.features === 'string' ? JSON.parse(store.features) : store.features;
        featuresStr = Array.isArray(parsed) ? parsed.join(', ') : '';
      } catch (e) {
        featuresStr = '';
      }
    }

    setFormData({
      name: store.name,
      storeCode: store.storeCode || '',
      address: store.address,
      city: store.city,
      state: store.state || '',
      country: store.country || 'Vietnam',
      postalCode: store.postalCode || '',
      phone: store.phone || '',
      email: store.email || '',
      latitude: store.latitude || '',
      longitude: store.longitude || '',
      description: store.description || '',
      featuresInput: featuresStr,
      imageUrl: store.imageUrl || '',
      is_active: store.isActive === 1,
      openingDate: store.openingDate ? store.openingDate.split('T')[0] : '',
      hours: mappedHours,
    });
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingId(null);
    setFormData({
      name: '',
      storeCode: '',
      address: '',
      city: '',
      state: '',
      country: 'Vietnam',
      postalCode: '',
      phone: '',
      email: '',
      latitude: '',
      longitude: '',
      description: '',
      featuresInput: '',
      imageUrl: '',
      is_active: true,
      openingDate: '',
      hours: getInitialHours(),
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.address || !formData.city) {
      toast.error('Vui lòng điền đầy đủ Tên, Địa chỉ và Thành phố');
      return;
    }

    const featuresArray = formData.featuresInput
      .split(',')
      .map((f) => f.trim())
      .filter((f) => f.length > 0);

    const payload = {
      ...formData,
      features: featuresArray.length > 0 ? featuresArray : null,
      hours: formData.hours.map((h) => ({
        dayOfWeek: h.dayOfWeek,
        openTime: h.isClosed ? null : `${h.openTime}:00`,
        closeTime: h.isClosed ? null : `${h.closeTime}:00`,
        isClosed: h.isClosed ? 1 : 0,
      })),
    };

    try {
      const url = editingId ? `/api/admin/stores/${editingId}` : '/api/admin/stores';
      const method = editingId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (data.success) {
        toast.success(editingId ? 'Cập nhật thành công' : 'Thêm cửa hàng thành công');
        fetchStores();
        closeModal();
      } else {
        toast.error(data.message || 'Lỗi lưu thông tin');
      }
    } catch (error) {
      console.error(error);
      toast.error('Lỗi lưu thông tin cửa hàng');
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Bạn có chắc chắn muốn xóa cửa hàng này khỏi hệ thống?')) return;

    try {
      const res = await fetch(`/api/admin/stores/${id}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (data.success) {
        toast.success('Xóa cửa hàng thành công');
        setStores(stores.filter((s) => s.id !== id));
      } else {
        toast.error(data.message || 'Lỗi xóa cửa hàng');
      }
    } catch (error) {
      console.error(error);
      toast.error('Lỗi kết nối server');
    }
  };

  const filteredStores = stores.filter(
    (s) =>
      s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.city.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.address.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (s.storeCode && s.storeCode.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <AdminLayout>
      <div className="p-6">
        <div className="flex justify-between items-center mb-6">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-3xl font-bold text-zinc-900">
                {isEn ? 'Store Locator Management' : 'Quản lý Cửa hàng'}
              </h1>
              <button
                onClick={() => fetchStores()}
                disabled={refreshing}
                className="flex items-center gap-2 px-4 py-2 bg-zinc-900 hover:bg-zinc-700 text-white rounded-xl transition-all font-semibold text-sm disabled:opacity-50"
              >
                Làm mới
              </button>
            </div>
            <p className="text-zinc-500 mt-1">
              {isEn
                ? 'Manage geographic locations, opening hours and retail store locator info.'
                : 'Quản lý vị trí địa lý, giờ mở cửa và thông tin các cửa hàng bán lẻ (Store Locator).'}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <HasPermission do="view:audit_logs">
              <button
                onClick={() =>
                  setLogModal({
                    isOpen: true,
                    id: undefined,
                    title: isEn ? 'All Stores' : 'Tất cả cửa hàng',
                  })
                }
                className="flex items-center gap-2 px-4 py-3 bg-white border border-zinc-200 text-zinc-700 rounded-xl hover:bg-zinc-50 transition-all text-sm font-bold shadow-xs"
              >
                <History className="w-4 h-4" />
                <span>{isEn ? 'View Logs' : 'Lịch sử thay đổi'}</span>
              </button>
            </HasPermission>
            <HasPermission do="write:stores">
              <button
                onClick={() => setShowModal(true)}
                className="flex items-center gap-2 px-6 py-3 bg-black text-white rounded-xl hover:bg-zinc-800 transition-all font-bold shadow-lg shadow-zinc-200"
              >
                <Plus className="w-5 h-5" />
                {isEn ? 'Add New Store' : 'Thêm Cửa Hàng Mới'}
              </button>
            </HasPermission>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-xl p-4 shadow-sm border border-zinc-100 flex items-center gap-4 mb-6">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-2.5 w-5 h-5 text-zinc-400" />
            <input
              type="text"
              placeholder="Tìm theo tên, mã, thành phố, địa chỉ..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border rounded-xl focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent text-sm"
            />
          </div>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-zinc-900"></div>
            <p className="mt-2 text-zinc-500">Đang tải danh sách cửa hàng...</p>
          </div>
        ) : (
          <div className="bg-white rounded-xl shadow-sm border border-zinc-100 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-zinc-50 border-b border-zinc-100 text-zinc-600 font-semibold text-sm">
                    <th className="p-4 whitespace-nowrap">Mã</th>
                    <th className="p-4 whitespace-nowrap">Tên Cửa Hàng</th>
                    <th className="p-4 whitespace-nowrap">Địa Chỉ</th>
                    <th className="p-4 whitespace-nowrap">Thành Phố</th>
                    <th className="p-4 whitespace-nowrap">Điện Thoại</th>
                    <th className="p-4 whitespace-nowrap">Trạng Thái</th>
                    <th className="p-4 text-right whitespace-nowrap">Hành Động</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 text-sm text-zinc-700">
                  {filteredStores.length > 0 ? (
                    filteredStores.map((store) => (
                      <tr key={store.id} className="hover:bg-zinc-50/50 transition-colors">
                        <td className="p-4 font-mono font-medium text-zinc-900 whitespace-nowrap">
                          {store.storeCode || '-'}
                        </td>
                        <td className="p-4 font-semibold text-zinc-900 whitespace-nowrap">
                          {store.name}
                        </td>
                        <td className="p-4 max-w-xs truncate">{store.address}</td>
                        <td className="p-4 whitespace-nowrap">{store.city}</td>
                        <td className="p-4 whitespace-nowrap">{store.phone || '-'}</td>
                        <td className="p-4 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border whitespace-nowrap ${
                              store.isActive
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-zinc-100 text-zinc-600 border-zinc-200'
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                store.isActive ? 'bg-emerald-500 animate-pulse' : 'bg-zinc-400'
                              }`}
                            />
                            {store.isActive ? 'Hoạt động' : 'Tạm ẩn'}
                          </span>
                        </td>
                        <td className="p-4 text-right">
                          <div className="grid grid-cols-2 gap-1.5 w-max ml-auto justify-items-center items-center">
                            <HasPermission do="write:stores">
                              <button
                                onClick={() => handleToggleActive(store.id, store.isActive)}
                                className={`p-2 border rounded-xl transition-all ${
                                  store.isActive
                                    ? 'bg-emerald-50 text-emerald-600 border-emerald-100 hover:bg-emerald-100 hover:text-emerald-700'
                                    : 'bg-amber-50 text-amber-600 border-amber-100 hover:bg-amber-100 hover:text-amber-700'
                                }`}
                                title={store.isActive ? 'Tạm ẩn cửa hàng' : 'Kích hoạt cửa hàng'}
                              >
                                {store.isActive ? (
                                  <ToggleRight className="w-4 h-4" />
                                ) : (
                                  <ToggleLeft className="w-4 h-4" />
                                )}
                              </button>
                            </HasPermission>
                            <a
                              href="/store"
                              target="_blank"
                              className="p-2 bg-sky-50 text-sky-600 border border-sky-100 rounded-xl hover:bg-sky-100 hover:text-sky-700 transition-all"
                              title="Xem trên Web"
                            >
                              <Globe className="w-4 h-4" />
                            </a>
                            <HasPermission do="write:stores">
                              <button
                                onClick={() => openEdit(store)}
                                className="p-2 bg-blue-50 text-blue-600 border border-blue-100 rounded-xl hover:bg-blue-100 hover:text-blue-700 transition-all"
                                title="Chỉnh sửa"
                              >
                                <Edit className="w-4 h-4" />
                              </button>
                            </HasPermission>
                            <HasPermission do="delete:stores">
                              <button
                                onClick={() => handleDelete(store.id)}
                                className="p-2 bg-rose-50 text-rose-600 border border-rose-100 rounded-xl hover:bg-rose-100 hover:text-rose-700 transition-all"
                                title="Xóa"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </HasPermission>
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={7} className="text-center py-8 text-zinc-500">
                        Không tìm thấy cửa hàng nào
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Store Detail Add/Edit Modal */}
        {showModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto">
            <div className="bg-white rounded-2xl w-full max-w-4xl shadow-xl border overflow-hidden max-h-[90vh] flex flex-col">
              {/* Header */}
              <div className="flex justify-between items-center px-6 py-4 border-b">
                <h3 className="text-lg font-bold text-zinc-900">
                  {editingId
                    ? isEn
                      ? 'Edit Store'
                      : 'Chỉnh Sửa Cửa Hàng'
                    : isEn
                      ? 'Add New Store'
                      : 'Thêm Cửa Hàng Mới'}
                </h3>
                <button
                  onClick={closeModal}
                  className="p-1.5 hover:bg-zinc-100 rounded-lg transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Form Content */}
              <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Tên cửa hàng */}
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">
                      {isEn ? 'Store Name *' : 'Tên Cửa Hàng *'}
                    </label>
                    <input
                      type="text"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="w-full px-4 py-2 border rounded-xl focus:ring-2 focus:ring-black focus:border-transparent text-sm"
                      placeholder="TOAN Store Landmark 81"
                      required
                    />
                  </div>

                  {/* Mã cửa hàng */}
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">
                      {isEn ? 'Store Code' : 'Mã Cửa Hàng'}
                    </label>
                    <input
                      type="text"
                      value={formData.storeCode}
                      onChange={(e) => setFormData({ ...formData, storeCode: e.target.value })}
                      className="w-full px-4 py-2 border rounded-xl focus:ring-2 focus:ring-black focus:border-transparent text-sm"
                      placeholder="HCM-LM81"
                    />
                  </div>

                  {/* Địa chỉ */}
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-zinc-700 mb-1">
                      {isEn ? 'Detailed Address *' : 'Địa Chỉ Chi Tiết *'}
                    </label>
                    <input
                      type="text"
                      value={formData.address}
                      onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                      className="w-full px-4 py-2 border rounded-xl focus:ring-2 focus:ring-black focus:border-transparent text-sm"
                      placeholder="Tầng trệt Vincom Landmark 81, 720A Điện Biên Phủ"
                      required
                    />
                  </div>

                  {/* Thành phố */}
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">
                      {isEn ? 'City / Province *' : 'Thành Phố / Tỉnh *'}
                    </label>
                    <input
                      type="text"
                      value={formData.city}
                      onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                      className="w-full px-4 py-2 border rounded-xl focus:ring-2 focus:ring-black focus:border-transparent text-sm"
                      placeholder="Hồ Chí Minh"
                      required
                    />
                  </div>

                  {/* Bang */}
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">
                      {isEn ? 'State / District' : 'Bang'}
                    </label>
                    <input
                      type="text"
                      value={formData.state}
                      onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                      className="w-full px-4 py-2 border rounded-xl focus:ring-2 focus:ring-black focus:border-transparent text-sm"
                      placeholder="Bình Thạnh"
                    />
                  </div>

                  {/* Quốc gia */}
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">
                      {isEn ? 'Country' : 'Quốc Gia'}
                    </label>
                    <input
                      type="text"
                      value={formData.country}
                      onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                      className="w-full px-4 py-2 border rounded-xl focus:ring-2 focus:ring-black focus:border-transparent text-sm"
                      placeholder="Vietnam"
                    />
                  </div>

                  {/* Mã bưu chính */}
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">
                      {isEn ? 'Postal Code' : 'Mã Bưu Chính'}
                    </label>
                    <input
                      type="text"
                      value={formData.postalCode}
                      onChange={(e) => setFormData({ ...formData, postalCode: e.target.value })}
                      className="w-full px-4 py-2 border rounded-xl focus:ring-2 focus:ring-black focus:border-transparent text-sm"
                      placeholder="700000"
                    />
                  </div>

                  {/* Số điện thoại */}
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">
                      {isEn ? 'Phone Number' : 'Điện Thoại'}
                    </label>
                    <input
                      type="text"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      className="w-full px-4 py-2 border rounded-xl focus:ring-2 focus:ring-black focus:border-transparent text-sm"
                      placeholder="028 3822 xxxx"
                    />
                  </div>

                  {/* Email */}
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">Email</label>
                    <input
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="w-full px-4 py-2 border rounded-xl focus:ring-2 focus:ring-black focus:border-transparent text-sm"
                      placeholder="landmark81@toanstore.vn"
                    />
                  </div>

                  {/* Tọa độ Vĩ độ */}
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">
                      {isEn ? 'Latitude' : 'Vĩ Độ (Latitude)'}
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={formData.latitude}
                      onChange={(e) => setFormData({ ...formData, latitude: e.target.value })}
                      className="w-full px-4 py-2 border rounded-xl focus:ring-2 focus:ring-black focus:border-transparent text-sm"
                      placeholder="10.7915"
                    />
                  </div>

                  {/* Tọa độ Kinh độ */}
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">
                      {isEn ? 'Longitude' : 'Kinh Độ (Longitude)'}
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={formData.longitude}
                      onChange={(e) => setFormData({ ...formData, longitude: e.target.value })}
                      className="w-full px-4 py-2 border rounded-xl focus:ring-2 focus:ring-black focus:border-transparent text-sm"
                      placeholder="106.7214"
                    />
                  </div>

                  {/* Tiện ích / Features */}
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-zinc-700 mb-1">
                      {isEn
                        ? 'Highlights / Utilities (Comma separated)'
                        : 'Đặc điểm nổi bật / Tiện ích (Ngăn cách bởi dấu phẩy)'}
                    </label>
                    <input
                      type="text"
                      value={formData.featuresInput}
                      onChange={(e) => setFormData({ ...formData, featuresInput: e.target.value })}
                      className="w-full px-4 py-2 border rounded-xl focus:ring-2 focus:ring-black focus:border-transparent text-sm"
                      placeholder={
                        isEn
                          ? 'e.g. Nike Fit, Free Wifi, Parking, Return in store'
                          : 'Nike Fit (Đo chân), Wifi miễn phí, Đỗ xe ô tô, Đổi trả tại quầy'
                      }
                    />
                  </div>

                  {/* Ảnh đại diện cửa hàng */}
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-zinc-700 mb-1">
                      {isEn ? 'Image URL' : 'Đường dẫn ảnh (Image URL)'}
                    </label>
                    <input
                      type="text"
                      value={formData.imageUrl}
                      onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
                      className="w-full px-4 py-2 border rounded-xl focus:ring-2 focus:ring-black focus:border-transparent text-sm"
                      placeholder="https://images.unsplash.com/photo-..."
                    />
                  </div>

                  {/* Ngày khai trương */}
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">
                      {isEn ? 'Opening Date' : 'Ngày khai trương'}
                    </label>
                    <input
                      type="date"
                      value={formData.openingDate}
                      onChange={(e) => setFormData({ ...formData, openingDate: e.target.value })}
                      className="w-full px-4 py-2 border rounded-xl focus:ring-2 focus:ring-black focus:border-transparent text-sm"
                    />
                  </div>

                  {/* Mô tả cửa hàng */}
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-zinc-700 mb-1">
                      {isEn ? 'Description' : 'Mô tả'}
                    </label>
                    <textarea
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      rows={3}
                      className="w-full px-4 py-2 border rounded-xl focus:ring-2 focus:ring-black focus:border-transparent text-sm"
                      placeholder={
                        isEn
                          ? 'General introduction of the store, highlights...'
                          : 'Giới thiệu khái quát về cửa hàng, điểm nhấn...'
                      }
                    ></textarea>
                  </div>
                </div>

                {/* Google Maps Preview */}
                {(() => {
                  const previewQuery =
                    formData.latitude && formData.longitude
                      ? `${formData.latitude},${formData.longitude}`
                      : formData.address
                        ? `${formData.address}, ${formData.city || ''}`
                        : '';

                  if (!previewQuery) return null;

                  return (
                    <div className="border border-zinc-100 rounded-xl p-4 bg-zinc-50">
                      <h4 className="text-sm font-bold text-zinc-800 mb-2 flex items-center gap-1.5">
                        <MapPin className="w-4 h-4 text-red-500" />
                        {isEn
                          ? 'Google Maps Preview'
                          : 'Xem trước bản đồ nhúng (Google Maps Preview)'}
                      </h4>
                      <div className="w-full h-48 rounded-lg overflow-hidden border bg-white">
                        <iframe
                          width="100%"
                          height="100%"
                          frameBorder="0"
                          style={{ border: 0 }}
                          src={`https://maps.google.com/maps?q=${encodeURIComponent(previewQuery)}&hl=${isEn ? 'en' : 'vi'}&z=15&output=embed`}
                          allowFullScreen
                          loading="lazy"
                          title="Google Maps Preview"
                        ></iframe>
                      </div>
                    </div>
                  );
                })()}

                {/* Giờ mở cửa */}
                <div className="border border-zinc-100 rounded-xl p-4 bg-zinc-50">
                  <h4 className="text-sm font-bold text-zinc-800 mb-3 flex items-center gap-1.5">
                    <Clock className="w-4.5 h-4.5 text-zinc-500" />
                    {isEn ? 'Opening Hours Configuration' : 'Cấu hình Giờ mở cửa'}
                  </h4>
                  <div className="space-y-3">
                    {formData.hours.map((h) => {
                      const dayLabelObj = DAYS_OF_WEEK.find((d) => d.value === h.dayOfWeek);
                      const dayLabel = isEn ? dayLabelObj?.labelEn : dayLabelObj?.label;
                      return (
                        <div
                          key={h.dayOfWeek}
                          className="flex flex-wrap items-center gap-4 bg-white p-3 rounded-lg border border-zinc-100 text-sm"
                        >
                          <span className="w-24 font-bold text-zinc-800">{dayLabel}</span>
                          <label className="flex items-center gap-1.5 text-zinc-600">
                            <input
                              type="checkbox"
                              checked={h.isClosed === 1}
                              onChange={(e) =>
                                handleHourChange(h.dayOfWeek, 'isClosed', e.target.checked ? 1 : 0)
                              }
                              className="h-4 w-4 border-zinc-300 rounded focus:ring-black"
                            />
                            {isEn ? 'Closed' : 'Đóng cửa'}
                          </label>

                          {h.isClosed === 0 && (
                            <div className="flex items-center gap-2 ml-auto sm:ml-0">
                              <input
                                type="time"
                                value={h.openTime || '08:30'}
                                onChange={(e) =>
                                  handleHourChange(h.dayOfWeek, 'openTime', e.target.value)
                                }
                                className="px-2 py-1 border rounded-lg focus:ring-1 focus:ring-black focus:outline-none"
                              />
                              <span className="text-zinc-400">-</span>
                              <input
                                type="time"
                                value={h.closeTime || '22:00'}
                                onChange={(e) =>
                                  handleHourChange(h.dayOfWeek, 'closeTime', e.target.value)
                                }
                                className="px-2 py-1 border rounded-lg focus:ring-1 focus:ring-black focus:outline-none"
                              />
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Submit / Cancel Buttons */}
                <div className="flex justify-end gap-3 pt-4 border-t">
                  <button
                    type="button"
                    onClick={closeModal}
                    className="px-5 py-2.5 border rounded-xl hover:bg-zinc-50 transition-colors text-sm font-bold"
                  >
                    {isEn ? 'Cancel' : 'Hủy bỏ'}
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-black hover:bg-zinc-800 text-white rounded-xl transition-all text-sm font-bold shadow-md shadow-zinc-200"
                  >
                    {editingId ? (isEn ? 'Update' : 'Cập nhật') : isEn ? 'Create' : 'Thêm mới'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>

      <AuditLogModal
        isOpen={logModal.isOpen}
        onClose={() => setLogModal({ isOpen: false })}
        entityType="stores"
        entityId={logModal.id || 'global'}
        title={logModal.title || 'Lịch sử Cửa hàng'}
      />
    </AdminLayout>
  );
}
