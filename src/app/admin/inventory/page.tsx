'use client';

import { useEffect, useState } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import {
  History,
  Eye,
  Package,
  Warehouse,
  Search,
  Plus,
  Edit,
  Check,
  X,
  CheckSquare,
  Square,
  ArrowLeftRight,
  Trash2,
  Truck,
  Globe,
} from 'lucide-react';
import Link from 'next/link';
import { toast } from 'react-hot-toast';
import { HasPermission } from '@/contexts/AdminAuthContext';
import AuditLogModal from '@/components/admin/AuditLogModal';
import TableSkeleton from '@/components/admin/TableSkeleton';

interface InventoryItem {
  id: number;
  product_id: number;
  product_name: string;
  product_sku: string;
  product_slug: string;
  variant_id: number;
  variant_size?: string;
  variant_color?: string;
  quantity: number;
  reserved: number;
  warehouse_name: string;
  warehouse_id: number;
}

export default function InventoryPage() {
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  // ... (keep state as is)
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editQuantity, setEditQuantity] = useState(0);
  const [editReason, setEditReason] = useState('adjustment');
  const [editNotes, setEditNotes] = useState('');
  const [updating, setUpdating] = useState(false);

  // Audit Log State
  const [logModal, setLogModal] = useState<{
    isOpen: boolean;
    inventoryId: number | null;
    itemName: string;
  }>({
    isOpen: false,
    inventoryId: null,
    itemName: '',
  });

  const openLogs = (id: number, name: string) => {
    setLogModal({ isOpen: true, inventoryId: id, itemName: name });
  };

  // Add inventory modal state
  const [showAddModal, setShowAddModal] = useState(false);
  const [products, setProducts] = useState<any[]>([]);
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [newInventory, setNewInventory] = useState({
    product_id: '',
    warehouse_id: '',
    size: '',
    color: '',
    quantity: 0,
  });
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    fetchInventory();
  }, [page, search]);

  useEffect(() => {
    if (showAddModal) {
      fetchProducts();
      fetchWarehouses();
    }
  }, [showAddModal]);

  const fetchWarehouses = async () => {
    try {
      const response = await fetch('/api/admin/warehouses');
      const data = await response.json();
      if (data.success) {
        setWarehouses(data.data);
        if (data.data.length > 0 && !newInventory.warehouse_id) {
          setNewInventory((prev) => ({ ...prev, warehouse_id: data.data[0].id.toString() }));
        }
      }
    } catch (error) {
      console.error('Error fetching warehouses:', error);
    }
  };

  const fetchInventory = async () => {
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '20',
      });
      if (search) params.append('search', search);

      const response = await fetch(`/api/admin/inventory?${params}`);
      const data = await response.json();

      if (data.success) {
        setInventory(data.data);
        setTotalPages(data.pagination?.totalPages || 1);
        setTotal(data.pagination?.total || 0);
      }
    } catch (error) {
      console.error('Error fetching inventory:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchProducts = async () => {
    try {
      const response = await fetch('/api/admin/products?limit=100');
      const data = await response.json();
      if (data.success) {
        setProducts(data.data);
      }
    } catch (error) {
      console.error('Error fetching products:', error);
    }
  };

  const handleUpdateQuantity = async (id: number) => {
    try {
      setUpdating(true);
      const diff = editQuantity - (inventory.find((i) => i.id === id)?.quantity || 0);

      const response = await fetch(`/api/admin/inventory`, {
        // Use POST for adjustments too if it supports reason
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          inventory_id: id, // Need to handle this in POST or creating a new PATCH endpoint
          quantity: diff,
          reason: editReason,
          notes: editNotes,
          mode: 'adjust', // Signal this is an adjustment
        }),
      });

      if (response.ok) {
        setEditingId(null);
        setEditNotes('');
        toast.success('Cập nhật tồn kho thành công');
        fetchInventory();
      } else {
        const err = await response.json();
        toast.error(err.message || 'Lỗi khi cập nhật');
      }
    } catch (error) {
      console.error('Error updating inventory:', error);
      toast.error('Có lỗi xảy ra');
    } finally {
      setUpdating(false);
    }
  };

  const handleAddInventory = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdding(true);
    try {
      const response = await fetch('/api/admin/inventory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newInventory),
      });

      if (response.ok) {
        toast.success('Đã khởi tạo tồn kho mới!');
        setShowAddModal(false);
        setNewInventory({ product_id: '', warehouse_id: '', size: '', color: '', quantity: 0 });
        fetchInventory();
      } else {
        const errorData = await response.json();
        toast.error(errorData.message || 'Lỗi khi thêm kho');
      }
    } catch (error) {
      console.error('Error adding inventory:', error);
      toast.error('Có lỗi xảy ra');
    } finally {
      setAdding(false);
    }
  };

  const handleBulkAction = async (action: string) => {
    if (
      !confirm(`Bạn có chắc chắn muốn thực hiện ${action} cho ${selectedIds.length} mục đã chọn?`)
    )
      return;

    try {
      const response = await fetch('/api/admin/inventory/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: selectedIds, action }),
      });

      if (response.ok) {
        toast.success('Thao tác thành công');
        setSelectedIds([]);
        fetchInventory();
      } else {
        toast.error('Có lỗi xảy ra');
      }
    } catch (error) {
      toast.error('Lỗi kết nối');
    }
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === inventory.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(inventory.map((i) => i.id));
    }
  };

  const toggleSelect = (id: number) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]));
  };

  const getStockStatus = (quantity: number) => {
    if (quantity <= 0) {
      return (
        <span className="px-3 py-1 text-[10px] font-bold bg-red-50 text-red-700 border border-red-200 rounded-lg uppercase tracking-wider">
          Hết hàng
        </span>
      );
    } else if (quantity <= 10) {
      return (
        <span className="px-3 py-1 text-[10px] font-bold bg-yellow-50 text-yellow-700 border border-yellow-200 rounded-lg uppercase tracking-wider">
          Cần nhập
        </span>
      );
    } else {
      return (
        <span className="px-3 py-1 text-[10px] font-bold bg-green-50 text-green-700 border border-green-200 rounded-lg uppercase tracking-wider">
          Có sẵn
        </span>
      );
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex justify-between items-end">
          <div>
            <h1 className="text-3xl font-bold text-zinc-900">Quản lý Kho hàng</h1>
            <p className="mt-1 text-sm text-zinc-500">Theo dõi và cập nhật số lượng sản phẩm</p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/admin/inventory/logs"
              className="flex items-center gap-2 px-5 py-3 bg-white border border-zinc-200 text-zinc-900 rounded-xl hover:bg-zinc-50 transition-all font-bold shadow-sm"
            >
              <History className="w-5 h-5" />
              <span>Xem nhật ký</span>
            </Link>
            <HasPermission do="write:inventory">
              <button
                onClick={() => setShowAddModal(true)}
                className="flex items-center gap-2 px-6 py-3 bg-black text-white rounded-xl hover:bg-zinc-800 transition-all font-bold shadow-lg shadow-zinc-200"
              >
                <Plus className="w-5 h-5" />
                <span>Nhập kho mới</span>
              </button>
            </HasPermission>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-zinc-100 p-6">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Tìm kiếm sản phẩm, SKU, size..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="w-full pl-12 pr-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-black outline-none transition-all"
            />
          </div>
        </div>

        {/* Bulk Action Bar */}
        {selectedIds.length > 0 && (
          <div className="sticky top-4 z-40 bg-zinc-900 text-white p-4 rounded-2xl shadow-2xl flex items-center justify-between animate-in fade-in slide-in-from-top-4 duration-300">
            <div className="flex items-center gap-4">
              <span className="bg-zinc-800 px-3 py-1 rounded-lg text-sm font-bold text-indigo-400">
                {selectedIds.length} mục đã chọn
              </span>
              <div className="h-4 w-px bg-zinc-700" />
              <button
                onClick={() => handleBulkAction('delete')}
                className="text-sm font-bold hover:text-red-400 transition-colors flex items-center gap-2"
              >
                <X className="w-4 h-4" /> Xóa hàng loạt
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

        {/* Bảng */}
        <div className="bg-white rounded-3xl shadow-sm border border-zinc-100 overflow-x-auto">
          {loading ? (
            <TableSkeleton columns={8} rows={5} />
          ) : (
            <div>
              <table className="min-w-full divide-y divide-zinc-100">
                <thead className="bg-zinc-50/50">
                  <tr>
                    <th className="w-12 px-6 py-4">
                      <button
                        onClick={toggleSelectAll}
                        className="text-zinc-400 hover:text-zinc-900 transition-colors"
                      >
                        {selectedIds.length === inventory.length && inventory.length > 0 ? (
                          <CheckSquare className="w-5 h-5 text-zinc-600" />
                        ) : (
                          <Square className="w-5 h-5" />
                        )}
                      </button>
                    </th>
                    <th className="px-6 py-4 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                      Kho hàng
                    </th>
                    <th className="px-6 py-4 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                      Sản phẩm
                    </th>
                    <th className="px-6 py-4 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                      SKU
                    </th>
                    <th className="px-6 py-4 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                      Biến thể
                    </th>
                    <th className="px-6 py-4 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                      Tồn kho
                    </th>
                    <th className="px-6 py-4 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                      Đặt trước
                    </th>
                    <th className="px-6 py-4 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                      Trạng thái
                    </th>
                    <th className="px-6 py-4 text-right text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                      Hành động
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {inventory.map((item) => (
                    <tr
                      key={item.id}
                      className="hover:bg-zinc-50/50 transition-colors border-b last:border-0 border-zinc-100"
                    >
                      <td className="px-6 py-4 w-12">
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
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="text-sm font-bold text-blue-600 bg-blue-50 px-2 py-1 rounded-lg">
                          {item.warehouse_name || 'Hà Nội'}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div
                          className="text-sm font-bold text-zinc-900 max-w-[200px] truncate"
                          title={item.product_name}
                        >
                          {item.product_name}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-zinc-500 font-mono">
                        {item.product_sku}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-zinc-500">
                        {item.variant_size && (
                          <span className="bg-zinc-100 px-2 py-0.5 rounded text-[10px] font-bold uppercase mr-1">
                            {item.variant_size}
                          </span>
                        )}
                        {item.variant_color && (
                          <span className="bg-zinc-100 px-2 py-0.5 rounded text-[10px] font-bold uppercase">
                            {item.variant_color}
                          </span>
                        )}
                        {!item.variant_size && !item.variant_color && '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {editingId === item.id ? (
                          <input
                            type="number"
                            value={editQuantity}
                            onChange={(e) => setEditQuantity(parseInt(e.target.value))}
                            className="w-20 px-3 py-1.5 bg-white border border-zinc-200 rounded-lg text-sm font-bold focus:ring-1 focus:ring-black outline-none"
                            autoFocus
                          />
                        ) : (
                          <span className="text-sm font-bold text-zinc-900">{item.quantity}</span>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-zinc-500">
                        {item.reserved}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {getStockStatus(item.quantity)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm">
                        {editingId === item.id ? (
                          <div className="flex flex-col gap-2 p-3 bg-zinc-50 rounded-xl border border-zinc-100 mt-2 min-w-[280px] shadow-sm">
                            <div className="flex items-center gap-2">
                              <select
                                value={editReason}
                                onChange={(e) => setEditReason(e.target.value)}
                                className="flex-1 px-3 py-1.5 bg-white border border-zinc-200 rounded-lg text-[11px] font-bold uppercase tracking-wider outline-none"
                              >
                                <option value="adjustment">Điều chỉnh khác</option>
                                <option value="restock">Nhập thêm hàng</option>
                                <option value="return">Khách trả hàng</option>
                                <option value="correction">Sửa lỗi kiểm kho</option>
                              </select>
                            </div>
                            <input
                              type="text"
                              placeholder="Ghi chú lý do..."
                              value={editNotes}
                              onChange={(e) => setEditNotes(e.target.value)}
                              className="w-full px-3 py-1.5 bg-white border border-zinc-200 rounded-lg text-xs outline-none"
                            />
                            <div className="flex justify-end gap-1 mt-1">
                              <button
                                onClick={() => handleUpdateQuantity(item.id)}
                                disabled={updating}
                                className="p-2 hover:bg-emerald-50 rounded-lg text-emerald-600 transition-colors disabled:opacity-50"
                                title="Lưu thay đổi"
                              >
                                {updating ? (
                                  <span className="animate-spin text-xs font-bold">...</span>
                                ) : (
                                  <Check className="w-4 h-4" />
                                )}
                              </button>
                              <button
                                onClick={() => setEditingId(null)}
                                className="p-2 hover:bg-zinc-100 rounded-lg text-zinc-600 transition-colors"
                                title="Hủy bỏ"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex flex-col items-end gap-2">
                            {/* Row 1: History, Quick Edit, Transfer */}
                            <div className="flex items-center justify-end gap-2">
                              <HasPermission do="view:audit_logs">
                                <button
                                  onClick={() =>
                                    openLogs(
                                      item.id,
                                      `${item.product_name} (${item.variant_size || 'N/A'})`
                                    )
                                  }
                                  className="p-2 bg-zinc-50 text-zinc-500 border border-zinc-100 rounded-lg hover:bg-zinc-200 transition-colors"
                                  title="Lịch sử"
                                >
                                  <History className="w-4 h-4" />
                                </button>
                              </HasPermission>

                              <button
                                onClick={() => {
                                  setEditingId(item.id);
                                  setEditQuantity(item.quantity);
                                }}
                                className="p-2 bg-zinc-50 text-zinc-500 border border-zinc-100 rounded-lg hover:bg-zinc-200 transition-colors"
                                title="Chỉnh sửa nhanh"
                              >
                                <Edit className="w-4 h-4" />
                              </button>

                              <button
                                className="p-2 bg-zinc-50 text-zinc-500 border border-zinc-100 rounded-lg hover:bg-zinc-200 transition-colors"
                                title="Chuyển kho"
                              >
                                <Truck className="w-4 h-4" />
                              </button>
                            </div>

                            {/* Row 2: View, Delete, Restock */}
                            <div className="flex items-center justify-end gap-2">
                              <a
                                href={`/product/${item.product_slug}`}
                                target="_blank"
                                className="p-2 bg-zinc-50 text-zinc-500 border border-zinc-100 rounded-lg hover:bg-zinc-200 transition-colors"
                                title="Xem trên Web"
                              >
                                <Globe className="w-4 h-4" />
                              </a>

                              <button
                                className="p-2 bg-red-50 text-red-500 border border-red-100 rounded-lg hover:bg-red-100 transition-colors"
                                title="Xóa"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>

                              <button
                                className="p-2 bg-emerald-50 text-emerald-600 border border-emerald-100 rounded-lg hover:bg-emerald-100 transition-colors"
                                title="Nhập hàng"
                              >
                                <Package className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                  {inventory.length === 0 && !loading && (
                    <tr>
                      <td colSpan={8} className="px-6 py-20 text-center text-zinc-500">
                        <Package className="w-12 h-12 mx-auto text-zinc-200 mb-4" />
                        Không tìm thấy dữ liệu tồn kho.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex justify-center gap-2">
            <button
              onClick={() => setPage(Math.max(1, page - 1))}
              disabled={page === 1}
              className="px-4 py-2 border border-zinc-200 rounded-lg disabled:opacity-50"
            >
              Trước
            </button>
            <span className="px-4 py-2">
              Trang {page} / {totalPages}
            </span>
            <button
              onClick={() => setPage(Math.min(totalPages, page + 1))}
              disabled={page === totalPages}
              className="px-4 py-2 border border-zinc-200 rounded-lg disabled:opacity-50"
            >
              Sau
            </button>
          </div>
        )}

        {/* Add Inventory Modal */}
        {showAddModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-md overflow-hidden">
              <div className="px-6 py-4 border-b border-zinc-200 flex justify-between items-center">
                <h3 className="text-xl font-bold text-zinc-900">Thêm tồn kho mới</h3>
                <button
                  onClick={() => setShowAddModal(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>
              <form onSubmit={handleAddInventory} className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-zinc-700 mb-1">
                    Chi nhánh / Kho hàng *
                  </label>
                  <select
                    required
                    value={newInventory.warehouse_id}
                    onChange={(e) =>
                      setNewInventory({ ...newInventory, warehouse_id: e.target.value })
                    }
                    className="w-full px-4 py-2 border border-zinc-200 rounded-lg focus:ring-2 focus:ring-black outline-none"
                  >
                    <option value="">Chọn kho hàng...</option>
                    {warehouses.map((w) => (
                      <option key={w.id} value={w.id.toString()}>
                        {w.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-700 mb-1">Sản phẩm *</label>
                  <select
                    required
                    value={newInventory.product_id}
                    onChange={(e) =>
                      setNewInventory({ ...newInventory, product_id: e.target.value })
                    }
                    className="w-full px-4 py-2 border border-zinc-200 rounded-lg focus:ring-2 focus:ring-black outline-none"
                  >
                    <option value="">Chọn sản phẩm...</option>
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.sku})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">Size *</label>
                    <input
                      type="text"
                      required
                      placeholder="VD: 42, M, ..."
                      value={newInventory.size}
                      onChange={(e) => setNewInventory({ ...newInventory, size: e.target.value })}
                      className="w-full px-4 py-2 border border-zinc-200 rounded-lg focus:ring-2 focus:ring-black outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">Màu sắc</label>
                    <input
                      type="text"
                      placeholder="Trắng, Đen..."
                      value={newInventory.color}
                      onChange={(e) => setNewInventory({ ...newInventory, color: e.target.value })}
                      className="w-full px-4 py-2 border border-zinc-200 rounded-lg focus:ring-2 focus:ring-black outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-700 mb-1">
                    Số lượng tồn kho *
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={newInventory.quantity}
                    onChange={(e) =>
                      setNewInventory({ ...newInventory, quantity: parseInt(e.target.value) })
                    }
                    className="w-full px-4 py-2 border border-zinc-200 rounded-lg focus:ring-2 focus:ring-black outline-none"
                  />
                </div>
                <div className="pt-4 flex gap-3">
                  <button
                    type="submit"
                    disabled={adding}
                    className="flex-1 bg-black text-white py-2 rounded-lg hover:bg-gray-800 transition-colors disabled:bg-gray-400"
                  >
                    {adding ? 'Đang thêm...' : 'Xác nhận'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="flex-1 border border-zinc-200 py-2 rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    Hủy
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>

      <AuditLogModal
        isOpen={logModal.isOpen}
        onClose={() => setLogModal({ ...logModal, isOpen: false })}
        entityType="inventory"
        entityId={logModal.inventoryId || ''}
        title={`Kho hàng: ${logModal.itemName}`}
      />
    </AdminLayout>
  );
}
