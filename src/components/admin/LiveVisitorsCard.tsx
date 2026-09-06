'use client';

import { useEffect, useState } from 'react';
import { Users, Monitor } from 'lucide-react';

interface PageCount {
  page: string;
  count: number;
}

interface LiveData {
  activeUsers: number;
  topPages?: PageCount[];
  timestamp?: number;
}

export function LiveVisitorsCard() {
  const [data, setData] = useState<LiveData>({ activeUsers: 0 });
  const [isLive, setIsLive] = useState(false);

  useEffect(() => {
    const eventSource = new EventSource('/api/admin/analytics/live');

    eventSource.onmessage = (event) => {
      try {
        if (event.data === 'ok') {
          setIsLive(true);
          return;
        }
        const parsed = JSON.parse(event.data);
        if (parsed && typeof parsed.activeUsers === 'number') {
          setData(parsed);
          setIsLive(true);
        }
      } catch (e) {
        // Parse error
      }
    };

    eventSource.onerror = () => {
      setIsLive(false);
      eventSource.close();
      setTimeout(() => {
        setIsLive(false);
      }, 5000);
    };

    return () => {
      eventSource.close();
    };
  }, []);

  const formatPage = (page: string) => {
    if (!page || page === '/') return 'Trang chủ';
    return page.length > 32 ? page.slice(0, 32) + '...' : page;
  };

  return (
    <div className="bg-white rounded-3xl border border-zinc-100 shadow-sm overflow-hidden">
      <div className="flex flex-col sm:flex-row sm:items-center gap-6 p-6">
        {/* Visitors Count */}
        <div className="flex items-center gap-4 flex-1">
          <div className="p-3 bg-zinc-100 text-zinc-900 rounded-2xl">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <p className="text-sm font-bold text-zinc-500 flex items-center gap-2">
              Khách đang truy cập
              {isLive && (
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                </span>
              )}
            </p>
            <h3 className="text-3xl font-black text-zinc-900">{data.activeUsers}</h3>
          </div>
        </div>

        {/* Top Pages being viewed */}
        {data.topPages && data.topPages.length > 0 && (
          <div className="flex-1 border-t sm:border-t-0 sm:border-l border-zinc-100 sm:pl-6 pt-4 sm:pt-0">
            <p className="text-xs font-bold text-zinc-400 uppercase tracking-wider mb-2 flex items-center gap-1">
              <Monitor className="w-3.5 h-3.5" />
              Trang đang được xem nhiều nhất
            </p>
            <ul className="space-y-1.5">
              {data.topPages.slice(0, 5).map((p, i) => (
                <li key={i} className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-zinc-600 font-medium truncate flex-1">
                    {formatPage(p.page)}
                  </span>
                  <span className="text-zinc-400 font-mono bg-zinc-50 px-2 py-0.5 rounded-full shrink-0">
                    {p.count} người
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Fallback when no top pages data */}
        {(!data.topPages || data.topPages.length === 0) && (
          <div className="flex-1 border-t sm:border-t-0 sm:border-l border-zinc-100 sm:pl-6 pt-4 sm:pt-0">
            <p className="text-xs font-bold text-zinc-400 uppercase tracking-wider mb-2 flex items-center gap-1">
              <Monitor className="w-3.5 h-3.5" />
              Trạng thái kết nối
            </p>
            {isLive ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-emerald-600 dark:text-emerald-400 text-xs font-bold shadow-2xs mt-1">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                <span>Đang theo dõi Realtime qua SSE</span>
              </span>
            ) : (
              <span className="text-sm font-semibold text-zinc-400">Đang kết nối...</span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
