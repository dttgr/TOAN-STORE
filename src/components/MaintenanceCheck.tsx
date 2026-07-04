'use client';

import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';

export default function MaintenanceCheck({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    // Skip check for admin routes and maintenance page
    if (pathname?.startsWith('/admin') || pathname === '/maintenance') {
      return;
    }

    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 10000);

    // Run the check in the background. Do not blank the entire storefront if
    // Redis/DB is unavailable or slow after local Docker data is recreated.
    fetch('/api/maintenance-check', { cache: 'no-store', signal: controller.signal })
      .then((res) => res.json())
      .then((data) => {
        if (data.maintenance === true) {
          router.push('/maintenance');
        }
      })
      .catch(() => undefined)
      .finally(() => {
        window.clearTimeout(timeout);
      });

    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [pathname, router]);

  return <>{children}</>;
}
