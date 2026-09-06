'use client';

import { useEffect, useState } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import {
  Trash2,
  RefreshCcw,
  CheckSquare,
  Square,
  X,
  Search,
  Filter,
  RefreshCw,
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import { formatDateTime } from '@/lib/utils/date-utils';
import TableSkeleton from '@/components/admin/TableSkeleton';
import { useLanguage } from '@/contexts/LanguageContext';

export default function TrashPage() {
  const { language } = useLanguage();
  const isEn = language === 'en';

  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [type, setType] = useState('categories');
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  useEffect(() => {
    fetchTrash();
  }, [type]);

  const fetchTrash = async () => {
    setLoading(true);
    setRefreshing(true);
    try {
      const response = await fetch(`/api/admin/trash?type=${type}`, { cache: 'no-store' });
      const data = await response.json();
      if (data.success) {
        setItems(data.data);
      }
    } catch (error) {
      toast.error(isEn ? 'Failed to load recycle bin' : 'Lỗi khi tải thùng rác');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleBulkAction = async (action: string) => {
    const confirmMessage = isEn
      ? `Are you sure you want to ${action === 'restore' ? 'restore' : 'permanently delete'} the ${selectedIds.length} selected items?`
      : `Bạn có chắc chắn muốn ${action === 'restore' ? 'khôi phục' : 'xóa vĩnh viễn'} ${selectedIds.length} mục đã chọn?`;

    if (!confirm(confirmMessage)) return;

    try {
      const response = await fetch('/api/admin/trash/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: selectedIds, type, action }),
      });

      if (response.ok) {
        toast.success(isEn ? 'Action completed successfully' : 'Thao tác thành công');
        setSelectedIds([]);
        fetchTrash();
      } else {
        toast.error(isEn ? 'An error occurred' : 'Có lỗi xảy ra');
      }
    } catch (error) {
      console.error(error);
      toast.error(isEn ? 'An error occurred' : 'Có lỗi xảy ra');
    }
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === items.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(items.map((item) => item.id));
    }
  };

  const toggleSelect = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <AdminLayout>
      <div className="max-w-6xl mx-auto p-4 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 bg-white p-6 rounded-3xl border border-zinc-100 shadow-xs">
          <div>
            <h1 className="text-3xl font-black text-zinc-900 flex items-center gap-2">
              <Trash2 className="w-8 h-8 text-zinc-800" />
              {isEn ? 'Thùng rác (Recycle Bin)' : 'Thùng rác'}
            </h1>
            <p className="text-zinc-500 mt-1 text-sm">
              Nơi lưu trữ các mục đã xóa tạm thời. Bạn có thể khôi phục hoặc xóa vĩnh viễn khỏi hệ
              thống.
            </p>
          </div>

          <div className="flex items-center gap-4">
            <button
              onClick={() => fetchTrash()}
              disabled={refreshing}
              className="flex items-center gap-2 px-4 py-2 bg-zinc-900 hover:bg-zinc-700 text-white rounded-xl transition-all font-semibold text-sm disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
              Làm mới
            </button>
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="px-6 py-2 bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-black outline-none transition-all font-bold"
            >
              <option value="categories">{isEn ? 'Categories' : 'Danh mục'}</option>
              <option value="products">{isEn ? 'Products' : 'Sản phẩm'}</option>
              <option value="users">{isEn ? 'Users' : 'Người dùng'}</option>
              <option value="staff">{isEn ? 'Staff' : 'Nhân viên'}</option>
              <option value="promo-codes">
                {isEn ? 'Promo Codes (Coupons)' : 'Mã giảm giá (Coupon)'}
              </option>
              <option value="vouchers">{isEn ? 'Personal Vouchers' : 'Vouchers cá nhân'}</option>
              <option value="flash-sales">{isEn ? 'Flash Sales' : 'Flash Sales'}</option>
              <option value="gift-cards">{isEn ? 'Gift Cards' : 'Thẻ quà tặng'}</option>
              <option value="news">{isEn ? 'News & Articles' : 'Tin tức & Bài viết'}</option>
              <option value="reviews">{isEn ? 'Product Reviews' : 'Đánh giá sản phẩm'}</option>
              <option value="banners">{isEn ? 'Banners' : 'Banner quảng cáo'}</option>
              <option value="combos">{isEn ? 'Combos' : 'Combos sản phẩm'}</option>
              <option value="faqs">{isEn ? 'FAQs' : 'Hỏi đáp FAQs'}</option>
              <option value="suppliers">{isEn ? 'Suppliers' : 'Nhà cung cấp'}</option>
              <option value="purchase-orders">
                {isEn ? 'Purchase Orders (PO)' : 'Đơn nhập hàng (PO)'}
              </option>
              <option value="careers">{isEn ? 'Careers & Jobs' : 'Tuyển dụng'}</option>
              <option value="stores">{isEn ? 'Stores' : 'Cửa hàng'}</option>
              <option value="warehouses">{isEn ? 'Warehouses' : 'Kho hàng'}</option>
              <option value="brands">{isEn ? 'Brands' : 'Thương hiệu'}</option>
              <option value="pages">{isEn ? 'Static Pages' : 'Trang nội dung tĩnh'}</option>
            </select>
          </div>
        </div>

        {/* Bulk Actions */}
        {selectedIds.length > 0 && (
          <div className="sticky top-4 z-40 bg-zinc-900 text-white p-4 rounded-2xl shadow-2xl flex items-center justify-between animate-in fade-in slide-in-from-top-4 duration-300">
            <div className="flex items-center gap-4">
              <span className="bg-zinc-800 px-3 py-1 rounded-lg text-sm font-bold text-zinc-400">
                {selectedIds.length} {isEn ? 'items selected' : 'mục đã chọn'}
              </span>
              <div className="h-4 w-px bg-zinc-700" />
              <button
                onClick={() => handleBulkAction('restore')}
                className="text-sm font-bold hover:text-zinc-400 transition-colors flex items-center gap-2"
              >
                <RefreshCcw className="w-4 h-4" /> {isEn ? 'Restore' : 'Khôi phục'}
              </button>
            </div>
            <button
              onClick={() => setSelectedIds([])}
              className="text-zinc-400 hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        )}

        {/* Table */}
        <div className="bg-white rounded-2xl shadow-sm border border-zinc-100 overflow-x-auto">
          {loading ? (
            <TableSkeleton columns={4} rows={5} />
          ) : (
            <table className="min-w-full divide-y divide-zinc-100">
              <thead className="bg-zinc-50/50">
                <tr>
                  <th className="w-12 px-6 py-4">
                    <button
                      onClick={toggleSelectAll}
                      className="text-zinc-400 hover:text-zinc-900 transition-colors"
                    >
                      {selectedIds.length === items.length && items.length > 0 ? (
                        <CheckSquare className="w-5 h-5 text-zinc-600" />
                      ) : (
                        <Square className="w-5 h-5" />
                      )}
                    </button>
                  </th>
                  <th className="px-6 py-4 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                    {isEn ? 'Name' : 'Tên'}
                  </th>
                  <th className="px-6 py-4 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                    {isEn ? 'Deleted Date' : 'Ngày xóa'}
                  </th>
                  <th className="px-6 py-4 text-right text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                    {isEn ? 'Actions' : 'Hành động'}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {items.map((item) => (
                  <tr key={item.id} className="hover:bg-zinc-50/50 transition-colors">
                    <td className="px-6 py-4">
                      <button
                        onClick={() => toggleSelect(item.id)}
                        className="text-zinc-300 hover:text-zinc-900 transition-colors"
                      >
                        {selectedIds.includes(item.id) ? (
                          <CheckSquare className="w-5 h-5 text-zinc-600" />
                        ) : (
                          <Square className="w-5 h-5" />
                        )}
                      </button>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm font-bold text-zinc-900">{item.name}</div>
                      <div className="text-xs text-zinc-400 font-mono">ID: {item.id}</div>
                    </td>
                    <td className="px-6 py-4 text-sm text-zinc-500">
                      {item.deleted_at || item.deletedAt
                        ? formatDateTime(item.deleted_at || item.deletedAt)
                        : 'N/A'}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        onClick={() => {
                          setSelectedIds([item.id]);
                          handleBulkAction('restore');
                        }}
                        className="p-2 hover:bg-zinc-50 text-zinc-600 rounded-lg transition-colors"
                        title={isEn ? 'Restore' : 'Khôi phục'}
                      >
                        <RefreshCcw className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
                {items.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-6 py-20 text-center">
                      <Trash2 className="w-16 h-16 mx-auto text-zinc-100 mb-4" />
                      <p className="text-zinc-400 font-medium">
                        {isEn ? 'Recycle bin is empty' : 'Thùng rác trống'}
                      </p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
