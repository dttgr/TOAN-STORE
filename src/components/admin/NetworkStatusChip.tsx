'use client';

import { useState, useEffect } from 'react';
import { Wifi, WifiOff, Activity } from 'lucide-react';
import SystemHealthModal from './SystemHealthModal';

export default function NetworkStatusChip() {
  const [latency, setLatency] = useState<number | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(true);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);

  useEffect(() => {
    const checkNetworkSpeed = async () => {
      if (typeof window !== 'undefined' && !navigator.onLine) {
        setIsOnline(false);
        setLatency(null);
        return;
      }

      setIsOnline(true);
      const start = performance.now();
      try {
        const res = await fetch('/api/health', { method: 'HEAD', cache: 'no-store' });
        const end = performance.now();
        if (res.ok) {
          setLatency(Math.round(end - start));
        } else {
          setLatency(Math.round(end - start));
        }
      } catch {
        const end = performance.now();
        setLatency(Math.round(end - start));
      }
    };

    checkNetworkSpeed();
    const interval = setInterval(checkNetworkSpeed, 5000);

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => {
      setIsOnline(false);
      setLatency(null);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      clearInterval(interval);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  if (!isOnline) {
    return (
      <>
        <div
          onClick={() => setIsModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold shadow-2xs cursor-pointer hover:bg-rose-100 transition-all"
          title="Nhấn để xem chẩn đoán sức khỏe hệ thống"
        >
          <WifiOff size={13} className="text-rose-600 animate-pulse" />
          <span>Mất kết nối mạng</span>
        </div>
        <SystemHealthModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          networkLatency={latency}
        />
      </>
    );
  }

  let colorClasses = 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100';
  let dotColor = 'bg-emerald-500';

  if (latency !== null) {
    if (latency > 250) {
      colorClasses = 'bg-rose-50 border-rose-200 text-rose-700 hover:bg-rose-100';
      dotColor = 'bg-rose-500';
    } else if (latency > 100) {
      colorClasses = 'bg-amber-50 border-amber-200 text-amber-700 hover:bg-amber-100';
      dotColor = 'bg-amber-500';
    }
  }

  return (
    <>
      <button
        onClick={() => setIsModalOpen(true)}
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-bold shadow-2xs transition-all cursor-pointer select-none active:scale-95 ${colorClasses}`}
        title="Nhấn để xem chi tiết sức khỏe máy chủ & cơ sở dữ liệu"
      >
        <Wifi size={13} />
        <span>Mạng: {latency !== null ? `${latency}ms` : 'Đang đo...'}</span>
        <span className={`w-1.5 h-1.5 rounded-full ${dotColor} animate-pulse`} />
      </button>
      <SystemHealthModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        networkLatency={latency}
      />
    </>
  );
}
