'use client';

import MaintenanceCheck from '@/components/MaintenanceCheck';
import SpinWheelModal from '@/components/gamification/SpinWheelModal';

/**
 * Client-side wrapper for shop layout.
 * Extracted so (shop)/layout.tsx can remain a Server Component,
 * enabling SSR/streaming for all child routes.
 */
export default function ShopClientProviders({ children }: { children: React.ReactNode }) {
  return (
    <MaintenanceCheck>
      {children}
      <SpinWheelModal />
    </MaintenanceCheck>
  );
}
