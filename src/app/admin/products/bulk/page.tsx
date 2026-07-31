'use client';

import React, { useState, useRef, useEffect } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import Link from 'next/link';
import {
  Upload,
  FileUp,
  Download,
  Table,
  Save,
  RefreshCw,
  CheckCircle2,
  Search,
} from 'lucide-react';
import { toast } from 'react-hot-toast';

interface ImportResult {
  imported: number;
  skipped: number;
  total: number;
  errors: string[];
}

interface ProductRow {
  id: number;
  name: string;
  sku: string;
  priceCache: number | string;
  msrpPrice?: number | string;
  isActive: number;
  isModified?: boolean;
}

export default function BulkPage() {
  const [activeTab, setActiveTab] = useState<'editor' | 'import'>('editor');

  // Bulk Import state
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [error, setError] = useState('');
  const [exporting, setExporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Spreadsheet Editor state
  const [products, setProducts] = useState<ProductRow[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [savingBulk, setSavingBulk] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const fetchProducts = async () => {
    setLoadingProducts(true);
    try {
      const res = await fetch('/api/admin/products?limit=100', { cache: 'no-store' });
      const data = await res.json();
      if (data.success) {
        setProducts(data.data.map((p: any) => ({ ...p, isModified: false })));
      }
    } catch (e) {
      console.error(e);
      toast.error('Lỗi khi tải danh sách sản phẩm');
    } finally {
      setLoadingProducts(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'editor') {
      fetchProducts();
    }
  }, [activeTab]);

  const handleCellChange = (id: number, field: keyof ProductRow, value: any) => {
    setProducts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, [field]: value, isModified: true } : p))
    );
  };

  const handleSaveAll = async () => {
    const modifiedItems = products.filter((p) => p.isModified);
    if (modifiedItems.length === 0) {
      toast.error('Không có sản phẩm nào thay đổi');
      return;
    }

    setSavingBulk(true);
    try {
      let updatedCount = 0;
      for (const item of modifiedItems) {
        const res = await fetch(`/api/admin/products/${item.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: item.name,
            sku: item.sku,
            price_cache: Number(item.priceCache),
            msrp_price: Number(item.msrpPrice || item.priceCache),
            is_active: item.isActive ? 1 : 0,
          }),
        });
        if (res.ok) updatedCount++;
      }

      toast.success(`Đã lưu thành công ${updatedCount}/${modifiedItems.length} sản phẩm!`);
      fetchProducts();
    } catch (e) {
      console.error(e);
      toast.error('Lỗi khi lưu sản phẩm');
    } finally {
      setSavingBulk(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (selected) {
      const validTypes = [
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'application/vnd.ms-excel',
        'text/csv',
      ];
      if (!validTypes.includes(selected.type) && !selected.name.match(/\.(xlsx|xls|csv)$/i)) {
        setError('Vui lòng chọn file Excel (.xlsx, .xls) hoặc CSV');
        return;
      }
      setFile(selected);
      setError('');
      setResult(null);
    }
  };

  const handleImport = async () => {
    if (!file) return;
    setUploading(true);
    setError('');
    setResult(null);

    try {
      const formData = new FormData();
      formData.append('file', file);
      const response = await fetch('/api/admin/products/bulk', {
        method: 'POST',
        body: formData,
      });
      const data = await response.json();
      if (data.success) {
        setResult(data.data);
        setFile(null);
        if (fileInputRef.current) fileInputRef.current.value = '';
        toast.success('Import file thành công!');
      } else {
        setError(data.message);
      }
    } catch (err) {
      setError('Lỗi khi upload file. Vui lòng thử lại.');
    } finally {
      setUploading(false);
    }
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      const response = await fetch('/api/admin/products/bulk');
      if (!response.ok) throw new Error('Export failed');
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `products_export_${new Date().toISOString().slice(0, 10)}.xlsx`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast.success('Đã xuất file Excel thành công!');
    } catch (err) {
      setError('Lỗi khi xuất file. Vui lòng thử lại.');
    } finally {
      setExporting(false);
    }
  };

  const filteredProducts = products.filter(
    (p) =>
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.sku.toLowerCase().includes(searchTerm.toLowerCase())
  );
  const modifiedCount = products.filter((p) => p.isModified).length;

  return (
    <AdminLayout>
      <div className="space-y-6 pb-20">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <Link href="/admin/products" className="text-gray-400 hover:text-gray-600 text-sm">
                ← Quản lý Sản phẩm
              </Link>
            </div>
            <h1 className="text-3xl font-extrabold text-zinc-900 tracking-tight">
              Quản Lý Hàng Loạt & Bulk Editor
            </h1>
            <p className="mt-1 text-sm text-zinc-500">
              Chỉnh sửa giá/tồn kho trực tiếp dạng bảng Excel hoặc Import/Export file dữ liệu.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab('editor')}
              className={`px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 transition-all ${
                activeTab === 'editor'
                  ? 'bg-zinc-900 text-white shadow-md'
                  : 'bg-white text-zinc-700 border hover:bg-gray-50'
              }`}
            >
              <Table className="w-4 h-4" />
              Spreadsheet Bulk Editor
            </button>
            <button
              onClick={() => setActiveTab('import')}
              className={`px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 transition-all ${
                activeTab === 'import'
                  ? 'bg-zinc-900 text-white shadow-md'
                  : 'bg-white text-zinc-700 border hover:bg-gray-50'
              }`}
            >
              <Upload className="w-4 h-4" />
              Import / Export File
            </button>
          </div>
        </div>

        {/* Tab 1: Interactive Spreadsheet Editor */}
        {activeTab === 'editor' && (
          <div className="bg-white rounded-2xl shadow-sm border border-zinc-100 p-6 space-y-4">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-b border-zinc-100 pb-4">
              <div className="relative w-full sm:w-80">
                <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Lọc tên hoặc mã SKU..."
                  className="w-full pl-9 pr-4 py-2 text-sm border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-zinc-900"
                />
              </div>

              <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
                <button
                  onClick={fetchProducts}
                  disabled={loadingProducts}
                  className="p-2 text-zinc-600 hover:text-zinc-900 border rounded-xl hover:bg-gray-50"
                  title="Tải lại danh sách"
                >
                  <RefreshCw className={`w-4 h-4 ${loadingProducts ? 'animate-spin' : ''}`} />
                </button>

                <button
                  onClick={handleSaveAll}
                  disabled={savingBulk || modifiedCount === 0}
                  className="flex items-center gap-2 px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-sm shadow-md transition-all disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  {savingBulk ? 'Đang lưu...' : `Lưu tất cả (${modifiedCount})`}
                </button>
              </div>
            </div>

            {loadingProducts ? (
              <div className="py-12 text-center text-zinc-500">Đang tải danh sách sản phẩm...</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-zinc-50 border-b border-zinc-200 text-xs font-extrabold text-zinc-500 uppercase tracking-wider">
                      <th className="p-3">ID</th>
                      <th className="p-3">Tên sản phẩm</th>
                      <th className="p-3">Mã SKU</th>
                      <th className="p-3">Giá bán (VND)</th>
                      <th className="p-3">Giá niêm yết (MSRP)</th>
                      <th className="p-3 text-center">Trạng thái</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100 text-sm">
                    {filteredProducts.map((p) => (
                      <tr
                        key={p.id}
                        className={`hover:bg-zinc-50/80 transition-colors ${
                          p.isModified ? 'bg-amber-50/50 font-medium' : ''
                        }`}
                      >
                        <td className="p-3 text-xs text-zinc-400 font-mono">#{p.id}</td>
                        <td className="p-3">
                          <input
                            type="text"
                            value={p.name}
                            onChange={(e) => handleCellChange(p.id, 'name', e.target.value)}
                            className="w-full px-2.5 py-1.5 border border-transparent hover:border-zinc-200 focus:border-zinc-900 rounded-lg text-sm bg-transparent focus:bg-white"
                          />
                        </td>
                        <td className="p-3">
                          <input
                            type="text"
                            value={p.sku}
                            onChange={(e) => handleCellChange(p.id, 'sku', e.target.value)}
                            className="w-28 px-2.5 py-1.5 border border-transparent hover:border-zinc-200 focus:border-zinc-900 rounded-lg text-xs font-mono bg-transparent focus:bg-white"
                          />
                        </td>
                        <td className="p-3">
                          <input
                            type="number"
                            value={p.priceCache}
                            onChange={(e) => handleCellChange(p.id, 'priceCache', e.target.value)}
                            className="w-32 px-2.5 py-1.5 border border-transparent hover:border-zinc-200 focus:border-zinc-900 rounded-lg text-sm font-semibold text-emerald-600 bg-transparent focus:bg-white"
                          />
                        </td>
                        <td className="p-3">
                          <input
                            type="number"
                            value={p.msrpPrice || ''}
                            onChange={(e) => handleCellChange(p.id, 'msrpPrice', e.target.value)}
                            className="w-32 px-2.5 py-1.5 border border-transparent hover:border-zinc-200 focus:border-zinc-900 rounded-lg text-xs text-zinc-400 bg-transparent focus:bg-white"
                          />
                        </td>
                        <td className="p-3 text-center">
                          <input
                            type="checkbox"
                            checked={Boolean(p.isActive)}
                            onChange={(e) =>
                              handleCellChange(p.id, 'isActive', e.target.checked ? 1 : 0)
                            }
                            className="w-4 h-4 accent-zinc-900 rounded cursor-pointer"
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Tab 2: File Import/Export */}
        {activeTab === 'import' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl shadow-sm border border-zinc-100 p-6">
              <h2 className="text-lg font-bold mb-4 flex items-center gap-2 text-zinc-900">
                <Upload className="w-5 h-5 text-zinc-600" />
                Import Sản Phẩm
              </h2>

              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-zinc-200 rounded-2xl p-8 text-center cursor-pointer hover:border-black hover:bg-gray-50 transition-colors"
              >
                <FileUp className="w-10 h-10 text-gray-400 mx-auto mb-3" />
                {file ? (
                  <p className="text-sm font-medium text-zinc-900">
                    {file.name} ({(file.size / 1024).toFixed(1)} KB)
                  </p>
                ) : (
                  <>
                    <p className="text-sm text-gray-600">Click để chọn file hoặc kéo thả vào đây</p>
                    <p className="text-xs text-gray-400 mt-1">.xlsx, .xls, .csv</p>
                  </>
                )}
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={handleFileChange}
                className="hidden"
              />

              {error && (
                <div className="mt-4 p-3 bg-red-50 text-red-700 text-sm rounded-xl font-medium">
                  {error}
                </div>
              )}

              <button
                onClick={handleImport}
                disabled={!file || uploading}
                className="w-full mt-4 py-3 bg-zinc-900 text-white rounded-xl font-bold hover:bg-zinc-800 transition-colors disabled:opacity-50"
              >
                {uploading ? 'Đang import...' : 'Bắt đầu Import'}
              </button>

              {result && (
                <div className="mt-4 p-4 bg-emerald-50 border border-emerald-100 rounded-xl space-y-2">
                  <div className="flex items-center gap-2 text-emerald-800 font-bold text-sm">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Import thành công {result.imported} sản phẩm!</span>
                  </div>
                  <p className="text-xs text-emerald-700">Đã bỏ qua: {result.skipped} sản phẩm</p>
                </div>
              )}
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-zinc-100 p-6 flex flex-col justify-between">
              <div>
                <h2 className="text-lg font-bold mb-4 flex items-center gap-2 text-zinc-900">
                  <Download className="w-5 h-5 text-zinc-600" />
                  Export File Sản Phẩm
                </h2>
                <p className="text-sm text-zinc-500 leading-relaxed">
                  Xuất toàn bộ danh sách sản phẩm hiện tại trong hệ thống ra file Excel (.xlsx) để
                  phục vụ lưu trữ hoặc chỉnh sửa ngoại tuyến.
                </p>
              </div>

              <button
                onClick={handleExport}
                disabled={exporting}
                className="w-full mt-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold transition-all shadow-md disabled:opacity-50 flex items-center justify-center gap-2"
              >
                <Download className="w-4 h-4" />
                {exporting ? 'Đang xuất file...' : 'Tải Xuất File Excel'}
              </button>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
