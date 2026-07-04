'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import AdminLayout from '@/components/admin/AdminLayout';
import { formatDateTime } from '@/lib/utils/date-utils';
import {
  Plus,
  Edit,
  Trash2,
  Eye,
  Clock,
  CheckCircle,
  XCircle,
  History,
  ToggleLeft,
  ToggleRight,
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import { HasPermission } from '@/contexts/AdminAuthContext';
import AuditLogModal from '@/components/admin/AuditLogModal';
import TableSkeleton from '@/components/admin/TableSkeleton';
import { CheckSquare, Square, X } from 'lucide-react';

interface FlashSale {
  id: number;
  name: string;
  description: string;
  start_time: string;
  end_time: string;
  is_active: number;
  created_at: string;
}

export default function FlashSalesAdminPage() {
  const [flashSales, setFlashSales] = useState<FlashSale[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [now, setNow] = useState(new Date());

  // Audit Log State
  const [logModal, setLogModal] = useState<{
    isOpen: boolean;
    saleId: number | null;
    saleName: string;
  }>({
    isOpen: false,
    saleId: null,
    saleName: '',
  });

  const openLogs = (id: number, name: string) => {
    setLogModal({ isOpen: true, saleId: id, saleName: name });
  };

  useEffect(() => {
    fetchFlashSales();

    const timer = setInterval(() => {
      setNow(new Date());
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  const fetchFlashSales = async () => {
    try {
      const response = await fetch('/api/admin/flash-sales');
      const result = await response.json();
      if (result.success) {
        setFlashSales(result.data);
      }
    } catch (error) {
      console.error('Error fetching flash sales:', error);
    } finally {
      setLoading(false);
    }
  };

  const deleteFlashSale = async (id: number) => {
    if (!confirm('Bạn có chắc chắn muốn xóa đợt Flash Sale này không?')) return;

    try {
      const response = await fetch(`/api/admin/flash-sales/${id}`, {
        method: 'DELETE',
      });
      if (response.ok) {
        toast.success('Đã xóa Flash Sale!');
        setFlashSales(flashSales.filter((fs) => fs.id !== id));
      } else {
        toast.error('Lỗi khi xóa');
      }
    } catch (error) {
      console.error('Error deleting flash sale:', error);
    }
  };

  const toggleStatus = async (id: number, currentStatus: number) => {
    try {
      const response = await fetch(`/api/admin/flash-sales/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: currentStatus === 1 ? 0 : 1 }),
      });
      if (response.ok) {
        toast.success('Đã cập nhật trạng thái!');
        fetchFlashSales();
      }
    } catch (error) {
      console.error('Error toggling status:', error);
    }
  };

  const handleBulkAction = async (action: 'delete' | 'status', value?: any) => {
    if (action === 'delete' && !confirm(`Bạn có chắc muốn xóa ${selectedIds.length} chương trình?`))
      return;

    try {
      const response = await fetch('/api/admin/flash-sales/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: selectedIds, action, value }),
      });
      if (response.ok) {
        toast.success('Thực hiện thành công');
        setSelectedIds([]);
        fetchFlashSales();
      }
    } catch (error) {
      console.error('Error in bulk action:', error);
      toast.error('Lỗi khi thực hiện hành động hàng loạt');
    }
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === flashSales.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(flashSales.map((fs) => fs.id));
    }
  };

  const toggleSelect = (id: number) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter((i) => i !== id));
    } else {
      setSelectedIds([...selectedIds, id]);
    }
  };

  const getStatus = (fs: FlashSale) => {
    const start = new Date(fs.start_time);
    const end = new Date(fs.end_time);

    if (fs.is_active === 0)
      return {
        label: 'Vô hiệu hóa',
        color: 'bg-rose-50 text-rose-700 border-rose-100/60',
        icon: <XCircle className="w-4 h-4" />,
      };
    if (now < start)
      return {
        label: 'Sắp diễn ra',
        color: 'bg-amber-50 text-amber-700 border-amber-100/60',
        icon: <Clock className="w-4 h-4" />,
      };
    if (now > end)
      return {
        label: 'Đã kết thúc',
        color: 'bg-zinc-100 text-zinc-600 border-zinc-200/60',
        icon: <CheckCircle className="w-4 h-4" />,
      };
    return {
      label: 'Đang diễn ra',
      color: 'bg-emerald-50 text-emerald-700 border-emerald-100/60',
      icon: <Plus className="w-4 h-4 animate-pulse" />,
    };
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold">Quản lý Flash Sales</h1>
            <p className="text-zinc-500">Tạo và quản lý các chương trình giảm giá chớp nhoáng</p>
          </div>
          <div className="flex items-center gap-3">
            <HasPermission do="write:flash_sales">
              <Link
                href="/admin/flash-sales/new"
                className="flex items-center gap-2 px-6 py-3 bg-black text-white rounded-xl hover:bg-zinc-800 transition-all font-bold shadow-lg shadow-zinc-200"
              >
                <Plus className="w-5 h-5" />
                Tạo mới Flash Sale
              </Link>
            </HasPermission>
          </div>
        </div>

        {/* Bulk Action Bar */}
        {selectedIds.length > 0 && (
          <div className="sticky top-4 z-40 bg-zinc-900 text-white p-4 rounded-2xl shadow-2xl flex items-center justify-between animate-in fade-in slide-in-from-top-4 duration-300">
            <div className="flex items-center gap-4">
              <span className="bg-zinc-800 px-3 py-1 rounded-lg text-sm font-bold text-zinc-400">
                {selectedIds.length} chương trình đã chọn
              </span>
              <div className="h-4 w-px bg-zinc-700" />
              <button
                onClick={() => handleBulkAction('status', true)}
                className="text-sm font-bold hover:text-zinc-400 transition-colors flex items-center gap-2"
              >
                Kích hoạt
              </button>
              <button
                onClick={() => handleBulkAction('status', false)}
                className="text-sm font-bold hover:text-zinc-400 transition-colors flex items-center gap-2"
              >
                Tạm dừng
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

        <div className="bg-white rounded-3xl shadow-sm border border-zinc-100 overflow-x-auto">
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
                      {selectedIds.length === flashSales.length && flashSales.length > 0 ? (
                        <CheckSquare className="w-5 h-5 text-zinc-600" />
                      ) : (
                        <Square className="w-5 h-5" />
                      )}
                    </button>
                  </th>
                  <th className="px-6 py-4 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                    Tên chương trình
                  </th>
                  <th className="px-6 py-4 text-left text-[11px] font-bold text-zinc-500 uppercase tracking-widest">
                    Thời gian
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
                {flashSales.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-4 text-center text-zinc-400 italic">
                      Chưa có đợt Flash Sale nào
                    </td>
                  </tr>
                ) : (
                  flashSales.map((fs) => {
                    const status = getStatus(fs);
                    return (
                      <tr
                        key={fs.id}
                        className="hover:bg-zinc-50/50 transition-colors border-b last:border-0 border-zinc-100"
                      >
                        <td className="px-6 py-4 w-12">
                          <button
                            onClick={() => toggleSelect(fs.id)}
                            className="text-zinc-300 hover:text-zinc-900 transition-colors"
                          >
                            {selectedIds.includes(fs.id) ? (
                              <CheckSquare className="w-5 h-5 text-zinc-600" />
                            ) : (
                              <Square className="w-5 h-5" />
                            )}
                          </button>
                        </td>
                        <td className="px-6 py-4">
                          <div className="font-medium text-zinc-900">{fs.name}</div>
                          <div className="text-xs text-zinc-500 truncate max-w-xs">
                            {fs.description}
                          </div>
                        </td>
                        <td className="px-6 py-4 text-sm text-zinc-500">
                          <div>Bắt đầu: {formatDateTime(fs.start_time)}</div>
                          <div>Kết thúc: {formatDateTime(fs.end_time)}</div>
                        </td>
                        <td className="px-6 py-4">
                          <span
                            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${status.color}`}
                          >
                            {status.icon}
                            {status.label}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex flex-col items-end gap-2">
                            <div className="flex items-center justify-end gap-2">
                              <HasPermission do="write:flash_sales">
                                <button
                                  onClick={() => toggleStatus(fs.id, fs.is_active)}
                                  className={`p-2 border rounded-xl transition-all ${
                                    fs.is_active === 1
                                      ? 'bg-emerald-50 text-emerald-600 border-emerald-100 hover:bg-emerald-100 hover:text-emerald-700'
                                      : 'bg-amber-50 text-amber-600 border-amber-100 hover:bg-amber-100 hover:text-amber-700'
                                  }`}
                                  title={fs.is_active === 1 ? 'Vô hiệu hóa' : 'Kích hoạt'}
                                >
                                  {fs.is_active === 1 ? (
                                    <ToggleRight className="w-4 h-4" />
                                  ) : (
                                    <ToggleLeft className="w-4 h-4" />
                                  )}
                                </button>
                              </HasPermission>

                              <HasPermission do="view:audit_logs">
                                <button
                                  onClick={() => openLogs(fs.id, fs.name)}
                                  className="p-2 bg-indigo-50 text-indigo-600 border border-indigo-100 rounded-xl hover:bg-indigo-100 hover:text-indigo-700 transition-all"
                                  title="Xem nhật ký"
                                >
                                  <History className="w-4 h-4" />
                                </button>
                              </HasPermission>

                              <HasPermission do="write:flash_sales">
                                <Link
                                  href="/admin/flash-sales/new"
                                  className="p-2 bg-emerald-50 text-emerald-600 border border-emerald-100 rounded-xl hover:bg-emerald-100 hover:text-emerald-700 transition-all"
                                  title="Tạo mới Flash Sale"
                                >
                                  <Plus className="w-4 h-4" />
                                </Link>
                              </HasPermission>
                            </div>

                            <div className="flex items-center justify-end gap-2">
                              <Link
                                href={`/flash-sale/${fs.id}`}
                                target="_blank"
                                className="p-2 bg-sky-50 text-sky-600 border border-sky-100 rounded-xl hover:bg-sky-100 hover:text-sky-700 transition-all"
                                title="Xem trên website"
                              >
                                <Eye className="w-4 h-4" />
                              </Link>

                              <HasPermission do="write:flash_sales">
                                <Link
                                  href={`/admin/flash-sales/${fs.id}`}
                                  className="p-2 bg-blue-50 text-blue-600 border border-blue-100 rounded-xl hover:bg-blue-100 hover:text-blue-700 transition-all"
                                  title="Chỉnh sửa"
                                >
                                  <Edit className="w-4 h-4" />
                                </Link>
                              </HasPermission>

                              <HasPermission do="delete:flash_sales">
                                <button
                                  onClick={() => deleteFlashSale(fs.id)}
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
                    );
                  })
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <AuditLogModal
        isOpen={logModal.isOpen}
        onClose={() => setLogModal({ ...logModal, isOpen: false })}
        entityType="flash_sales"
        entityId={logModal.saleId || ''}
        title={`Flash Sale: ${logModal.saleName}`}
      />
    </AdminLayout>
  );
}
