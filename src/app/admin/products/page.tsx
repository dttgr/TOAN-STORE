'use client';

import { useEffect, useState } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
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
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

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

  useEffect(() => {
    fetchProducts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, search, status]);

  const fetchProducts = async () => {
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '20',
      });

      if (search) params.append('search', search);
      if (status !== 'all') params.append('status', status);

      const response = await fetch(`/api/admin/products?${params}`);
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
    }
  };

  const deleteProduct = async (productId: number) => {
    if (!confirm('Are you sure you want to delete this product? This action cannot be undone.'))
      return;

    try {
      const response = await fetch(`/api/admin/products/${productId}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        toast.success('Đã xóa sản phẩm thành công!');
        fetchProducts();
      } else {
        toast.error('Lỗi khi xóa sản phẩm');
      }
    } catch (error) {
      console.error('Error deleting product:', error);
    }
  };

  const handleToggleStatus = async (id: number, currentStatus: number) => {
    try {
      const response = await fetch(`/api/admin/products/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: currentStatus === 1 ? 0 : 1 }),
      });
      if (response.ok) {
        toast.success('Đã cập nhật trạng thái');
        fetchProducts();
      }
    } catch {
      toast.error('Lỗi khi cập nhật trạng thái');
    }
  };

  const handleBulkAction = async (action: 'delete' | 'status', value?: any) => {
    if (action === 'delete' && !confirm(`Bạn có chắc muốn xóa ${selectedIds.length} sản phẩm?`))
      return;

    try {
      const response = await fetch('/api/admin/products/bulk/actions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: selectedIds, action, value }),
      });
      if (response.ok) {
        toast.success('Thực hiện thành công');
        setSelectedIds([]);
        fetchProducts();
      }
    } catch {
      toast.error('Lỗi khi thực hiện hành động hàng loạt');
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
            <h1 className="text-3xl font-black text-zinc-900 tracking-tight">Products</h1>
            <p className="mt-1 text-sm font-medium text-zinc-500">Manage your product inventory</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-sm font-bold bg-zinc-100 text-zinc-900 px-4 py-2 rounded-xl shadow-sm border border-zinc-200">
              Tổng sản phẩm: <span className="text-lg ml-1">{total}</span>
            </div>
            <HasPermission do="write:products">
              <Link
                href="/admin/products/new"
                className="flex items-center gap-2 px-6 py-3 bg-black text-white rounded-xl hover:bg-zinc-800 transition-all font-bold shadow-lg shadow-zinc-200"
              >
                <Plus className="w-5 h-5" />
                Thêm sản phẩm mới
              </Link>
            </HasPermission>
          </div>
        </div>

        {/* Bulk Action Bar */}
        {selectedIds.length > 0 && (
          <div className="sticky top-4 z-40 bg-zinc-900 text-white p-4 rounded-2xl shadow-2xl flex items-center justify-between animate-in fade-in slide-in-from-top-4 duration-300">
            <div className="flex items-center gap-4">
              <span className="bg-zinc-800 px-3 py-1 rounded-lg text-sm font-bold text-zinc-400">
                {selectedIds.length} sản phẩm đã chọn
              </span>
              <div className="h-4 w-px bg-zinc-700" />
              <button
                onClick={() => handleBulkAction('status', true)}
                className="text-sm font-bold hover:text-zinc-400 transition-colors flex items-center gap-2"
              >
                <CheckSquare className="w-4 h-4" /> Bật đang bán
              </button>
              <button
                onClick={() => handleBulkAction('status', false)}
                className="text-sm font-bold hover:text-zinc-400 transition-colors flex items-center gap-2"
              >
                <Square className="w-4 h-4" /> Tạm ẩn
              </button>
              <button
                onClick={() => handleBulkAction('delete')}
                className="text-sm font-bold text-red-400 hover:text-red-300 transition-colors flex items-center gap-2"
              >
                <Trash2 className="w-4 h-4" /> Xóa tất cả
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
        <div className="bg-white rounded-3xl shadow-sm border border-zinc-100 p-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-2 px-1">
                Tìm kiếm
              </label>
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tên sản phẩm, SKU..."
                className="w-full px-5 py-3 bg-zinc-50 border border-zinc-200 rounded-2xl focus:bg-white focus:ring-2 focus:ring-black outline-none transition-all font-medium"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-2 px-1">
                Trạng thái
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full px-5 py-3 bg-zinc-50 border border-zinc-200 rounded-2xl focus:bg-white focus:ring-2 focus:ring-black outline-none transition-all font-medium"
              >
                <option value="all">Tất cả trạng thái</option>
                <option value="active">Đang bán</option>
                <option value="inactive">Đã ẩn</option>
              </select>
            </div>
            <div className="md:col-span-2 flex items-end">
              <button
                onClick={() => {
                  setSearch('');
                  setStatus('all');
                  setPage(1);
                }}
                className="w-full px-4 py-3 border border-zinc-200 rounded-xl hover:bg-zinc-50 transition-all font-bold text-zinc-600"
              >
                Xóa bộ lọc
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
                      Sản phẩm
                    </th>
                    <th className="px-6 py-4 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                      SKU
                    </th>
                    <th className="px-6 py-4 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                      Giá
                    </th>
                    <th className="px-6 py-4 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                      Stock
                    </th>
                    <th className="px-6 py-4 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                      Trạng thái
                    </th>
                    <th className="px-6 py-4 text-right text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                      Hành động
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
                          {product.isActive === 1 ? 'Đang bán' : 'Đã ẩn'}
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
                                title={product.isActive === 1 ? 'Ẩn sản phẩm' : 'Hiện sản phẩm'}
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
                                title="Lịch sử"
                              >
                                <History className="w-4 h-4" />
                              </button>
                            </HasPermission>

                            <HasPermission do="write:products">
                              <Link
                                href={`/admin/inventory?productId=${product.id}`}
                                className="p-2 bg-purple-50 text-purple-600 border border-purple-100 rounded-xl hover:bg-purple-100 hover:text-purple-700 transition-all"
                                title="Kho hàng"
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
                              title="Xem trên Web"
                            >
                              <Globe className="w-4 h-4" />
                            </Link>

                            <HasPermission do="write:products">
                              <Link
                                href={`/admin/products/${product.id}/edit`}
                                className="p-2 bg-blue-50 text-blue-600 border border-blue-100 rounded-xl hover:bg-blue-100 hover:text-blue-700 transition-all"
                                title="Chỉnh sửa"
                              >
                                <Edit className="w-4 h-4" />
                              </Link>
                            </HasPermission>

                            <HasPermission do="delete:products">
                              <button
                                onClick={() => deleteProduct(product.id)}
                                className="p-2 bg-red-50 text-red-600 border border-red-100 rounded-xl hover:bg-red-100 hover:text-red-700 transition-all"
                                title="Xóa"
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
                    Trước
                  </button>
                  <span className="text-sm font-bold text-zinc-500 tracking-widest uppercase">
                    Trang {page} / {totalPages}
                  </span>
                  <button
                    onClick={() => setPage(page + 1)}
                    disabled={page === totalPages}
                    className="px-5 py-2.5 bg-zinc-50 text-zinc-700 border border-zinc-200 rounded-xl hover:bg-zinc-100 transition-all font-bold disabled:opacity-50 disabled:hover:bg-zinc-50 text-sm"
                  >
                    Tiếp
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
