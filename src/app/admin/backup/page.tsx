'use client';

import { useEffect, useRef, useState } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import {
  Database,
  Download,
  RefreshCw,
  HardDrive,
  ShieldCheck,
  Plus,
  Clock,
  Trash2,
  ShieldAlert,
  UploadCloud,
  KeyRound,
  XCircle,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import { formatDateTime } from '@/lib/utils/date-utils';
import { HasPermission, useAdminAuth } from '@/contexts/AdminAuthContext';

interface BackupItem {
  id: string;
  fileName: string;
  size: string;
  createdAt: string;
  type: string;
}

interface AuditLogItem {
  id: number;
  action: string;
  fileName: string;
  adminName: string;
  createdAt: string;
}

export default function DatabaseBackupPage() {
  const [backups, setBackups] = useState<BackupItem[]>([]);
  const [tables, setTables] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const { hasPermission } = useAdminAuth();

  // Restore CSDL state
  const [showRestoreModal, setShowRestoreModal] = useState(false);
  const [restoreFile, setRestoreFile] = useState<File | null>(null);
  const [restorePassword, setRestorePassword] = useState('');
  const [restoreLoading, setRestoreLoading] = useState(false);
  const [restoreResults, setRestoreResults] = useState<any[] | null>(null);
  const [restoreSummary, setRestoreSummary] = useState<{
    successCount: number;
    errorCount: number;
    totalRows: number;
  } | null>(null);
  const [showRestoreDetails, setShowRestoreDetails] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchBackups();
  }, []);

  const fetchBackups = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/backup');
      const data = await res.json();
      if (res.ok && data.success) {
        setBackups(data.data.backups || []);
        setTables(data.data.tables || []);
        setAuditLogs(data.data.auditLogs || []);
      }
    } catch (e) {
      toast.error('Lỗi khi tải dữ liệu sao lưu');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateBackup = async () => {
    if (creating) return;
    setCreating(true);
    try {
      const res = await fetch('/api/admin/backup', { method: 'POST' });
      const data = await res.json();
      if (res.ok && data.success) {
        toast.success(data.message || 'Đã sao lưu CSDL thành công!');
        setBackups((prev) => [data.data, ...prev]);
        fetchBackups();
      } else {
        toast.error(data.message || 'Sao lưu CSDL thất bại');
      }
    } catch {
      toast.error('Lỗi kết nối khi sao lưu CSDL');
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteBackup = async (fileName: string) => {
    if (!confirm(`Bạn có chắc chắn muốn xóa vĩnh viễn file sao lưu ${fileName}?`)) return;
    try {
      const res = await fetch(`/api/admin/backup?fileName=${encodeURIComponent(fileName)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toast.success(`Đã xóa file ${fileName}`);
        setBackups((prev) => prev.filter((b) => b.fileName !== fileName));
        fetchBackups();
      } else {
        toast.error(data.message || 'Xóa file thất bại');
      }
    } catch {
      toast.error('Lỗi khi kết nối xóa file');
    }
  };

  const handleRestoreDB = async () => {
    if (!restoreFile) {
      toast.error('Vui lòng chọn file backup JSON');
      return;
    }
    if (!restorePassword.trim()) {
      toast.error('Vui lòng nhập mật khẩu xác nhận');
      return;
    }
    if (
      !confirm(
        '⚠️ CẢNH BÁO: Thao tác này sẽ XÓA TOÀN BỘ DỮ LIỆU HIỆN TẠI và nạp lại từ file backup!\n\nBạn chắc chắn muốn tiếp tục?'
      )
    )
      return;

    setRestoreLoading(true);
    setRestoreResults(null);
    setRestoreSummary(null);

    try {
      const formData = new FormData();
      formData.append('file', restoreFile);
      formData.append('password', restorePassword);

      const res = await fetch('/api/admin/backup/restore', { method: 'POST', body: formData });
      const data = await res.json();

      if (res.ok && data.success) {
        toast.success(data.message || 'Khôi phục CSDL thành công!');
        setRestoreResults(data.data?.results || []);
        setRestoreSummary({
          successCount: data.data?.successCount || 0,
          errorCount: data.data?.errorCount || 0,
          totalRows: data.data?.totalRowsRestored || 0,
        });
        fetchBackups();
      } else {
        toast.error(data.message || 'Khôi phục CSDL thất bại');
      }
    } catch {
      toast.error('Lỗi kết nối khi khôi phục CSDL');
    } finally {
      setRestoreLoading(false);
    }
  };

  if (!hasPermission('read:settings') && !hasPermission('write:settings')) {
    return (
      <AdminLayout>
        <div className="p-8 text-center bg-white rounded-2xl border border-zinc-200 shadow-xs max-w-lg mx-auto mt-12">
          <ShieldAlert className="w-12 h-12 text-rose-500 mx-auto mb-3" />
          <h2 className="text-lg font-bold text-zinc-900">Không có quyền truy cập</h2>
          <p className="text-xs text-zinc-500 mt-1">
            Tài khoản của bạn chưa được cấp quyền quản lý Sao lưu CSDL.
          </p>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-black text-zinc-900 tracking-tight flex items-center gap-3">
              <Database className="w-8 h-8 text-black" />
              <span>Quản lý Sao lưu CSDL (Database Backup)</span>
            </h1>
            <p className="mt-1 text-sm font-medium text-zinc-500">
              Quản lý các bản sao lưu an toàn CSDL MySQL và giám sát dung lượng kho dữ liệu.
            </p>
          </div>
          <HasPermission permission="write:settings">
            <button
              onClick={handleCreateBackup}
              disabled={creating}
              className="flex items-center gap-2 px-5 py-2.5 bg-black hover:bg-zinc-800 text-white text-sm font-bold rounded-xl shadow-sm transition-all disabled:opacity-50"
            >
              {creating ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <Plus className="w-4 h-4" />
              )}
              <span>{creating ? 'Đang sao lưu...' : 'Sao lưu ngay (Backup Now)'}</span>
            </button>
          </HasPermission>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white p-5 rounded-2xl border border-zinc-200 shadow-xs flex items-center gap-4">
            <div className="p-3 bg-emerald-50 rounded-xl text-emerald-600">
              <ShieldCheck size={24} />
            </div>
            <div>
              <div className="text-xs text-zinc-400 font-bold uppercase">Trạng thái CSDL</div>
              <div className="text-lg font-black text-emerald-600">Hoạt động bình thường</div>
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-zinc-200 shadow-xs flex items-center gap-4">
            <div className="p-3 bg-sky-50 rounded-xl text-sky-600">
              <HardDrive size={24} />
            </div>
            <div>
              <div className="text-xs text-zinc-400 font-bold uppercase">Tổng số bảng CSDL</div>
              <div className="text-xl font-black text-zinc-900">{tables.length || 99} Bảng</div>
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-zinc-200 shadow-xs flex items-center gap-4">
            <div className="p-3 bg-purple-50 rounded-xl text-purple-600">
              <Clock size={24} />
            </div>
            <div>
              <div className="text-xs text-zinc-400 font-bold uppercase">
                Tần suất sao lưu & Dọn dẹp
              </div>
              <div className="text-sm font-bold text-zinc-900">Tự động 00:00 Hàng ngày</div>
              <div className="text-[11px] font-medium text-purple-600 mt-0.5">
                Lưu trữ tối đa 30 ngày (Tự dọn dẹp file cũ)
              </div>
            </div>
          </div>
        </div>

        {/* Backups List Table */}
        <div className="bg-white rounded-2xl border border-zinc-200 shadow-xs overflow-hidden">
          <div className="px-6 py-4 border-b border-zinc-200 font-bold text-sm text-zinc-900 flex items-center justify-between">
            <span>Danh sách Bản sao lưu CSDL</span>
            <button onClick={fetchBackups} className="text-zinc-400 hover:text-zinc-900 p-1">
              <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
            </button>
          </div>

          <div className="divide-y divide-zinc-200 text-xs">
            {backups.map((bk) => (
              <div
                key={bk.id}
                className="p-4 sm:px-6 flex items-center justify-between hover:bg-zinc-50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`p-2.5 rounded-xl font-extrabold text-xs ${
                      bk.fileName.endsWith('.sql')
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {bk.fileName.endsWith('.sql') ? 'SQL' : 'JSON'}
                  </div>
                  <div>
                    <div className="font-bold text-sm text-zinc-900">{bk.fileName}</div>
                    <div className="text-zinc-500 text-[11px] flex items-center gap-3 mt-0.5">
                      <span>Loại: {bk.type}</span>
                      <span>•</span>
                      <span>Dung lượng: {bk.size}</span>
                      <span>•</span>
                      <span>Ngày tạo: {formatDateTime(bk.createdAt)}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <a
                    href={`/api/admin/backup/download?fileName=${encodeURIComponent(bk.fileName)}`}
                    download={bk.fileName}
                    onClick={() => toast.success(`Đang tải xuống bản sao lưu ${bk.fileName}...`)}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-black hover:bg-zinc-800 text-white text-xs font-bold rounded-xl transition-all shadow-xs"
                  >
                    <Download size={14} />
                    <span>Tải về</span>
                  </a>
                  <HasPermission permission="delete:settings">
                    <button
                      onClick={() => handleDeleteBackup(bk.fileName)}
                      className="p-2 text-zinc-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all"
                      title="Xóa file sao lưu"
                    >
                      <Trash2 size={16} />
                    </button>
                  </HasPermission>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ===== RESTORE CSDL SECTION ===== */}
        <HasPermission permission="delete:settings">
          <div className="bg-white rounded-2xl border-2 border-rose-200 shadow-xs overflow-hidden">
            {/* Header */}
            <div className="px-6 py-4 bg-rose-50 border-b border-rose-200 flex items-center justify-between">
              <span className="flex items-center gap-2 font-bold text-sm text-rose-700">
                <UploadCloud className="w-4 h-4" />
                Khôi phục CSDL từ File Sao lưu (1-Click Restore)
                <span className="ml-2 px-2 py-0.5 bg-rose-100 text-rose-600 text-[10px] font-black rounded-full uppercase tracking-wider">
                  Super Admin
                </span>
              </span>
              <button
                onClick={() => {
                  setShowRestoreModal(!showRestoreModal);
                  setRestoreResults(null);
                  setRestoreSummary(null);
                  setRestoreFile(null);
                  setRestorePassword('');
                }}
                className="text-xs font-bold text-rose-600 hover:text-rose-800 underline"
              >
                {showRestoreModal ? 'Đóng ▲' : 'Mở rộng ▼'}
              </button>
            </div>

            {showRestoreModal && (
              <div className="p-6 space-y-5">
                {/* Warning Banner */}
                <div className="flex items-start gap-3 p-4 bg-amber-50 border border-amber-200 rounded-xl">
                  <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                  <div className="text-xs text-amber-800">
                    <p className="font-black mb-1">⚠️ CẢNH BÁO NGHIÊM TRỌNG</p>
                    <p>
                      Thao tác khôi phục sẽ <strong>XÓA TOÀN BỘ DỮ LIỆU HIỆN TẠI</strong> và thay
                      thế bằng dữ liệu từ file backup. Hành động này{' '}
                      <strong>KHÔNG THỂ HOÀN TÁC</strong>. Chỉ thực hiện khi thực sự cần thiết (khôi
                      phục thảm họa).
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {/* File Upload */}
                  <div>
                    <label className="block text-xs font-bold text-zinc-700 mb-2">
                      <UploadCloud className="inline w-3.5 h-3.5 mr-1" />
                      Chọn File Backup JSON hoặc SQL
                    </label>
                    <div
                      onClick={() => fileInputRef.current?.click()}
                      className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all ${
                        restoreFile
                          ? 'border-emerald-400 bg-emerald-50'
                          : 'border-zinc-300 hover:border-zinc-500 bg-zinc-50'
                      }`}
                    >
                      {restoreFile ? (
                        <div className="space-y-1">
                          <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
                          <p className="text-sm font-bold text-emerald-700">{restoreFile.name}</p>
                          <p className="text-xs text-zinc-500">
                            {(restoreFile.size / 1024 / 1024).toFixed(2)} MB
                          </p>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setRestoreFile(null);
                              if (fileInputRef.current) fileInputRef.current.value = '';
                            }}
                            className="text-[11px] text-rose-500 hover:text-rose-700 underline"
                          >
                            Xóa file
                          </button>
                        </div>
                      ) : (
                        <div className="space-y-1">
                          <UploadCloud className="w-8 h-8 text-zinc-400 mx-auto" />
                          <p className="text-sm font-medium text-zinc-500">
                            Nhấn để chọn file .json hoặc .sql
                          </p>
                          <p className="text-xs text-zinc-400">
                            Hỗ trợ file JSON Dump và file SQL Snapshot
                          </p>
                        </div>
                      )}
                    </div>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".json,.sql"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) setRestoreFile(f);
                      }}
                    />
                  </div>

                  {/* Password confirm */}
                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-bold text-zinc-700 mb-2">
                        <KeyRound className="inline w-3.5 h-3.5 mr-1" />
                        Mật khẩu xác nhận (Tài khoản Admin hiện tại)
                      </label>
                      <input
                        type="password"
                        value={restorePassword}
                        onChange={(e) => setRestorePassword(e.target.value)}
                        placeholder="Nhập mật khẩu Super Admin..."
                        className="w-full px-4 py-3 border border-zinc-300 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-rose-300 focus:border-rose-400 transition"
                      />
                      <p className="text-[11px] text-zinc-400 mt-1">
                        Bắt buộc nhập đúng mật khẩu tài khoản Super Admin hiện đang đăng nhập để xác
                        nhận quyền khôi phục.
                      </p>
                    </div>

                    <button
                      onClick={handleRestoreDB}
                      disabled={restoreLoading || !restoreFile || !restorePassword}
                      className="w-full flex items-center justify-center gap-2 px-5 py-3 bg-rose-600 hover:bg-rose-700 disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-black rounded-xl shadow-sm transition-all"
                    >
                      {restoreLoading ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Đang khôi phục CSDL...</span>
                        </>
                      ) : (
                        <>
                          <UploadCloud className="w-4 h-4" />
                          <span>Bắt đầu Khôi phục CSDL</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Restore Results */}
                {restoreSummary && (
                  <div className="border border-zinc-200 rounded-xl overflow-hidden">
                    <div
                      className={`px-5 py-4 flex items-center justify-between ${restoreSummary.errorCount > 0 ? 'bg-amber-50' : 'bg-emerald-50'}`}
                    >
                      <div className="flex items-center gap-3">
                        {restoreSummary.errorCount === 0 ? (
                          <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                        ) : (
                          <AlertTriangle className="w-5 h-5 text-amber-600" />
                        )}
                        <div>
                          <p className="text-sm font-black text-zinc-900">
                            Khôi phục hoàn tất: {restoreSummary.successCount} bảng thành công,{' '}
                            {restoreSummary.errorCount} lỗi
                          </p>
                          <p className="text-xs text-zinc-500 mt-0.5">
                            Tổng {restoreSummary.totalRows.toLocaleString()} dòng dữ liệu đã được
                            khôi phục
                          </p>
                        </div>
                      </div>
                      <button
                        onClick={() => setShowRestoreDetails(!showRestoreDetails)}
                        className="flex items-center gap-1 text-xs font-bold text-zinc-600 hover:text-zinc-900"
                      >
                        Chi tiết{' '}
                        {showRestoreDetails ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                      </button>
                    </div>

                    {showRestoreDetails && restoreResults && (
                      <div className="divide-y divide-zinc-100 max-h-60 overflow-y-auto text-xs">
                        {restoreResults.map((r: any) => (
                          <div
                            key={r.table}
                            className="px-5 py-2.5 flex items-center justify-between"
                          >
                            <span className="font-mono text-zinc-700">{r.table}</span>
                            <div className="flex items-center gap-3">
                              {r.status === 'ok' ? (
                                <span className="text-emerald-600 font-bold">
                                  {r.rowsRestored.toLocaleString()} dòng ✓
                                </span>
                              ) : (
                                <span className="text-rose-600 font-bold">Lỗi: {r.error}</span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </HasPermission>

        {/* Audit Action Logs */}

        <div className="bg-white rounded-2xl border border-zinc-200 shadow-xs overflow-hidden">
          <div className="px-6 py-4 border-b border-zinc-200 font-bold text-sm text-zinc-900 flex items-center justify-between">
            <span className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-purple-600" />
              Lịch sử thao tác sao lưu & dọn dẹp (Audit Action Logs)
            </span>
            <span className="text-xs font-normal text-zinc-400">15 thao tác gần nhất</span>
          </div>

          <div className="divide-y divide-zinc-100 text-xs">
            {auditLogs.length > 0 ? (
              auditLogs.map((log) => (
                <div
                  key={log.id}
                  className="p-4 sm:px-6 flex items-center justify-between hover:bg-zinc-50/80 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${
                        log.action === 'CREATE_DB_BACKUP'
                          ? 'bg-emerald-100 text-emerald-800'
                          : log.action === 'DELETE_DB_BACKUP'
                            ? 'bg-rose-100 text-rose-800'
                            : log.action === 'RESTORE_DB_BACKUP'
                              ? 'bg-purple-100 text-purple-800'
                              : log.action === 'RESTORE_DB_BACKUP_FAILED'
                                ? 'bg-red-100 text-red-800'
                                : 'bg-sky-100 text-sky-800'
                      }`}
                    >
                      {log.action === 'CREATE_DB_BACKUP'
                        ? 'Tạo mới'
                        : log.action === 'DELETE_DB_BACKUP'
                          ? 'Xóa file'
                          : log.action === 'RESTORE_DB_BACKUP'
                            ? '⚡ Khôi phục'
                            : log.action === 'RESTORE_DB_BACKUP_FAILED'
                              ? '❌ KP Thất bại'
                              : 'Tải về'}
                    </span>
                    <div>
                      <div className="font-bold text-zinc-900">{log.fileName}</div>
                      <div className="text-zinc-500 text-[11px] mt-0.5">
                        Thực hiện bởi:{' '}
                        <span className="font-semibold text-zinc-700">{log.adminName}</span>
                      </div>
                    </div>
                  </div>
                  <div className="text-right text-zinc-400 text-[11px] font-medium">
                    {formatDateTime(log.createdAt)}
                  </div>
                </div>
              ))
            ) : (
              <div className="py-8 text-center text-zinc-400 font-medium">
                Chưa có lịch sử thao tác sao lưu nào được ghi nhận.
              </div>
            )}
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
