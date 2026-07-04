'use client';

import { useEffect, useState } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import { Trash2, RefreshCcw, CheckSquare, Square, X, Search, Filter } from 'lucide-react';
import { toast } from 'react-hot-toast';
import TableSkeleton from '@/components/admin/TableSkeleton';

export default function TrashPage() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [type, setType] = useState('categories');
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  useEffect(() => {
    fetchTrash();
  }, [type]);

  const fetchTrash = async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/admin/trash?type=${type}`);
      const data = await response.json();
      if (data.success) {
        setItems(data.data);
      }
    } catch (error) {
      toast.error('Lỗi khi tải thùng rác');
    } finally {
      setLoading(false);
    }
  };

  const handleBulkAction = async (action: string) => {
    if (
      !confirm(
        `Bạn có chắc chắn muốn ${action === 'restore' ? 'khôi phục' : 'xóa vĩnh viễn'} ${selectedIds.length} mục đã chọn?`
      )
    )
      return;

    try {
      let endpoint = `/api/admin/${type}/bulk`;
      if (type === 'products') {
        endpoint = `/api/admin/products/bulk/actions`;
      }
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: selectedIds, action }),
      });

      if (response.ok) {
        toast.success('Thao tác thành công');
        setSelectedIds([]);
        fetchTrash();
      } else {
        toast.error('Có lỗi xảy ra');
      }
    } catch (error) {
      toast.error('Lỗi kết nối');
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
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]));
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="bg-gradient-to-r from-zinc-900 to-zinc-800 rounded-3xl p-8 text-white shadow-2xl relative overflow-hidden">
          <div className="relative z-10">
            <h1 className="text-4xl font-black tracking-tight flex items-center gap-3">
              <Trash2 className="w-10 h-10 text-zinc-400" />
              Thùng rác
            </h1>
            <p className="mt-2 text-zinc-400 font-medium max-w-xl">
              Nơi lưu trữ các mục đã xóa tạm thời. Bạn có thể khôi phục hoặc xóa vĩnh viễn chúng.
            </p>
          </div>
          <div className="absolute top-0 right-0 w-64 h-64 bg-zinc-500/10 rounded-full blur-3xl -mr-32 -mt-32" />
        </div>

        {/* Filters */}
        <div className="bg-white rounded-2xl shadow-sm border border-zinc-100 p-6 flex items-center gap-4">
          <Filter className="w-5 h-5 text-zinc-400" />
          <span className="text-sm font-bold text-zinc-700 uppercase tracking-wider">
            Loại mục:
          </span>
          <select
            value={type}
            onChange={(e) => setType(e.target.value)}
            className="px-6 py-2 bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-black outline-none transition-all font-bold"
          >
            <option value="categories">Danh mục</option>
            <option value="products">Sản phẩm</option>
            <option value="users">Người dùng</option>
            <option value="staff">Nhân viên</option>
            <option value="promo-codes">Mã giảm giá (Coupon)</option>
            <option value="vouchers">Vouchers cá nhân</option>
            <option value="flash-sales">Flash Sales</option>
            <option value="gift-cards">Thẻ quà tặng</option>
          </select>
        </div>

        {/* Bulk Actions */}
        {selectedIds.length > 0 && (
          <div className="sticky top-4 z-40 bg-zinc-900 text-white p-4 rounded-2xl shadow-2xl flex items-center justify-between animate-in fade-in slide-in-from-top-4 duration-300">
            <div className="flex items-center gap-4">
              <span className="bg-zinc-800 px-3 py-1 rounded-lg text-sm font-bold text-zinc-400">
                {selectedIds.length} mục đã chọn
              </span>
              <div className="h-4 w-px bg-zinc-700" />
              <button
                onClick={() => handleBulkAction('restore')}
                className="text-sm font-bold hover:text-zinc-400 transition-colors flex items-center gap-2"
              >
                <RefreshCcw className="w-4 h-4" /> Khôi phục
              </button>
              {/* Add hard delete if needed */}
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
        <div className="bg-white rounded-2xl shadow-sm border border-zinc-100 overflow-hidden">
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
                    Tên
                  </th>
                  <th className="px-6 py-4 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                    Ngày xóa
                  </th>
                  <th className="px-6 py-4 text-right text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                    Hành động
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
                        ? new Date(item.deleted_at || item.deletedAt).toLocaleString()
                        : 'N/A'}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        onClick={() => {
                          setSelectedIds([item.id]);
                          handleBulkAction('restore');
                        }}
                        className="p-2 hover:bg-zinc-50 text-zinc-600 rounded-lg transition-colors"
                        title="Khôi phục"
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
                      <p className="text-zinc-400 font-medium">Thùng rác trống</p>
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
