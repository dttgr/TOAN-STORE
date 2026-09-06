'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Download,
  Loader2,
  CheckCircle2,
  XCircle,
  RefreshCw,
  ChevronDown,
  ChevronUp,
  FileSpreadsheet,
} from 'lucide-react';
import { formatDateTime } from '@/lib/utils/date-utils';

interface ExportJob {
  id: number;
  type: string;
  status: 'pending' | 'processing' | 'done' | 'failed';
  file_name: string | null;
  total_rows: number;
  error_message: string | null;
  admin_name: string;
  created_at: string;
  completed_at: string | null;
  downloadUrl: string | null;
}

const TYPE_LABELS: Record<string, string> = {
  orders: 'Đơn hàng',
  users: 'Khách hàng',
  inventory: 'Kho hàng',
  products: 'Sản phẩm',
  suppliers: 'Nhà cung cấp',
  'purchase-orders': 'Đơn nhập hàng',
};

const STATUS_MAP = {
  pending: {
    label: 'Chờ xử lý',
    cls: 'bg-zinc-100 text-zinc-600',
    icon: <Loader2 size={12} className="animate-spin" />,
  },
  processing: {
    label: 'Đang xử lý',
    cls: 'bg-sky-100 text-sky-700',
    icon: <Loader2 size={12} className="animate-spin" />,
  },
  done: {
    label: 'Hoàn tất',
    cls: 'bg-emerald-100 text-emerald-700',
    icon: <CheckCircle2 size={12} />,
  },
  failed: { label: 'Thất bại', cls: 'bg-rose-100 text-rose-700', icon: <XCircle size={12} /> },
};

export default function AdminExportJobsDrawer() {
  const [open, setOpen] = useState(false);
  const [jobs, setJobs] = useState<ExportJob[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasProcessing, setHasProcessing] = useState(false);

  const fetchJobs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/export');
      const data = await res.json();
      if (res.ok && data.success) {
        setJobs(data.data || []);
        const anyProcessing = (data.data || []).some(
          (j: ExportJob) => j.status === 'pending' || j.status === 'processing'
        );
        setHasProcessing(anyProcessing);
      }
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  }, []);

  // Auto-refresh khi có job đang processing
  useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

  useEffect(() => {
    if (!hasProcessing) return;
    const timer = setInterval(fetchJobs, 5000);
    return () => clearInterval(timer);
  }, [hasProcessing, fetchJobs]);

  const doneJobs = jobs.filter((j) => j.status === 'done').length;
  const processingJobs = jobs.filter(
    (j) => j.status === 'processing' || j.status === 'pending'
  ).length;

  return (
    <div className="fixed bottom-6 right-6 z-50">
      {/* Toggle button */}
      <button
        onClick={() => {
          setOpen(!open);
          if (!open) fetchJobs();
        }}
        className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl shadow-lg font-bold text-sm transition-all ${
          processingJobs > 0
            ? 'bg-sky-600 hover:bg-sky-700 text-white animate-pulse'
            : 'bg-zinc-900 hover:bg-zinc-700 text-white'
        }`}
      >
        <FileSpreadsheet size={16} />
        <span>Xuất File</span>
        {processingJobs > 0 && (
          <span className="bg-white text-sky-600 text-[10px] font-black px-1.5 py-0.5 rounded-full">
            {processingJobs}
          </span>
        )}
        {doneJobs > 0 && processingJobs === 0 && (
          <span className="bg-emerald-400 text-white text-[10px] font-black px-1.5 py-0.5 rounded-full">
            {doneJobs}
          </span>
        )}
        {open ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
      </button>

      {/* Drawer panel */}
      {open && (
        <div className="absolute bottom-12 right-0 w-[380px] bg-white rounded-2xl shadow-2xl border border-zinc-200 overflow-hidden animate-in fade-in slide-in-from-bottom-2 duration-200">
          <div className="px-4 py-3 border-b border-zinc-100 flex items-center justify-between">
            <span className="font-bold text-sm text-zinc-900">Tác vụ Xuất File</span>
            <button
              onClick={fetchJobs}
              disabled={loading}
              className="p-1 text-zinc-400 hover:text-zinc-700"
            >
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            </button>
          </div>

          <div className="max-h-96 overflow-y-auto divide-y divide-zinc-100">
            {jobs.length === 0 ? (
              <div className="py-10 text-center text-zinc-400 text-sm font-medium">
                <FileSpreadsheet size={32} className="mx-auto mb-2 opacity-30" />
                Chưa có tác vụ xuất file nào
              </div>
            ) : (
              jobs.map((job) => {
                const statusInfo = STATUS_MAP[job.status] || STATUS_MAP.pending;
                return (
                  <div key={job.id} className="px-4 py-3 hover:bg-zinc-50 transition-colors">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black ${statusInfo.cls}`}
                          >
                            {statusInfo.icon}
                            {statusInfo.label}
                          </span>
                          <span className="text-xs font-bold text-zinc-700">
                            {TYPE_LABELS[job.type] || job.type}
                          </span>
                        </div>
                        <p className="text-[11px] text-zinc-500 truncate">{job.file_name || '—'}</p>
                        {job.total_rows > 0 && (
                          <p className="text-[11px] text-emerald-600 font-bold">
                            {job.total_rows.toLocaleString()} dòng
                          </p>
                        )}
                        {job.error_message && (
                          <p className="text-[11px] text-rose-500 mt-0.5">{job.error_message}</p>
                        )}
                        <p className="text-[10px] text-zinc-400 mt-1">
                          {formatDateTime(job.created_at)}
                        </p>
                      </div>
                      {job.status === 'done' && job.downloadUrl && (
                        <a
                          href={job.downloadUrl}
                          download={job.file_name || 'export.csv'}
                          className="flex-shrink-0 flex items-center gap-1 px-2.5 py-1.5 bg-black hover:bg-zinc-800 text-white text-[11px] font-bold rounded-lg transition-all"
                        >
                          <Download size={12} />
                          Tải về
                        </a>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="px-4 py-2.5 border-t border-zinc-100 text-[10px] text-zinc-400 text-center font-medium">
            File CSV được lưu trữ trong 7 ngày • Nhận thông báo qua Email khi hoàn tất
          </div>
        </div>
      )}
    </div>
  );
}
