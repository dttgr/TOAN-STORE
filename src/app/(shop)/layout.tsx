'use client';

import MaintenanceCheck from '@/components/MaintenanceCheck';
import SpinWheelModal from '@/components/gamification/SpinWheelModal';

export default function ShopLayout({ children }: { children: React.ReactNode }) {
  return (
    <MaintenanceCheck>
      {children}
      <SpinWheelModal />
    </MaintenanceCheck>
  );
}
