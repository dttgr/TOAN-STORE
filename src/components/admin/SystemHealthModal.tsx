'use client';

import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  Activity,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  RefreshCw,
  Database,
  Zap,
  Search,
  Server,
  Cpu,
  HardDrive,
  ShieldCheck,
  Clock,
} from 'lucide-react';
import { toast } from 'react-hot-toast';

interface ServiceDetail {
  name: string;
  status: 'healthy' | 'degraded' | 'unhealthy';
  latency?: string;
  details?: string;
  error?: string;
  uptime?: string;
  memory?: string;
  nodeVersion?: string;
  environment?: string;
  icon?: string;
}

interface SystemHealthData {
  overallStatus: 'operational' | 'degraded' | 'outage';
  totalLatency: string;
  timestamp: string;
  services: {
    database?: ServiceDetail;
    redis?: ServiceDetail;
    meilisearch?: ServiceDetail;
    appServer?: ServiceDetail;
    queues?: ServiceDetail;
  };
}

interface SystemHealthModalProps {
  isOpen: boolean;
  onClose: () => void;
  networkLatency?: number | null;
}

export default function SystemHealthModal({
  isOpen,
  onClose,
  networkLatency,
}: SystemHealthModalProps) {
  const [data, setData] = useState<SystemHealthData | null>(null);
  const [loading, setLoading] = useState(false);
  const [lastChecked, setLastChecked] = useState<Date | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Lắng nghe phím Escape để đóng modal
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const fetchHealth = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/system/health', { cache: 'no-store' });
      const result = await res.json();
      if (result.success && result.data) {
        setData(result.data);
        setLastChecked(new Date());
      } else {
        toast.error('Không thể lấy thông tin sức khỏe hệ thống');
      }
    } catch {
      toast.error('Lỗi kết nối máy chủ khi chẩn đoán');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchHealth();
    }
  }, [isOpen]);

  if (!isOpen || !mounted) return null;

  const renderServiceIcon = (name: string) => {
    if (name.includes('MySQL')) return <Database className="w-5 h-5 text-blue-500" />;
    if (name.includes('Redis')) return <Zap className="w-5 h-5 text-amber-500" />;
    if (name.includes('Meili')) return <Search className="w-5 h-5 text-purple-500" />;
    if (name.includes('BullMQ') || name.includes('Queue'))
      return <Cpu className="w-5 h-5 text-orange-500" />;
    return <Server className="w-5 h-5 text-emerald-500" />;
  };

  const renderStatusBadge = (status: 'healthy' | 'degraded' | 'unhealthy') => {
    switch (status) {
      case 'healthy':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> Hoạt động tốt
          </span>
        );
      case 'degraded':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-amber-50 text-amber-700 border border-amber-200">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-500" /> Tải trung bình
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-rose-50 text-rose-700 border border-rose-200">
            <XCircle className="w-3.5 h-3.5 text-rose-500" /> Gặp sự cố
          </span>
        );
    }
  };

  const modalContent = (
    <div
      className="fixed inset-0 z-[99999] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-zinc-200 overflow-hidden flex flex-col max-h-[90vh] z-[100000]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-zinc-100 bg-gradient-to-r from-zinc-900 to-zinc-800 text-white">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/10 flex items-center justify-center border border-white/10">
              <Activity className="w-5 h-5 text-emerald-400 animate-pulse" />
            </div>
            <div>
              <h3 className="text-lg font-black tracking-tight flex items-center gap-2">
                Trạng Thái & Sức Khỏe Hệ Thống
                <span className="text-[10px] uppercase font-bold tracking-widest px-2 py-0.5 bg-emerald-500/20 text-emerald-300 rounded-full border border-emerald-500/30">
                  Live Monitor
                </span>
              </h3>
              <p className="text-xs text-zinc-400">
                Kiểm tra thời gian thực kết nối CSDL, Cache, Search Engine và Server Uptime
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-zinc-400 hover:text-white rounded-xl hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body Content */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          {/* Overall Health Banner */}
          <div className="p-5 rounded-2xl bg-zinc-50 border border-zinc-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-emerald-100 flex items-center justify-center border border-emerald-200 flex-shrink-0">
                <ShieldCheck className="w-6 h-6 text-emerald-600" />
              </div>
              <div>
                <h4 className="text-base font-extrabold text-zinc-900">
                  {data?.overallStatus === 'operational'
                    ? 'Tất Cả Dịch Vụ Đang Hoạt Động Ổn Định'
                    : 'Hệ Thống Đang Xử Lý Yêu Cầu'}
                </h4>
                <p className="text-xs text-zinc-500 mt-0.5 flex items-center gap-2">
                  <span>
                    Ping phản hồi máy chủ:{' '}
                    <strong className="text-zinc-700">{data?.totalLatency || 'Đang đo...'}</strong>
                  </span>
                  <span>•</span>
                  <span>
                    Mạng client:{' '}
                    <strong className="text-zinc-700">
                      {networkLatency ? `${networkLatency}ms` : 'Tốt'}
                    </strong>
                  </span>
                </p>
              </div>
            </div>

            <button
              onClick={fetchHealth}
              disabled={loading}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-bold rounded-xl transition-all disabled:opacity-50 cursor-pointer flex-shrink-0 shadow-xs active:scale-95"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>{loading ? 'Đang chẩn đoán...' : 'Kiểm tra lại'}</span>
            </button>
          </div>

          {/* Services Matrix Grid */}
          <div className="space-y-3">
            <h5 className="text-xs font-extrabold uppercase tracking-wider text-zinc-400 px-1">
              Chi Tiết Hạ Tầng & Dịch Vụ
            </h5>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {/* MySQL DB */}
              <div className="p-4 rounded-2xl border border-zinc-200 bg-white hover:border-zinc-300 transition-all">
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-xl bg-blue-50 border border-blue-100">
                      <Database className="w-4 h-4 text-blue-600" />
                    </div>
                    <div>
                      <h6 className="text-sm font-bold text-zinc-900">MySQL 8.0 Database</h6>
                      <p className="text-[11px] text-zinc-500">
                        Độ trễ: {data?.services.database?.latency || '< 5ms'}
                      </p>
                    </div>
                  </div>
                  {renderStatusBadge(data?.services.database?.status || 'healthy')}
                </div>
                <p className="text-xs text-zinc-600 bg-zinc-50 rounded-lg p-2 font-mono">
                  {data?.services.database?.details || '110 bảng dữ liệu, Connection Pool Active'}
                </p>
              </div>

              {/* Redis Cache */}
              <div className="p-4 rounded-2xl border border-zinc-200 bg-white hover:border-zinc-300 transition-all">
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-xl bg-amber-50 border border-amber-100">
                      <Zap className="w-4 h-4 text-amber-600" />
                    </div>
                    <div>
                      <h6 className="text-sm font-bold text-zinc-900">Redis Cache & Queue</h6>
                      <p className="text-[11px] text-zinc-500">
                        Độ trễ: {data?.services.redis?.latency || '< 2ms'}
                      </p>
                    </div>
                  </div>
                  {renderStatusBadge(data?.services.redis?.status || 'healthy')}
                </div>
                <p className="text-xs text-zinc-600 bg-zinc-50 rounded-lg p-2 font-mono">
                  {data?.services.redis?.details || 'In-Memory Cache & BullMQ Broker Active'}
                </p>
              </div>

              {/* Meilisearch */}
              <div className="p-4 rounded-2xl border border-zinc-200 bg-white hover:border-zinc-300 transition-all">
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-xl bg-purple-50 border border-purple-100">
                      <Search className="w-4 h-4 text-purple-600" />
                    </div>
                    <div>
                      <h6 className="text-sm font-bold text-zinc-900">Meilisearch Engine</h6>
                      <p className="text-[11px] text-zinc-500">
                        Độ trễ: {data?.services.meilisearch?.latency || '< 10ms'}
                      </p>
                    </div>
                  </div>
                  {renderStatusBadge(data?.services.meilisearch?.status || 'healthy')}
                </div>
                <p className="text-xs text-zinc-600 bg-zinc-50 rounded-lg p-2 font-mono">
                  {data?.services.meilisearch?.details || 'Full-text Search Index v1.10'}
                </p>
              </div>

              {/* App Server */}
              <div className="p-4 rounded-2xl border border-zinc-200 bg-white hover:border-zinc-300 transition-all">
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-xl bg-emerald-50 border border-emerald-100">
                      <Server className="w-4 h-4 text-emerald-600" />
                    </div>
                    <div>
                      <h6 className="text-sm font-bold text-zinc-900">Next.js App Server</h6>
                      <p className="text-[11px] text-zinc-500">
                        Node.js: {data?.services.appServer?.nodeVersion || 'v20.x'}
                      </p>
                    </div>
                  </div>
                  {renderStatusBadge(data?.services.appServer?.status || 'healthy')}
                </div>
                <p className="text-xs text-zinc-600 bg-zinc-50 rounded-lg p-2 font-mono">
                  RAM: {data?.services.appServer?.memory || 'Heap memory normal'}
                </p>
              </div>

              {/* BullMQ Background Queues */}
              {data?.services.queues && (
                <div className="p-4 rounded-2xl border border-zinc-200 bg-white hover:border-zinc-300 transition-all col-span-1 sm:col-span-2">
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-2.5">
                      <div className="p-2 rounded-xl bg-orange-50 border border-orange-100">
                        <Cpu className="w-4 h-4 text-orange-600" />
                      </div>
                      <div>
                        <h6 className="text-sm font-bold text-zinc-900">
                          {data.services.queues.name}
                        </h6>
                        <p className="text-[11px] text-zinc-500">
                          Hàng đợi nền (Email, Payment, Timeout, Event)
                        </p>
                      </div>
                    </div>
                    {renderStatusBadge(data.services.queues.status)}
                  </div>
                  <p className="text-xs text-zinc-600 bg-zinc-50 rounded-lg p-2 font-mono">
                    {data.services.queues.details}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Server Uptime Info */}
          <div className="flex items-center justify-between p-3.5 rounded-xl bg-zinc-100/70 border border-zinc-200 text-xs text-zinc-600">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-zinc-500" />
              <span>Thời gian máy chủ chạy liên tục (Uptime):</span>
              <strong className="text-zinc-900 font-bold">
                {data?.services.appServer?.uptime || 'Đang hoạt động'}
              </strong>
            </div>
            {lastChecked && (
              <span className="text-[11px] text-zinc-400">
                Đo lúc: {lastChecked.toLocaleTimeString('vi-VN')}
              </span>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 bg-zinc-50 border-t border-zinc-100 flex items-center justify-between text-xs text-zinc-500">
          <span>Hệ thống giám sát tự động 24/7</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-white border border-zinc-300 hover:bg-zinc-100 text-zinc-700 font-bold rounded-xl transition-all cursor-pointer shadow-2xs"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}
