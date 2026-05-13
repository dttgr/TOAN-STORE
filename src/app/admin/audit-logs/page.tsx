'use client';

import { useState, useEffect } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import { format } from 'date-fns';
import { vi } from 'date-fns/locale';
import { Search, Filter, History, User, Activity, Globe } from 'lucide-react';
import { toast } from 'react-hot-toast';

interface AuditLog {
  id: number;
  action: string;
  entityType: string;
  entityId: string;
  oldValues: any;
  newValues: any;
  ipAddress: string;
  userAgent: string;
  createdAt: string;
  adminName: string;
  adminUsername: string;
}

export default function AuditLogsPage() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [module, setModule] = useState('all');

  useEffect(() => {
    fetchLogs();
  }, [page, module]);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '50',
        module,
      });
      if (search) params.append('search', search);

      const res = await fetch(`/api/admin/audit-logs?${params}`);
      const data = await res.json();
      if (data.success) {
        setLogs(data.data);
        setTotalPages(data.pagination.totalPages);
      }
    } catch (error) {
      console.error('Failed to fetch audit logs:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchLogs();
  };

  return (
    <AdminLayout>
      <div className="space-y-6 pb-20">
        <div>
          <h1 className="text-3xl font-extrabold text-zinc-900 tracking-tight">Audit Logs</h1>
          <p className="text-zinc-500 mt-1">
            Nhật ký chi tiết các hành động và thay đổi hệ thống của nhân viên.
          </p>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <form onSubmit={handleSearch} className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                placeholder="Tìm kếm nhân viên, sản phẩm hoặc hành động..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-11 pr-4 py-3 bg-gray-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-black outline-none transition-all"
              />
            </div>
            <div className="w-full md:w-64 relative">
              <Filter className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
              <select
                value={module}
                onChange={(e) => setModule(e.target.value)}
                className="w-full pl-11 pr-4 py-3 bg-gray-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-black outline-none appearance-none cursor-pointer"
              >
                <option value="all">Tất cả module</option>
                <option value="products">Sản phẩm</option>
                <option value="orders">Đơn hàng</option>
                <option value="settings">Cài đặt</option>
                <option value="users">Người dùng</option>
                <option value="auth">Xác thực</option>
                <option value="flash-sales">Flash Sales</option>
              </select>
            </div>
            <button
              type="submit"
              className="px-6 py-3 bg-black text-white rounded-xl hover:bg-zinc-800 transition-colors font-bold"
            >
              Lọc kết quả
            </button>
          </form>
        </div>

        {/* Logs List */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          {loading ? (
            <div className="p-20 text-center">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-zinc-900"></div>
              <p className="mt-4 text-zinc-500">Đang tải nhật ký...</p>
            </div>
          ) : logs.length === 0 ? (
            <div className="p-20 text-center">
              <History className="w-12 h-12 text-gray-300 mx-auto mb-4" />
              <p className="text-zinc-500">Không tìm thấy nhật ký nào khớp với bộ lọc.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-100">
                    <th className="px-6 py-4 text-left text-xs font-bold text-gray-400 uppercase tracking-widest">
                      Thời gian
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-bold text-gray-400 uppercase tracking-widest">
                      Nhân viên
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-bold text-gray-400 uppercase tracking-widest">
                      Hành động / Module
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-bold text-gray-400 uppercase tracking-widest">
                      Địa chỉ IP
                    </th>
                    <th className="px-6 py-4 text-right text-xs font-bold text-gray-400 uppercase tracking-widest">
                      Chi tiết
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {logs.map((log) => (
                    <tr key={log.id} className="hover:bg-zinc-50 transition-colors group">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-zinc-900">
                          {format(new Date(log.createdAt), 'HH:mm:ss', { locale: vi })}
                        </div>
                        <div className="text-xs text-gray-400">
                          {format(new Date(log.createdAt), 'dd/MM/yyyy', { locale: vi })}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-zinc-100 flex items-center justify-center">
                            <User className="w-4 h-4 text-zinc-500" />
                          </div>
                          <div>
                            <div className="text-sm font-bold text-zinc-900">{log.adminName}</div>
                            <div className="text-xs text-gray-400">@{log.adminUsername}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <span
                            className={`w-2 h-2 rounded-full ${getActionColor(log.action)}`}
                          ></span>
                          <span className="text-sm font-medium text-zinc-900 capitalize">
                            {log.action.replace('_', ' ')}
                          </span>
                        </div>
                        <div className="text-xs text-zinc-500 mt-1">
                          <span className="font-bold uppercase text-[9px] bg-zinc-100 px-1.5 py-0.5 rounded text-zinc-400 border border-zinc-200">
                            {log.entityType}
                          </span>
                          {log.entityId && (
                            <span className="ml-2 font-mono">ID: {log.entityId}</span>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2 text-xs text-zinc-500">
                          <Globe className="w-3.5 h-3.5 opacity-40" />
                          <span>{log.ipAddress}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button
                          className="p-2 text-zinc-400 hover:text-black hover:bg-zinc-100 rounded-lg transition-all"
                          title="Xem chi tiết JSON"
                          onClick={() => {
                            console.log('Old:', log.oldValues);
                            console.log('New:', log.newValues);
                            toast(`Hành động: ${log.action}\nXem chi tiết ở Console`, {
                              icon: 'ℹ️',
                            });
                          }}
                        >
                          <Activity className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="px-6 py-4 bg-zinc-50 border-t border-gray-100 flex items-center justify-between">
              <p className="text-sm text-zinc-500">
                Trang {page} / {totalPages}
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="px-4 py-2 border border-zinc-200 rounded-xl bg-white text-sm font-bold disabled:opacity-50 hover:bg-gray-50"
                >
                  Trước
                </button>
                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="px-4 py-2 border border-zinc-200 rounded-xl bg-white text-sm font-bold disabled:opacity-50 hover:bg-gray-50"
                >
                  Tiếp theo
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}

function getActionColor(action: string) {
  if (action.includes('delete')) return 'bg-red-500';
  if (action.includes('create') || action.includes('add')) return 'bg-green-500';
  if (action.includes('update') || action.includes('edit')) return 'bg-blue-500';
  if (action.includes('login')) return 'bg-purple-500';
  return 'bg-gray-400';
}
