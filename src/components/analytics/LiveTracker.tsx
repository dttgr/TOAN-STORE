'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

export function LiveTracker() {
  const pathname = usePathname();

  useEffect(() => {
    // Only track if not in admin area
    if (pathname?.startsWith('/admin')) return;

    let isMobile = false;
    if (typeof navigator !== 'undefined') {
      isMobile = /Mobi|Android/i.test(navigator.userAgent);
    }

    const pingHeartbeat = async () => {
      try {
        await fetch('/api/analytics/heartbeat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            pathname,
            device: isMobile ? 'mobile' : 'desktop',
          }),
        });
      } catch (e) {
        // Silently fail to not disturb user
      }
    };

    // Ping immediately
    pingHeartbeat();

    // Ping every 10 seconds
    const interval = setInterval(pingHeartbeat, 10000);
    return () => clearInterval(interval);
  }, [pathname]);

  return null; // Invisible component
}
