'use client';

import { useEffect, useState } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import { useLanguage } from '@/contexts/LanguageContext';
import { formatCurrency } from '@/lib/utils/date-utils';
import Link from 'next/link';
import Image from 'next/image';
import { HasPermission } from '@/contexts/AdminAuthContext';
import AuditLogModal from '@/components/admin/AuditLogModal';
import TableSkeleton from '@/components/admin/TableSkeleton';
import {
  History,
  Edit,
  Trash2,
  Plus,
  ToggleLeft,
  ToggleRight,
  CheckSquare,
  Square,
  X,
  Package,
  Globe,
  RefreshCw,
} from 'lucide-react';
import { toast } from 'react-hot-toast';

interface Product {
  id: number;
  name: string;
  sku: string;
  priceCache: string | number;
  msrpPrice?: string | number;
  isActive: number;
  primaryImage?: string;
  categoryName?: string;
  totalStock?: number;
  createdAt: string;
}

export default function AdminProductsPage() {
  const { language } = useLanguage();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState(search);
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  // Audit Log State
  const [logModal, setLogModal] = useState<{
    isOpen: boolean;
    productId: number | null;
    productName: string;
  }>({
    isOpen: false,
    productId: null,
    productName: '',
  });

  const openLogs = (id: number, name: string) => {
    setLogModal({ isOpen: true, productId: id, productName: name });
  };

  // Debounce search input to prevent firing queries on every keystroke
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    fetchProducts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, debouncedSearch, status]);

  const fetchProducts = async () => {
    try {
      setRefreshing(true);
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '20',
        t: Date.now().toString(),
      });

      if (debouncedSearch.trim()) params.append('search', debouncedSearch.trim());
      if (status !== 'all') params.append('status', status);

      const response = await fetch(`/api/admin/products?${params}`, {
        cache: 'no-store',
      });
      const data = await response.json();

      if (data.success) {
        setProducts(data.data);
        setTotalPages(data.pagination.totalPages);
        setTotal(data.pagination.total);
      }
    } catch (error) {
      console.error('Error fetching products:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const deleteProduct = async (productId: number) => {
    const confirmMsg =
      language === 'en'
        ? 'Are you sure you want to delete this product? This action cannot be undone.'
        : 'Bạn có chắc chắn muốn xóa sản phẩm này? Thao tác này không thể hoàn tác.';
    if (!confirm(confirmMsg)) return;

    const previousProducts = products;
    // 1. Optimistic Update: Xóa dòng khỏi bảng ngay lập tức (0ms)
    setProducts((prev) => prev.filter((p) => p.id !== productId));

    try {
      const response = await fetch(`/api/admin/products/${productId}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        toast.success(
          language === 'en' ? 'Product deleted successfully!' : 'Đã xóa sản phẩm thành công!'
        );
      } else {
        setProducts(previousProducts);
        toast.error(language === 'en' ? 'Error deleting product' : 'Lỗi khi xóa sản phẩm');
      }
    } catch (error) {
      setProducts(previousProducts);
      console.error('Error deleting product:', error);
      toast.error(language === 'en' ? 'Error deleting product' : 'Lỗi khi xóa sản phẩm');
    }
  };

  const handleToggleStatus = async (id: number, currentStatus: number) => {
    const previousProducts = products;
    // 1. Optimistic Update: Đổi trạng thái hiển thị tức thì (0ms)
    setProducts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, is_active: currentStatus === 1 ? 0 : 1 } : p))
    );

    try {
      const response = await fetch(`/api/admin/products/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: currentStatus === 1 ? 0 : 1 }),
      });
      if (response.ok) {
        toast.success(
          language === 'en' ? 'Status updated successfully!' : 'Đã cập nhật trạng thái'
        );
      } else {
        setProducts(previousProducts);
        toast.error(language === 'en' ? 'Error updating status' : 'Lỗi khi cập nhật trạng thái');
      }
    } catch {
      setProducts(previousProducts);
      toast.error(language === 'en' ? 'Error updating status' : 'Lỗi khi cập nhật trạng thái');
    }
  };

  const handleBulkAction = async (action: 'delete' | 'status', value?: any) => {
    if (
      action === 'delete' &&
      !confirm(
        language === 'en'
          ? `Are you sure you want to delete ${selectedIds.length} products?`
          : `Bạn có chắc muốn xóa ${selectedIds.length} sản phẩm?`
      )
    )
      return;

    try {
      const response = await fetch('/api/admin/products/bulk/actions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: selectedIds, action, value }),
      });
      if (response.ok) {
        toast.success(
          language === 'en' ? 'Action performed successfully!' : 'Thực hiện thành công'
        );
        setSelectedIds([]);
        fetchProducts();
      }
    } catch {
      toast.error(
        language === 'en' ? 'Error performing bulk action' : 'Lỗi khi thực hiện hành động hàng loạt'
      );
    }
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === products.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(products.map((p) => p.id));
    }
  };

  const toggleSelect = (id: number) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter((i) => i !== id));
    } else {
      setSelectedIds([...selectedIds, id]);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-black text-zinc-900 tracking-tight">
              {language === 'en' ? 'Products' : 'Sản phẩm'}
            </h1>
            <p className="mt-1 text-sm font-medium text-zinc-500">
              {language === 'en' ? 'Manage your product inventory' : 'Quản lý kho sản phẩm của bạn'}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={fetchProducts}
              disabled={refreshing}
              className="px-4 py-2.5 bg-white text-zinc-700 border border-zinc-200 rounded-xl hover:bg-zinc-50 transition-all font-semibold text-sm flex items-center gap-2 shadow-sm disabled:opacity-50"
              title={language === 'en' ? 'Refresh Data' : 'Làm mới dữ liệu'}
            >
              <RefreshCw className={`w-4 h-4 text-zinc-500 ${refreshing ? 'animate-spin' : ''}`} />
              {language === 'en' ? 'Refresh' : 'Làm mới'}
            </button>
            <div className="text-sm font-bold bg-zinc-100 text-zinc-900 px-4 py-2 rounded-xl shadow-sm border border-zinc-200">
              {language === 'en' ? 'Total Products:' : 'Tổng sản phẩm:'}{' '}
              <span className="text-lg ml-1">{total}</span>
            </div>
            <HasPermission do="write:products">
              <Link
                href="/admin/products/new"
                className="flex items-center gap-2 px-6 py-2.5 bg-black text-white rounded-xl hover:bg-zinc-800 transition-all font-bold text-sm shadow-lg shadow-zinc-200"
              >
                <Plus className="w-5 h-5" />
                {language === 'en' ? 'Add New Product' : 'Thêm sản phẩm mới'}
              </Link>
            </HasPermission>
          </div>
        </div>

        {/* Bulk Action Bar */}
        {selectedIds.length > 0 && (
          <div className="sticky top-4 z-40 bg-zinc-900 text-white p-4 rounded-2xl shadow-2xl flex items-center justify-between animate-in fade-in slide-in-from-top-4 duration-300">
            <div className="flex items-center gap-4">
              <span className="bg-zinc-800 px-3 py-1 rounded-lg text-sm font-bold text-zinc-400">
                {language === 'en'
                  ? `${selectedIds.length} products selected`
                  : `${selectedIds.length} sản phẩm đã chọn`}
              </span>
              <div className="h-4 w-px bg-zinc-700" />
              <button
                onClick={() => handleBulkAction('status', true)}
                className="text-sm font-bold hover:text-zinc-400 transition-colors flex items-center gap-2"
              >
                <CheckSquare className="w-4 h-4" />{' '}
                {language === 'en' ? 'Enable Status' : 'Bật đang bán'}
              </button>
              <button
                onClick={() => handleBulkAction('status', false)}
                className="text-sm font-bold hover:text-zinc-400 transition-colors flex items-center gap-2"
              >
                <Square className="w-4 h-4" /> {language === 'en' ? 'Hide' : 'Tạm ẩn'}
              </button>
              <button
                onClick={() => handleBulkAction('delete')}
                className="text-sm font-bold text-red-400 hover:text-red-300 transition-colors flex items-center gap-2"
              >
                <Trash2 className="w-4 h-4" />{' '}
                {language === 'en' ? 'Delete Selected' : 'Xóa tất cả'}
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

        {/* Filters */}
        <div className="bg-white rounded-3xl shadow-sm border border-zinc-100 p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
            <div>
              <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-2 px-1">
                {language === 'en' ? 'Search' : 'Tìm kiếm'}
              </label>
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={language === 'en' ? 'Product name, SKU...' : 'Tên sản phẩm, SKU...'}
                className="w-full px-5 py-3 bg-zinc-50 border border-zinc-200 rounded-2xl focus:bg-white focus:ring-2 focus:ring-black outline-none transition-all font-medium"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-2 px-1">
                {language === 'en' ? 'Status' : 'Trạng thái'}
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full px-5 py-3 bg-zinc-50 border border-zinc-200 rounded-2xl focus:bg-white focus:ring-2 focus:ring-black outline-none transition-all font-medium"
              >
                <option value="all">
                  {language === 'en' ? 'All Statuses' : 'Tất cả trạng thái'}
                </option>
                <option value="active">{language === 'en' ? 'Active' : 'Đang bán'}</option>
                <option value="inactive">{language === 'en' ? 'Hidden' : 'Đã ẩn'}</option>
              </select>
            </div>
            <div>
              <button
                onClick={() => {
                  setSearch('');
                  setStatus('all');
                  setPage(1);
                }}
                className="w-full px-5 py-3 border border-zinc-200 rounded-2xl hover:bg-zinc-100 transition-all font-bold text-zinc-600 bg-zinc-50 hover:text-black flex items-center justify-center gap-2"
              >
                <RefreshCw className="w-4 h-4 text-zinc-400" />
                {language === 'en' ? 'Clear Filters' : 'Xóa bộ lọc'}
              </button>
            </div>
          </div>
        </div>

        {/* Products Table */}
        <div className="bg-white rounded-3xl shadow-sm border border-zinc-100 overflow-x-auto">
          {loading ? (
            <TableSkeleton columns={7} rows={5} />
          ) : (
            <>
              <table className="min-w-full divide-y divide-zinc-100">
                <thead className="bg-zinc-50/50">
                  <tr>
                    <th className="w-12 px-6 py-4">
                      <button
                        onClick={toggleSelectAll}
                        className="text-zinc-400 hover:text-zinc-900 transition-colors"
                      >
                        {selectedIds.length === products.length && products.length > 0 ? (
                          <CheckSquare className="w-5 h-5 text-zinc-600" />
                        ) : (
                          <Square className="w-5 h-5" />
                        )}
                      </button>
                    </th>
                    <th className="px-6 py-4 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                      {language === 'en' ? 'Product' : 'Sản phẩm'}
                    </th>
                    <th className="px-6 py-4 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                      SKU
                    </th>
                    <th className="px-6 py-4 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                      {language === 'en' ? 'Price' : 'Giá'}
                    </th>
                    <th className="px-6 py-4 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                      {language === 'en' ? 'Stock' : 'Tồn kho'}
                    </th>
                    <th className="px-6 py-4 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                      {language === 'en' ? 'Status' : 'Trạng thái'}
                    </th>
                    <th className="px-6 py-4 text-right text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                      {language === 'en' ? 'Actions' : 'Hành động'}
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-zinc-100">
                  {products.map((product) => (
                    <tr key={product.id} className="hover:bg-zinc-50/50 transition-colors">
                      <td className="px-6 py-4 w-12">
                        <button
                          onClick={() => toggleSelect(product.id)}
                          className="text-zinc-300 hover:text-zinc-900 transition-colors"
                        >
                          {selectedIds.includes(product.id) ? (
                            <CheckSquare className="w-5 h-5 text-zinc-600" />
                          ) : (
                            <Square className="w-5 h-5" />
                          )}
                        </button>
                      </td>
                      <td className="px-6 py-4 min-w-[200px]">
                        <div className="flex items-center">
                          <div className="w-12 h-12 relative flex-shrink-0">
                            {product.primaryImage ? (
                              <Image
                                src={product.primaryImage}
                                alt={product.name}
                                fill
                                className="object-cover rounded-xl"
                                unoptimized
                              />
                            ) : (
                              <div className="w-full h-full bg-zinc-100 rounded-xl flex items-center justify-center text-zinc-400 text-[10px] font-bold uppercase tracking-widest">
                                No img
                              </div>
                            )}
                          </div>
                          <div className="ml-4">
                            <div className="text-sm font-bold text-zinc-900">{product.name}</div>
                            <div className="text-xs font-medium text-zinc-500">
                              {product.categoryName}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-zinc-900">{product.sku}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-black text-zinc-900 tracking-tight">
                          {formatCurrency(Number(product.priceCache))}
                          {product.msrpPrice &&
                            Number(product.msrpPrice) !== Number(product.priceCache) && (
                              <span className="ml-2 text-[10px] font-bold uppercase text-zinc-400 line-through">
                                {formatCurrency(Number(product.msrpPrice))}
                              </span>
                            )}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-bold text-zinc-900">
                          {product.totalStock ?? 0}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span
                          className={`inline-flex px-3 py-1 text-[10px] font-bold rounded-lg uppercase tracking-wider border ${
                            product.isActive === 1
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-100'
                              : 'bg-zinc-100 text-zinc-600 border-zinc-200'
                          }`}
                        >
                          {product.isActive === 1
                            ? language === 'en'
                              ? 'Active'
                              : 'Đang bán'
                            : language === 'en'
                              ? 'Hidden'
                              : 'Đã ẩn'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <div className="flex flex-col items-end gap-2">
                          {/* Row 1: Status, Log, Inventory */}
                          <div className="flex items-center justify-end gap-2">
                            <HasPermission do="write:products">
                              <button
                                onClick={() => handleToggleStatus(product.id, product.isActive)}
                                className={`p-2 border rounded-xl transition-all ${
                                  product.isActive === 1
                                    ? 'bg-emerald-50 text-emerald-600 border-emerald-100 hover:bg-emerald-100 hover:text-emerald-700'
                                    : 'bg-amber-50 text-amber-600 border-amber-100 hover:bg-amber-100 hover:text-amber-700'
                                }`}
                                title={
                                  product.isActive === 1
                                    ? language === 'en'
                                      ? 'Hide Product'
                                      : 'Ẩn sản phẩm'
                                    : language === 'en'
                                      ? 'Show Product'
                                      : 'Hiện sản phẩm'
                                }
                              >
                                {product.isActive === 1 ? (
                                  <ToggleRight className="w-4 h-4" />
                                ) : (
                                  <ToggleLeft className="w-4 h-4" />
                                )}
                              </button>
                            </HasPermission>

                            <HasPermission do="view:audit_logs">
                              <button
                                onClick={() => openLogs(product.id, product.name)}
                                className="p-2 bg-indigo-50 text-indigo-600 border border-indigo-100 rounded-xl hover:bg-indigo-100 hover:text-indigo-700 transition-all"
                                title={language === 'en' ? 'History' : 'Lịch sử'}
                              >
                                <History className="w-4 h-4" />
                              </button>
                            </HasPermission>

                            <HasPermission do="write:products">
                              <Link
                                href={`/admin/inventory?productId=${product.id}`}
                                className="p-2 bg-purple-50 text-purple-600 border border-purple-100 rounded-xl hover:bg-purple-100 hover:text-purple-700 transition-all"
                                title={language === 'en' ? 'Inventory' : 'Kho hàng'}
                              >
                                <Package className="w-4 h-4" />
                              </Link>
                            </HasPermission>
                          </div>

                          {/* Row 2: View, Edit, Delete */}
                          <div className="flex items-center justify-end gap-2">
                            <Link
                              href={`/product/${product.id}`}
                              target="_blank"
                              className="p-2 bg-sky-50 text-sky-600 border border-sky-100 rounded-xl hover:bg-sky-100 hover:text-sky-700 transition-all"
                              title={language === 'en' ? 'View on Store' : 'Xem trên Web'}
                            >
                              <Globe className="w-4 h-4" />
                            </Link>

                            <HasPermission do="write:products">
                              <Link
                                href={`/admin/products/${product.id}/edit`}
                                className="p-2 bg-blue-50 text-blue-600 border border-blue-100 rounded-xl hover:bg-blue-100 hover:text-blue-700 transition-all"
                                title={language === 'en' ? 'Edit' : 'Chỉnh sửa'}
                              >
                                <Edit className="w-4 h-4" />
                              </Link>
                            </HasPermission>

                            <HasPermission do="delete:products">
                              <button
                                onClick={() => deleteProduct(product.id)}
                                className="p-2 bg-red-50 text-red-600 border border-red-100 rounded-xl hover:bg-red-100 hover:text-red-700 transition-all"
                                title={language === 'en' ? 'Delete' : 'Xóa'}
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </HasPermission>
                          </div>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="px-6 py-4 bg-zinc-50/50 border-t border-zinc-100 flex items-center justify-between">
                  <button
                    onClick={() => setPage(page - 1)}
                    disabled={page === 1}
                    className="px-5 py-2.5 bg-zinc-50 text-zinc-700 border border-zinc-200 rounded-xl hover:bg-zinc-100 transition-all font-bold disabled:opacity-50 disabled:hover:bg-zinc-50 text-sm"
                  >
                    {language === 'en' ? 'Previous' : 'Trước'}
                  </button>
                  <span className="text-sm font-bold text-zinc-500 tracking-widest uppercase">
                    {language === 'en'
                      ? `Page ${page} of ${totalPages}`
                      : `Trang ${page} / ${totalPages}`}
                  </span>
                  <button
                    onClick={() => setPage(page + 1)}
                    disabled={page === totalPages}
                    className="px-5 py-2.5 bg-zinc-50 text-zinc-700 border border-zinc-200 rounded-xl hover:bg-zinc-100 transition-all font-bold disabled:opacity-50 disabled:hover:bg-zinc-50 text-sm"
                  >
                    {language === 'en' ? 'Next' : 'Tiếp'}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Audit Log Modal */}
      <AuditLogModal
        isOpen={logModal.isOpen}
        onClose={() => setLogModal({ ...logModal, isOpen: false })}
        entityType="products"
        entityId={logModal.productId || ''}
        title={logModal.productName}
      />
    </AdminLayout>
  );
}
