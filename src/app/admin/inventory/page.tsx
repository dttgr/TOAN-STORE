'use client';

import { useEffect, useState } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import {
  History,
  Package,
  Warehouse,
  Search,
  Plus,
  Edit,
  Check,
  X,
  CheckSquare,
  Square,
  Trash2,
  Truck,
  Globe,
  Sparkles,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';
import Link from 'next/link';
import { toast } from 'react-hot-toast';
import { HasPermission } from '@/contexts/AdminAuthContext';
import AuditLogModal from '@/components/admin/AuditLogModal';
import TableSkeleton from '@/components/admin/TableSkeleton';
import { useLanguage } from '@/contexts/LanguageContext';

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
  const { t: globalT } = useLanguage();
  const t = globalT.admin.inventory;

  const [inventory, setInventory] = useState<InventoryItem[]>([]);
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

  const [showForecastModal, setShowForecastModal] = useState(false);
  const [forecastData, setForecastData] = useState<any[]>([]);
  const [loadingForecast, setLoadingForecast] = useState(false);

  // Transfer Modal State
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [transferItem, setTransferItem] = useState<InventoryItem | null>(null);
  const [targetWarehouseId, setTargetWarehouseId] = useState<string>('');
  const [transferQuantity, setTransferQuantity] = useState<number>(1);
  const [transferNotes, setTransferNotes] = useState<string>('');
  const [transferring, setTransferring] = useState<boolean>(false);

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
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    fetchInventory();
    fetchWarehouses();
  }, [page, search]);

  useEffect(() => {
    if (showAddModal) {
      fetchProducts();
      fetchWarehouses();
    }
  }, [showAddModal]);

  const fetchWarehouses = async (): Promise<any[]> => {
    try {
      const response = await fetch(`/api/admin/warehouses?t=${Date.now()}`, { cache: 'no-store' });
      const data = await response.json();
      if (data.success && Array.isArray(data.data)) {
        setWarehouses(data.data);
        if (data.data.length > 0 && !newInventory.warehouse_id) {
          setNewInventory((prev) => ({ ...prev, warehouse_id: data.data[0].id.toString() }));
        }
        return data.data;
      }
    } catch (error) {
      console.error('Error fetching warehouses:', error);
    }
    return [];
  };

  const handleOpenTransfer = async (item: InventoryItem) => {
    setTransferItem(item);
    setTransferQuantity(1);
    setTransferNotes('');

    let list = warehouses;
    if (list.length === 0) {
      list = await fetchWarehouses();
    }

    const otherWh = list.find((w) => Number(w.id) !== Number(item.warehouse_id));
    setTargetWarehouseId(otherWh ? String(otherWh.id) : list.length > 0 ? String(list[0].id) : '');
    setShowTransferModal(true);
  };

  const handleConfirmTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!transferItem || !targetWarehouseId) {
      toast.error('Vui lòng chọn kho đích để chuyển');
      return;
    }

    if (transferQuantity <= 0 || transferQuantity > transferItem.quantity) {
      toast.error('Số lượng chuyển phải lớn hơn 0 và không vượt quá tồn kho hiện tại');
      return;
    }

    try {
      setTransferring(true);
      const res = await fetch('/api/admin/inventory/transfers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fromWarehouseId: transferItem.warehouse_id,
          toWarehouseId: Number(targetWarehouseId),
          productVariantId: transferItem.variant_id,
          quantity: transferQuantity,
          notes: transferNotes,
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        toast.success('Đã tạo lệnh điều chuyển kho thành công!');
        setShowTransferModal(false);
        fetchInventory();
      } else {
        toast.error(data.error || data.message || 'Lỗi khi tạo điều chuyển kho');
      }
    } catch {
      toast.error('Lỗi kết nối khi gửi yêu cầu điều chuyển kho');
    } finally {
      setTransferring(false);
    }
  };

  const fetchInventory = async () => {
    try {
      setRefreshing(true);
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '20',
        t: Date.now().toString(),
      });
      if (search) params.append('search', search);

      const response = await fetch(`/api/admin/inventory?${params}`, { cache: 'no-store' });
      const data = await response.json();

      if (data.success) {
        setInventory(data.data);
        setTotalPages(data.pagination.totalPages);
        setTotal(data.pagination?.total || 0);
      }
    } catch (error) {
      console.error('Error fetching inventory:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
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

  const fetchInventoryForecast = async () => {
    setLoadingForecast(true);
    try {
      const response = await fetch('/api/admin/inventory/forecast');
      const data = await response.json();
      if (data.success) {
        setForecastData(data.data);
      }
    } catch (error) {
      console.error('Error fetching forecast:', error);
    } finally {
      setLoadingForecast(false);
    }
  };

  const handleUpdateQuantity = async (id: number) => {
    setUpdating(true);
    try {
      const response = await fetch(`/api/admin/inventory/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          quantity: editQuantity,
          reason: editReason,
          notes: editNotes,
        }),
      });
      const data = await response.json();
      if (data.success) {
        toast.success(t.toastUpdateSuccess);
        setEditingId(null);
        setEditNotes('');
        fetchInventory();
      } else {
        toast.error(data.message || t.toastUpdateFail);
      }
    } catch (error) {
      toast.error(t.toastUpdateFail);
      console.error(error);
    } finally {
      setUpdating(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Bạn có chắc chắn muốn xóa sản phẩm này khỏi kho?')) return;
    try {
      const response = await fetch(`/api/admin/inventory/${id}`, {
        method: 'DELETE',
      });
      const data = await response.json();
      if (data.success) {
        toast.success(t.toastDeleteSuccess);
        fetchInventory();
      } else {
        toast.error(t.toastDeleteFail);
      }
    } catch (error) {
      toast.error(t.toastDeleteFail);
      console.error(error);
    }
  };

  const handleBulkAction = async (action: string) => {
    if (action === 'delete') {
      if (!confirm(`Bạn có chắc muốn xóa hàng loạt ${selectedIds.length} mục đã chọn?`)) return;
      try {
        const response = await fetch('/api/admin/inventory/bulk-delete', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ids: selectedIds }),
        });
        const data = await response.json();
        if (data.success) {
          toast.success(t.toastBulkDeleteSuccess);
          setSelectedIds([]);
          fetchInventory();
        } else {
          toast.error(t.toastBulkDeleteFail);
        }
      } catch (error) {
        toast.error(t.toastBulkDeleteFail);
        console.error(error);
      }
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
      const data = await response.json();
      if (data.success) {
        toast.success(t.toastAddSuccess);
        setShowAddModal(false);
        setNewInventory({
          product_id: '',
          warehouse_id: '',
          size: '',
          color: '',
          quantity: 0,
        });
        fetchInventory();
      } else {
        toast.error(data.message || t.toastAddFail);
      }
    } catch (error) {
      toast.error(t.toastAddFail);
      console.error(error);
    } finally {
      setAdding(false);
    }
  };

  const toggleSelect = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    setSelectedIds((prev) =>
      prev.length === inventory.length ? [] : inventory.map((item) => item.id)
    );
  };

  const getStockStatus = (quantity: number) => {
    if (quantity === 0) {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-red-50 text-red-700 border border-red-100">
          <AlertTriangle size={12} />
          {t.statusOutOfStock}
        </span>
      );
    }
    if (quantity < 10) {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-100">
          <AlertTriangle size={12} />
          {t.statusLowStock.replace('{qty}', quantity.toString())}
        </span>
      );
    }
    if (quantity < 50) {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-100">
          <Check size={12} />
          {t.statusHealthy.replace('{qty}', quantity.toString())}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-100">
        <Check size={12} />
        {t.statusExcess.replace('{qty}', quantity.toString())}
      </span>
    );
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-zinc-900 tracking-tight flex items-center gap-2">
              <Warehouse className="w-8 h-8 text-black" />
              {t.title}
            </h1>
            <p className="text-zinc-500 text-sm mt-1">{t.subtitle}</p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={fetchInventory}
              disabled={refreshing}
              className="px-4 py-2.5 bg-white text-zinc-700 border border-zinc-200 rounded-xl hover:bg-zinc-50 transition-all font-semibold text-sm flex items-center gap-2 shadow-sm disabled:opacity-50"
              title="Làm mới dữ liệu"
            >
              <RefreshCw className={`w-4 h-4 text-zinc-500 ${refreshing ? 'animate-spin' : ''}`} />
              Làm mới
            </button>
            <Link
              href="/admin/inventory/logs"
              className="flex items-center gap-2 px-5 py-3 bg-white border border-zinc-200 text-zinc-900 rounded-xl hover:bg-zinc-50 transition-all font-bold shadow-sm"
            >
              <History className="w-5 h-5" />
              <span>{t.viewLogs}</span>
            </Link>
            <HasPermission do="read:inventory">
              <button
                onClick={() => {
                  setShowForecastModal(true);
                  fetchInventoryForecast();
                }}
                className="flex items-center gap-2 px-5 py-3 bg-black hover:bg-zinc-800 text-white rounded-xl transition-all font-bold shadow-md shadow-zinc-200"
              >
                <Sparkles className="w-5 h-5 animate-pulse text-white" />
                <span>{t.aiForecast}</span>
              </button>
            </HasPermission>
            <HasPermission do="write:inventory">
              <button
                onClick={() => setShowAddModal(true)}
                className="flex items-center gap-2 px-6 py-3 bg-black text-white rounded-xl hover:bg-zinc-800 transition-all font-bold shadow-lg shadow-zinc-200"
              >
                <Plus className="w-5 h-5" />
                <span>{t.addInventory}</span>
              </button>
            </HasPermission>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-zinc-100 p-6">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400 w-5 h-5" />
            <input
              type="text"
              placeholder={t.searchPlaceholder}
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
              <span className="bg-zinc-800 px-3 py-1 rounded-lg text-sm font-bold text-zinc-400">
                {t.selectedCount.replace('{count}', selectedIds.length.toString())}
              </span>
              <div className="h-4 w-px bg-zinc-700" />
              <button
                onClick={() => handleBulkAction('delete')}
                className="text-sm font-bold text-red-400 hover:text-red-300 transition-colors flex items-center gap-2"
              >
                <X className="w-4 h-4" /> {t.bulkDelete}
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
                      {t.colWarehouse}
                    </th>
                    <th className="px-6 py-4 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                      {t.colProduct}
                    </th>
                    <th className="px-6 py-4 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                      {t.colSku}
                    </th>
                    <th className="px-6 py-4 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                      {t.colVariant}
                    </th>
                    <th className="px-6 py-4 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                      {t.colStock}
                    </th>
                    <th className="px-6 py-4 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                      {t.colReserved}
                    </th>
                    <th className="px-6 py-4 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                      {t.colStatus}
                    </th>
                    <th className="px-6 py-4 text-right text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                      {t.colActions}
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
                        <span className="text-sm font-bold text-zinc-600 bg-zinc-50 px-2 py-1 rounded-lg">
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
                                <option value="adjustment">{t.reasonOther}</option>
                                <option value="restock">{t.reasonRestock}</option>
                                <option value="return">{t.reasonReturn}</option>
                                <option value="correction">{t.reasonCorrection}</option>
                              </select>
                            </div>
                            <input
                              type="text"
                              placeholder={t.notePlaceholder}
                              value={editNotes}
                              onChange={(e) => setEditNotes(e.target.value)}
                              className="w-full px-3 py-1.5 bg-white border border-zinc-200 rounded-lg text-xs outline-none"
                            />
                            <div className="flex justify-end gap-1 mt-1">
                              <button
                                onClick={() => handleUpdateQuantity(item.id)}
                                disabled={updating}
                                className="p-2 hover:bg-zinc-50 rounded-lg text-zinc-600 transition-colors disabled:opacity-50"
                                title={t.saveBtn}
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
                                title={t.cancelBtn}
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex flex-col items-end gap-2">
                            <div className="flex items-center justify-end gap-2">
                              <HasPermission do="view:audit_logs">
                                <button
                                  onClick={() =>
                                    openLogs(
                                      item.id,
                                      `${item.product_name} (${item.variant_size || 'N/A'})`
                                    )
                                  }
                                  className="p-2 bg-indigo-50 text-indigo-600 border border-indigo-100 rounded-lg hover:bg-indigo-100 hover:text-indigo-700 transition-colors"
                                  title={t.historyTooltip}
                                >
                                  <History className="w-4 h-4" />
                                </button>
                              </HasPermission>

                              <button
                                onClick={() => {
                                  setEditingId(item.id);
                                  setEditQuantity(item.quantity);
                                }}
                                className="p-2 bg-blue-50 text-blue-600 border border-blue-100 rounded-lg hover:bg-blue-100 hover:text-blue-700 transition-colors"
                                title={t.editTooltip}
                              >
                                <Edit className="w-4 h-4" />
                              </button>

                              <button
                                onClick={() => handleOpenTransfer(item)}
                                className="p-2 bg-purple-50 text-purple-600 border border-purple-100 rounded-lg hover:bg-purple-100 hover:text-purple-700 transition-colors"
                                title="Chuyển kho"
                              >
                                <Truck className="w-4 h-4" />
                              </button>
                            </div>

                            <div className="flex items-center justify-end gap-2">
                              <a
                                href={`/product/${item.product_slug}`}
                                target="_blank"
                                className="p-2 bg-sky-50 text-sky-600 border border-sky-100 rounded-lg hover:bg-sky-100 hover:text-sky-700 transition-colors"
                                title={t.viewWebTooltip}
                              >
                                <Globe className="w-4 h-4" />
                              </a>

                              <button
                                onClick={() => handleDelete(item.id)}
                                className="p-2 bg-red-50 text-red-600 border border-red-100 rounded-lg hover:bg-red-100 hover:text-red-700 transition-colors"
                                title={t.deleteTooltip}
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>

                              <button
                                onClick={() => {
                                  setEditingId(item.id);
                                  setEditQuantity(item.quantity + 10);
                                  setEditReason('restock');
                                }}
                                className="p-2 bg-emerald-50 text-emerald-600 border border-emerald-100 rounded-lg hover:bg-emerald-100 hover:text-emerald-700 transition-colors"
                                title="Nhập thêm hàng"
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
                        {t.noData}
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
              className="px-4 py-2 bg-zinc-50 text-zinc-700 border border-zinc-200 rounded-xl hover:bg-zinc-100 transition-all font-bold disabled:opacity-50 disabled:hover:bg-zinc-50 text-sm"
            >
              {t.prev}
            </button>
            <span className="px-4 py-2 text-sm text-zinc-600">
              Trang {page} / {totalPages}
            </span>
            <button
              onClick={() => setPage(Math.min(totalPages, page + 1))}
              disabled={page === totalPages}
              className="px-4 py-2 bg-zinc-50 text-zinc-700 border border-zinc-200 rounded-xl hover:bg-zinc-100 transition-all font-bold disabled:opacity-50 disabled:hover:bg-zinc-50 text-sm"
            >
              {t.next}
            </button>
          </div>
        )}

        {/* Add Inventory Modal */}
        {showAddModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-md overflow-hidden">
              <div className="px-6 py-4 border-b border-zinc-200 flex justify-between items-center">
                <h3 className="text-xl font-bold text-zinc-900">{t.addModalTitle}</h3>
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
                    {t.addModalWarehouse}
                  </label>
                  <select
                    required
                    value={newInventory.warehouse_id}
                    onChange={(e) =>
                      setNewInventory({ ...newInventory, warehouse_id: e.target.value })
                    }
                    className="w-full px-4 py-2 border border-zinc-200 rounded-lg focus:ring-2 focus:ring-black outline-none"
                  >
                    <option value="">{t.addModalWarehouseSelect}</option>
                    {warehouses.map((w) => (
                      <option key={w.id} value={w.id.toString()}>
                        {w.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-700 mb-1">
                    {t.addModalProduct}
                  </label>
                  <select
                    required
                    value={newInventory.product_id}
                    onChange={(e) =>
                      setNewInventory({ ...newInventory, product_id: e.target.value })
                    }
                    className="w-full px-4 py-2 border border-zinc-200 rounded-lg focus:ring-2 focus:ring-black outline-none"
                  >
                    <option value="">{t.addModalProductSelect}</option>
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.sku})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">
                      {t.addModalSize}
                    </label>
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
                    <label className="block text-sm font-medium text-zinc-700 mb-1">
                      {t.addModalColor}
                    </label>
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
                    {t.addModalQty}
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
                    className="flex-1 bg-black text-white py-2 rounded-lg hover:bg-gray-800 transition-colors disabled:bg-gray-400 font-bold"
                  >
                    {adding ? t.addModalAdding : t.addModalConfirm}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="flex-1 border border-zinc-200 py-2 rounded-lg hover:bg-gray-50 transition-colors font-bold"
                  >
                    {t.cancelBtn}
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
        title={t.auditModalTitle.replace('{name}', logModal.itemName)}
      />

      {/* AI Forecast Modal */}
      {showForecastModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-4xl max-h-[85vh] overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-zinc-200 flex justify-between items-center bg-zinc-50">
              <div className="flex items-center gap-2">
                <Sparkles className="w-6 h-6 text-black animate-pulse" />
                <h3 className="text-xl font-bold text-zinc-950">{t.aiModalTitle}</h3>
              </div>
              <button
                onClick={() => setShowForecastModal(false)}
                className="text-zinc-500 hover:text-zinc-900 p-1.5 hover:bg-zinc-200 rounded-full transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
            <div className="p-6 overflow-y-auto flex-1 space-y-4">
              {loadingForecast ? (
                <div className="flex flex-col items-center justify-center py-20 text-center">
                  <span className="w-10 h-10 animate-spin text-black border-4 border-zinc-200 border-t-black rounded-full mb-4"></span>
                  <p className="text-zinc-500 font-medium">{t.aiLoading}</p>
                </div>
              ) : forecastData.length === 0 ? (
                <div className="text-center py-12 text-zinc-500">
                  <Package className="w-12 h-12 mx-auto text-zinc-200 mb-4" />
                  {t.aiNoData}
                </div>
              ) : (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="p-4 bg-zinc-900 text-white rounded-xl border border-zinc-950 flex items-center gap-4">
                      <div className="w-12 h-12 rounded-lg bg-white text-zinc-900 flex items-center justify-center font-bold text-lg">
                        {forecastData.filter((i) => i.riskStatus === 'Critical').length}
                      </div>
                      <div>
                        <h4 className="font-bold text-white text-sm">{t.aiCritical}</h4>
                        <p className="text-xs text-zinc-300">{t.aiCriticalDesc}</p>
                      </div>
                    </div>
                    <div className="p-4 bg-zinc-100 text-zinc-800 rounded-xl border border-zinc-200 flex items-center gap-4">
                      <div className="w-12 h-12 rounded-lg bg-zinc-850 text-white flex items-center justify-center font-bold text-lg">
                        {forecastData.filter((i) => i.riskStatus === 'Warning').length}
                      </div>
                      <div>
                        <h4 className="font-bold text-zinc-900 text-sm">{t.aiWarning}</h4>
                        <p className="text-xs text-zinc-500">{t.aiWarningDesc}</p>
                      </div>
                    </div>
                    <div className="p-4 bg-zinc-50 text-zinc-500 rounded-xl border border-zinc-200 flex items-center gap-4">
                      <div className="w-12 h-12 rounded-lg bg-zinc-200 text-zinc-700 flex items-center justify-center font-bold text-lg">
                        {forecastData.filter((i) => i.riskStatus === 'Healthy').length}
                      </div>
                      <div>
                        <h4 className="font-bold text-zinc-700 text-sm">{t.aiHealthy}</h4>
                        <p className="text-xs text-zinc-400">{t.aiHealthyDesc}</p>
                      </div>
                    </div>
                  </div>

                  <div className="border border-zinc-100 rounded-xl overflow-x-auto">
                    <table className="min-w-full divide-y divide-zinc-100">
                      <thead className="bg-zinc-50">
                        <tr>
                          <th className="px-6 py-3 text-left text-xs font-bold text-zinc-500 uppercase">
                            {t.aiColProduct}
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-bold text-zinc-500 uppercase">
                            {t.aiColSize}
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-bold text-zinc-500 uppercase">
                            {t.aiColStock}
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-bold text-zinc-500 uppercase">
                            {t.aiColDaysRemaining}
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-bold text-zinc-500 uppercase">
                            {t.aiColRisk}
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-bold text-zinc-500 uppercase">
                            {t.aiColAdvice}
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-100 bg-white">
                        {forecastData.map((item, index) => (
                          <tr key={index} className="hover:bg-zinc-50/50 transition-colors">
                            <td className="px-6 py-4 text-sm font-bold text-zinc-950">
                              {item.productName}
                            </td>
                            <td className="px-6 py-4 text-sm text-zinc-500 font-mono">
                              {item.size}
                            </td>
                            <td className="px-6 py-4 text-sm font-medium text-zinc-900">
                              {item.currentStock}
                            </td>
                            <td className="px-6 py-4 text-sm font-bold text-zinc-900">
                              {item.daysRemaining === 999
                                ? t.aiUndefined
                                : t.aiDays.replace('{days}', item.daysRemaining.toString())}
                            </td>
                            <td className="px-6 py-4">
                              {item.riskStatus === 'Critical' ? (
                                <span className="px-2.5 py-1 text-[10px] font-bold bg-black text-white rounded-full uppercase border border-black">
                                  {t.aiCritical}
                                </span>
                              ) : item.riskStatus === 'Warning' ? (
                                <span className="px-2.5 py-1 text-[10px] font-bold bg-zinc-200 text-zinc-800 rounded-full uppercase border border-zinc-300">
                                  {t.aiWarning}
                                </span>
                              ) : (
                                <span className="px-2.5 py-1 text-[10px] font-bold bg-zinc-50 text-zinc-500 rounded-full uppercase border border-zinc-200">
                                  {t.aiHealthy}
                                </span>
                              )}
                            </td>
                            <td className="px-6 py-4 text-xs text-zinc-600 italic bg-zinc-50 max-w-[280px]">
                              {item.advice}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
            <div className="px-6 py-4 border-t border-zinc-200 flex justify-end bg-zinc-50">
              <button
                onClick={() => setShowForecastModal(false)}
                className="px-6 py-2.5 bg-black text-white rounded-xl hover:bg-zinc-800 transition-all font-bold"
              >
                {t.aiClose}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Modal Chuyển Kho (Transfer Stock Modal) */}
      {showTransferModal && transferItem && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl border border-zinc-100">
            <div className="p-6 border-b border-zinc-100 flex justify-between items-center bg-zinc-50">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-purple-100 text-purple-600 rounded-xl">
                  <Truck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-zinc-900 text-lg">Chuyển kho hàng hóa</h3>
                  <p className="text-xs text-zinc-500 font-medium">
                    Tạo lệnh điều chuyển hàng giữa các kho
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowTransferModal(false)}
                className="p-2 text-zinc-400 hover:text-zinc-600 rounded-full hover:bg-zinc-200/50 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmTransfer} className="p-6 space-y-4">
              <div className="p-4 bg-zinc-50 rounded-2xl border border-zinc-200/80 space-y-2">
                <div className="text-xs text-zinc-500 font-bold uppercase tracking-wider">
                  Sản phẩm điều chuyển
                </div>
                <div className="font-bold text-zinc-900 text-base">{transferItem.product_name}</div>
                <div className="flex items-center gap-4 text-xs font-medium text-zinc-600">
                  <span>
                    SKU:{' '}
                    <strong className="font-mono text-zinc-900">{transferItem.product_sku}</strong>
                  </span>
                  {transferItem.variant_size && (
                    <span>
                      Size: <strong>{transferItem.variant_size}</strong>
                    </span>
                  )}
                  {transferItem.variant_color && (
                    <span>
                      Màu: <strong>{transferItem.variant_color}</strong>
                    </span>
                  )}
                </div>
                <div className="text-xs text-purple-700 bg-purple-50 px-3 py-1.5 rounded-lg border border-purple-100 font-medium">
                  Kho hiện tại: <strong>{transferItem.warehouse_name}</strong> (Khả dụng:{' '}
                  <strong>{transferItem.quantity}</strong>)
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-zinc-700 uppercase mb-1">
                  Kho đích nhận hàng <span className="text-red-500">*</span>
                </label>
                <select
                  value={targetWarehouseId}
                  onChange={(e) => setTargetWarehouseId(e.target.value)}
                  required
                  className="w-full px-4 py-3 border border-zinc-200 rounded-xl font-medium text-sm focus:ring-2 focus:ring-black outline-none"
                >
                  <option value="">-- Chọn kho nhận hàng --</option>
                  {warehouses
                    .filter((w) => Number(w.id) !== Number(transferItem.warehouse_id))
                    .map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name} ({w.code || w.location || 'Kho hàng'})
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-zinc-700 uppercase mb-1">
                  Số lượng chuyển <span className="text-red-500">*</span> (Tối đa:{' '}
                  {transferItem.quantity})
                </label>
                <input
                  type="number"
                  min={1}
                  max={transferItem.quantity}
                  value={transferQuantity}
                  onChange={(e) => setTransferQuantity(Number(e.target.value))}
                  required
                  className="w-full px-4 py-3 border border-zinc-200 rounded-xl font-medium text-sm focus:ring-2 focus:ring-black outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-zinc-700 uppercase mb-1">
                  Ghi chú điều chuyển
                </label>
                <textarea
                  rows={2}
                  value={transferNotes}
                  onChange={(e) => setTransferNotes(e.target.value)}
                  placeholder="Ví dụ: Chuyển bổ sung tồn kho chi nhánh mới..."
                  className="w-full px-4 py-3 border border-zinc-200 rounded-xl font-medium text-sm focus:ring-2 focus:ring-black outline-none resize-none"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="submit"
                  disabled={transferring}
                  className="flex-1 py-3 bg-black text-white rounded-xl hover:bg-zinc-800 font-bold transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {transferring ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      Đang xử lý...
                    </>
                  ) : (
                    <>
                      <Truck className="w-4 h-4" />
                      Xác nhận điều chuyển
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setShowTransferModal(false)}
                  className="px-6 py-3 border border-zinc-200 text-zinc-700 rounded-xl hover:bg-zinc-100 font-bold transition-all"
                >
                  Hủy
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
