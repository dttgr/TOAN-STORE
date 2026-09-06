import ShopClientProviders from '@/components/layout/ShopClientProviders';

/**
 * Server Component layout for the (shop) route group.
 * Client-side features (MaintenanceCheck, SpinWheelModal) are isolated
 * in ShopClientProviders so SSR/streaming can work for all child routes.
 */
export default function ShopLayout({ children }: { children: React.ReactNode }) {
  return <ShopClientProviders>{children}</ShopClientProviders>;
}
