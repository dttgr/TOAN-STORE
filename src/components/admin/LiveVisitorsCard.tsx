'use client';

import { useEffect, useState } from 'react';
import { Users } from 'lucide-react'; // we still use admin icons, just not the storefront

export function LiveVisitorsCard() {
  const [activeUsers, setActiveUsers] = useState<number>(0);
  const [isLive, setIsLive] = useState(false);

  useEffect(() => {
    const eventSource = new EventSource('/api/admin/analytics/live');

    eventSource.onmessage = (event) => {
      try {
        const data = JSON.stringify(event.data);
        if (event.data === 'ok') {
          setIsLive(true);
          return;
        }
        const parsed = JSON.parse(event.data);
        if (parsed && typeof parsed.activeUsers === 'number') {
          setActiveUsers(parsed.activeUsers);
          setIsLive(true);
        }
      } catch (e) {
        // Parse error
      }
    };

    eventSource.onerror = (err) => {
      setIsLive(false);
      eventSource.close();
      // Attempt reconnect after 5s
      setTimeout(() => {
        setIsLive(false);
      }, 5000);
    };

    return () => {
      eventSource.close();
    };
  }, []);

  return (
    <div className="bg-white p-6 rounded-lg border shadow-sm flex items-center justify-between">
      <div>
        <p className="text-sm font-medium text-zinc-500 mb-1 flex items-center gap-2">
          Real-time Active Visitors
          {isLive && (
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-zinc-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-black"></span>
            </span>
          )}
        </p>
        <h3 className="text-3xl font-bold text-zinc-900">{activeUsers}</h3>
      </div>
      <div className="p-3 bg-zinc-100 text-zinc-900 rounded-full">
        <Users className="w-6 h-6" />
      </div>
    </div>
  );
}
