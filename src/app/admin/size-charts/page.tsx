'use client';

import { useEffect, useState } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import AuditLogModal from '@/components/admin/AuditLogModal';
import {
  Ruler,
  Plus,
  Edit3,
  Trash2,
  History,
  Check,
  X,
  ShieldAlert,
  RefreshCw,
  Shirt,
  Footprints,
  HardHat,
  Database,
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useLanguage } from '@/contexts/LanguageContext';

interface SizeChartItem {
  id: number;
  brand: string;
  category: 'shoes' | 'apparel' | 'hats' | 'accessories';
  gender: 'men' | 'women' | 'unisex' | 'kids';
  chartData: any[];
  createdAt: string;
}

export default function SizeChartsPage() {
  const { language } = useLanguage();
  const isEn = language === 'en';

  const [list, setList] = useState<SizeChartItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState<SizeChartItem | null>(null);

  // Audit log state
  const [auditOpen, setAuditOpen] = useState(false);
  const [auditTarget, setAuditTarget] = useState<{ id: number; name: string }>({ id: 0, name: '' });

  // Form state
  const [brand, setBrand] = useState('Nike');
  const [category, setCategory] = useState<'shoes' | 'apparel' | 'hats' | 'accessories'>('shoes');
  const [gender, setGender] = useState<'men' | 'women' | 'unisex' | 'kids'>('unisex');

  // Multi-type Rows State (Loaded 100% from Database)
  const [shoeRows, setShoeRows] = useState<
    Array<{ eu: string; us: string; uk: string; cm: string }>
  >([]);
  const [apparelRows, setApparelRows] = useState<
    Array<{ size: string; height: string; weight: string; chest: string; waist: string }>
  >([]);
  const [hatRows, setHatRows] = useState<
    Array<{ size: string; headCircumference: string; fit: string }>
  >([]);

  useEffect(() => {
    fetchList();
  }, []);

  const fetchList = async () => {
    setLoading(true);
    setRefreshing(true);
    try {
      const res = await fetch(`/api/admin/size-charts?t=${Date.now()}`, { cache: 'no-store' });
      const data = await res.json();
      if (data.success) {
        setList(data.data || []);
      }
    } catch (err) {
      toast.error('Lỗi khi tải danh sách bảng size từ cơ sở dữ liệu');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleOpenCreate = () => {
    setEditingItem(null);
    setBrand('Nike');
    setCategory('shoes');
    setGender('unisex');
    // Start with 1 empty row for Admin to enter
    setShoeRows([{ eu: '', us: '', uk: '', cm: '' }]);
    setApparelRows([{ size: '', height: '', weight: '', chest: '', waist: '' }]);
    setHatRows([{ size: '', headCircumference: '', fit: '' }]);
    setShowModal(true);
  };

  const handleOpenEdit = (item: SizeChartItem) => {
    setEditingItem(item);
    setBrand(item.brand);
    setCategory(item.category || 'shoes');
    setGender(item.gender || 'unisex');

    const data = Array.isArray(item.chartData) ? item.chartData : [];
    if (item.category === 'apparel') {
      setApparelRows(
        data.length > 0 ? data : [{ size: '', height: '', weight: '', chest: '', waist: '' }]
      );
    } else if (item.category === 'hats' || item.category === 'accessories') {
      setHatRows(data.length > 0 ? data : [{ size: '', headCircumference: '', fit: '' }]);
    } else {
      setShoeRows(data.length > 0 ? data : [{ eu: '', us: '', uk: '', cm: '' }]);
    }
    setShowModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      let activeChartData: any[] = [];
      if (category === 'apparel') {
        activeChartData = apparelRows.filter((r) => r.size.trim() !== '');
      } else if (category === 'hats' || category === 'accessories') {
        activeChartData = hatRows.filter((r) => r.size.trim() !== '');
      } else {
        activeChartData = shoeRows.filter((r) => r.eu.trim() !== '');
      }

      if (activeChartData.length === 0) {
        toast.error('Vui lòng nhập ít nhất 1 dòng kích cỡ hợp lệ');
        return;
      }

      const payload = {
        id: editingItem ? editingItem.id : undefined,
        brand,
        category,
        gender,
        chartData: activeChartData,
      };

      const res = await fetch('/api/admin/size-charts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const result = await res.json();
      if (result.success) {
        toast.success(editingItem ? 'Cập nhật CSDL thành công' : 'Đã thêm mới vào CSDL MySQL');
        setShowModal(false);
        fetchList();
      } else {
        toast.error(result.error || 'Có lỗi xảy ra khi lưu vào database');
      }
    } catch (err) {
      toast.error('Lỗi kết nối máy chủ');
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Bạn có chắc chắn muốn xóa bản ghi bảng size này khỏi CSDL không?')) return;
    try {
      const res = await fetch(`/api/admin/size-charts?id=${id}`, { method: 'DELETE' });
      const result = await res.json();
      if (result.success) {
        toast.success('Đã xóa bản ghi khỏi CSDL');
        fetchList();
      } else {
        toast.error(result.error || 'Lỗi khi xóa');
      }
    } catch (err) {
      toast.error('Lỗi kết nối máy chủ');
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6 max-w-7xl mx-auto pb-12">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-3xl font-black tracking-tight text-zinc-900 uppercase">
                {isEn
                  ? 'Size Charts & Measurement Manager'
                  : 'Quản Lý Bảng Quy Đổi Kích Cỡ Trong CSDL'}
              </h1>
              <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-emerald-100 text-emerald-800 flex items-center gap-1">
                <Database className="w-3 h-3" />
                MySQL Database
              </span>
            </div>
            <p className="mt-1 text-sm text-zinc-500 font-medium">
              {isEn
                ? 'All size metrics (height, weight, shoe CM, head circumference) are managed directly in the MySQL database'
                : 'Toàn bộ thông số Size, Chiều cao (Height), Cân nặng (Weight), Vòng đầu được quản lý trực tiếp trong CSDL MySQL'}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={fetchList}
              disabled={refreshing}
              className="p-3 bg-white border border-zinc-200 rounded-2xl hover:bg-zinc-50 text-zinc-700 transition-all shadow-sm active:scale-95"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={handleOpenCreate}
              className="px-6 py-3 bg-black text-white rounded-full text-xs font-black uppercase tracking-wider flex items-center gap-2 hover:bg-zinc-800 transition-all shadow-md active:scale-95"
            >
              <Plus className="w-4 h-4" />
              {isEn ? 'Add Size Chart' : 'Thêm Bảng Size Vào CSDL'}
            </button>
          </div>
        </div>

        {/* List Table */}
        <div className="bg-white rounded-3xl border border-zinc-200/80 shadow-sm overflow-hidden">
          {loading ? (
            <div className="p-12 text-center text-zinc-400 font-medium">
              Đang tải dữ liệu từ CSDL MySQL...
            </div>
          ) : list.length === 0 ? (
            <div className="p-12 text-center space-y-3">
              <Ruler className="w-12 h-12 text-zinc-300 mx-auto" />
              <p className="text-sm font-bold text-zinc-600">Chưa có bảng size nào trong CSDL</p>
              <button
                onClick={handleOpenCreate}
                className="px-5 py-2.5 bg-black text-white text-xs font-bold uppercase tracking-wider rounded-full hover:bg-zinc-800"
              >
                Tạo Bảng Size Đầu Tiên
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead className="bg-zinc-50/80 border-b border-zinc-200/80 text-[11px] font-black uppercase tracking-wider text-zinc-500">
                  <tr>
                    <th className="px-6 py-4">Thương hiệu</th>
                    <th className="px-6 py-4">Phân loại Ngành hàng</th>
                    <th className="px-6 py-4">Đối tượng</th>
                    <th className="px-6 py-4">Số lượng Kích cỡ CSDL</th>
                    <th className="px-6 py-4 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 text-sm">
                  {list.map((item) => (
                    <tr key={item.id} className="hover:bg-zinc-50/50 transition-colors">
                      <td className="px-6 py-4 font-black text-zinc-900">{item.brand}</td>
                      <td className="px-6 py-4">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-zinc-100 text-zinc-800 capitalize">
                          {item.category === 'apparel' && (
                            <Shirt className="w-3.5 h-3.5 text-blue-600" />
                          )}
                          {item.category === 'shoes' && (
                            <Footprints className="w-3.5 h-3.5 text-amber-600" />
                          )}
                          {(item.category === 'hats' || item.category === 'accessories') && (
                            <HardHat className="w-3.5 h-3.5 text-emerald-600" />
                          )}
                          {item.category}
                        </span>
                      </td>
                      <td className="px-6 py-4 uppercase font-bold text-xs text-zinc-600">
                        {item.gender}
                      </td>
                      <td className="px-6 py-4 font-medium text-zinc-600">
                        {Array.isArray(item.chartData) ? item.chartData.length : 0} dòng size
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex flex-col items-end gap-1.5">
                          {/* Row 1: History / Audit Log */}
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => {
                                setAuditTarget({
                                  id: item.id,
                                  name: `${item.brand} - ${item.category} (${item.gender})`,
                                });
                                setAuditOpen(true);
                              }}
                              className="p-2 bg-indigo-50 text-indigo-600 border border-indigo-100 rounded-xl hover:bg-indigo-100 hover:text-indigo-700 transition-all shadow-xs"
                              title={isEn ? 'History / Audit Log' : 'Lịch sử thao tác'}
                            >
                              <History className="w-4 h-4" />
                            </button>
                          </div>

                          {/* Row 2: Edit, Delete */}
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => handleOpenEdit(item)}
                              className="p-2 bg-blue-50 text-blue-600 border border-blue-100 rounded-xl hover:bg-blue-100 hover:text-blue-700 transition-all shadow-xs"
                              title={isEn ? 'Edit' : 'Chỉnh sửa'}
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDelete(item.id)}
                              className="p-2 bg-red-50 text-red-600 border border-red-100 rounded-xl hover:bg-red-100 hover:text-red-700 transition-all shadow-xs"
                              title={isEn ? 'Delete' : 'Xóa'}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Modal Thêm/Sửa Bảng Size */}
        {showModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm overflow-y-auto">
            <div className="bg-white rounded-3xl w-full max-w-4xl p-8 space-y-6 shadow-2xl border border-zinc-200 animate-in fade-in zoom-in duration-200 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between border-b pb-4">
                <h2 className="text-xl font-black uppercase text-zinc-900 tracking-tight">
                  {editingItem ? 'Chỉnh Sửa Bảng Size Trong CSDL' : 'Tạo Bảng Size Mới Trong CSDL'}
                </h2>
                <button
                  onClick={() => setShowModal(false)}
                  className="p-2 hover:bg-zinc-100 rounded-full"
                >
                  <X className="w-5 h-5 text-zinc-500" />
                </button>
              </div>

              <form onSubmit={handleSave} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-zinc-700 mb-1.5">
                      Thương hiệu *
                    </label>
                    <input
                      type="text"
                      value={brand}
                      onChange={(e) => setBrand(e.target.value)}
                      required
                      className="w-full px-4 py-2.5 bg-zinc-50 border border-zinc-200 rounded-xl text-sm font-bold focus:bg-white focus:ring-2 focus:ring-black"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-zinc-700 mb-1.5">
                      Ngành hàng (Category) *
                    </label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value as any)}
                      className="w-full px-4 py-2.5 bg-zinc-50 border border-zinc-200 rounded-xl text-sm font-bold focus:bg-white focus:ring-2 focus:ring-black"
                    >
                      <option value="shoes">Giày Dép (Shoes)</option>
                      <option value="apparel">Quần Áo (Apparel)</option>
                      <option value="hats">Mũ Nón (Hats & Caps)</option>
                      <option value="accessories">Phụ Kiện (Accessories)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-zinc-700 mb-1.5">
                      Đối tượng / Giới tính *
                    </label>
                    <select
                      value={gender}
                      onChange={(e) => setGender(e.target.value as any)}
                      className="w-full px-4 py-2.5 bg-zinc-50 border border-zinc-200 rounded-xl text-sm font-bold focus:bg-white focus:ring-2 focus:ring-black"
                    >
                      <option value="unisex">Unisex (Chung)</option>
                      <option value="men">Nam (Men)</option>
                      <option value="women">Nữ (Women)</option>
                      <option value="kids">Trẻ em (Kids)</option>
                    </select>
                  </div>
                </div>

                {/* Dynamic Matrix Rows Editor */}
                <div className="p-6 bg-zinc-50/80 rounded-2xl border border-zinc-200 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-black uppercase tracking-wider text-zinc-900">
                      Ma Trận Thông Số Chi Tiết (Custom Size Matrix)
                    </h3>
                    <button
                      type="button"
                      onClick={() => {
                        if (category === 'apparel') {
                          setApparelRows([
                            ...apparelRows,
                            { size: '', height: '', weight: '', chest: '', waist: '' },
                          ]);
                        } else if (category === 'hats' || category === 'accessories') {
                          setHatRows([...hatRows, { size: '', headCircumference: '', fit: '' }]);
                        } else {
                          setShoeRows([...shoeRows, { eu: '', us: '', uk: '', cm: '' }]);
                        }
                      }}
                      className="text-xs font-bold uppercase text-black hover:underline"
                    >
                      + Thêm dòng size
                    </button>
                  </div>

                  {/* 1. Shoes Table Editor */}
                  {category === 'shoes' && (
                    <div className="space-y-2">
                      {shoeRows.map((row, idx) => (
                        <div key={idx} className="flex gap-2 items-center">
                          <input
                            type="text"
                            placeholder="EU (vd: 40)"
                            value={row.eu}
                            onChange={(e) => {
                              const copy = [...shoeRows];
                              copy[idx].eu = e.target.value;
                              setShoeRows(copy);
                            }}
                            className="flex-1 px-3 py-2 bg-white border border-zinc-200 rounded-xl text-xs font-bold"
                          />
                          <input
                            type="text"
                            placeholder="US (vd: 7)"
                            value={row.us}
                            onChange={(e) => {
                              const copy = [...shoeRows];
                              copy[idx].us = e.target.value;
                              setShoeRows(copy);
                            }}
                            className="flex-1 px-3 py-2 bg-white border border-zinc-200 rounded-xl text-xs font-medium"
                          />
                          <input
                            type="text"
                            placeholder="UK (vd: 6.5)"
                            value={row.uk}
                            onChange={(e) => {
                              const copy = [...shoeRows];
                              copy[idx].uk = e.target.value;
                              setShoeRows(copy);
                            }}
                            className="flex-1 px-3 py-2 bg-white border border-zinc-200 rounded-xl text-xs font-medium"
                          />
                          <input
                            type="text"
                            placeholder="CM (vd: 25)"
                            value={row.cm}
                            onChange={(e) => {
                              const copy = [...shoeRows];
                              copy[idx].cm = e.target.value;
                              setShoeRows(copy);
                            }}
                            className="flex-1 px-3 py-2 bg-white border border-zinc-200 rounded-xl text-xs font-medium"
                          />
                          <button
                            type="button"
                            onClick={() => setShoeRows(shoeRows.filter((_, i) => i !== idx))}
                            className="p-2 text-rose-500 hover:bg-rose-50 rounded-xl"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* 2. Apparel Table Editor */}
                  {category === 'apparel' && (
                    <div className="space-y-2">
                      {apparelRows.map((row, idx) => (
                        <div key={idx} className="flex gap-2 items-center">
                          <input
                            type="text"
                            placeholder="Size (vd: M)"
                            value={row.size}
                            onChange={(e) => {
                              const copy = [...apparelRows];
                              copy[idx].size = e.target.value;
                              setApparelRows(copy);
                            }}
                            className="w-24 px-3 py-2 bg-white border border-zinc-200 rounded-xl text-xs font-bold"
                          />
                          <input
                            type="text"
                            placeholder="Chiều cao (vd: 168 - 178 cm)"
                            value={row.height}
                            onChange={(e) => {
                              const copy = [...apparelRows];
                              copy[idx].height = e.target.value;
                              setApparelRows(copy);
                            }}
                            className="flex-1 px-3 py-2 bg-white border border-zinc-200 rounded-xl text-xs font-medium"
                          />
                          <input
                            type="text"
                            placeholder="Cân nặng (vd: 65 - 75 kg)"
                            value={row.weight}
                            onChange={(e) => {
                              const copy = [...apparelRows];
                              copy[idx].weight = e.target.value;
                              setApparelRows(copy);
                            }}
                            className="flex-1 px-3 py-2 bg-white border border-zinc-200 rounded-xl text-xs font-medium"
                          />
                          <input
                            type="text"
                            placeholder="Vòng ngực (vd: 96 - 104 cm)"
                            value={row.chest}
                            onChange={(e) => {
                              const copy = [...apparelRows];
                              copy[idx].chest = e.target.value;
                              setApparelRows(copy);
                            }}
                            className="flex-1 px-3 py-2 bg-white border border-zinc-200 rounded-xl text-xs font-medium"
                          />
                          <input
                            type="text"
                            placeholder="Vòng eo (vd: 81 - 89 cm)"
                            value={row.waist}
                            onChange={(e) => {
                              const copy = [...apparelRows];
                              copy[idx].waist = e.target.value;
                              setApparelRows(copy);
                            }}
                            className="flex-1 px-3 py-2 bg-white border border-zinc-200 rounded-xl text-xs font-medium"
                          />
                          <button
                            type="button"
                            onClick={() => setApparelRows(apparelRows.filter((_, i) => i !== idx))}
                            className="p-2 text-rose-500 hover:bg-rose-50 rounded-xl"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* 3. Hats & Accessories Table Editor */}
                  {(category === 'hats' || category === 'accessories') && (
                    <div className="space-y-2">
                      {hatRows.map((row, idx) => (
                        <div key={idx} className="flex gap-2 items-center">
                          <input
                            type="text"
                            placeholder="Size (vd: S/M)"
                            value={row.size}
                            onChange={(e) => {
                              const copy = [...hatRows];
                              copy[idx].size = e.target.value;
                              setHatRows(copy);
                            }}
                            className="w-32 px-3 py-2 bg-white border border-zinc-200 rounded-xl text-xs font-bold"
                          />
                          <input
                            type="text"
                            placeholder="Chu vi vòng đầu (vd: 54 - 57 cm)"
                            value={row.headCircumference}
                            onChange={(e) => {
                              const copy = [...hatRows];
                              copy[idx].headCircumference = e.target.value;
                              setHatRows(copy);
                            }}
                            className="flex-1 px-3 py-2 bg-white border border-zinc-200 rounded-xl text-xs font-medium"
                          />
                          <input
                            type="text"
                            placeholder="Mô tả vừa vặn (vd: Đầu nhỏ/Trung bình)"
                            value={row.fit}
                            onChange={(e) => {
                              const copy = [...hatRows];
                              copy[idx].fit = e.target.value;
                              setHatRows(copy);
                            }}
                            className="flex-1 px-3 py-2 bg-white border border-zinc-200 rounded-xl text-xs font-medium"
                          />
                          <button
                            type="button"
                            onClick={() => setHatRows(hatRows.filter((_, i) => i !== idx))}
                            className="p-2 text-rose-500 hover:bg-rose-50 rounded-xl"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex justify-end gap-3 pt-4 border-t">
                  <button
                    type="button"
                    onClick={() => setShowModal(false)}
                    className="px-6 py-2.5 bg-zinc-100 text-zinc-700 text-xs font-bold uppercase rounded-full hover:bg-zinc-200"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    className="px-8 py-2.5 bg-black text-white text-xs font-black uppercase tracking-wider rounded-full hover:bg-zinc-800 shadow-md"
                  >
                    Lưu Bảng Size Vào CSDL
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
        {/* Audit Log Modal */}
        <AuditLogModal
          isOpen={auditOpen}
          onClose={() => setAuditOpen(false)}
          entityType="size_charts"
          entityId={auditTarget.id}
          title={auditTarget.name}
        />
      </div>
    </AdminLayout>
  );
}
