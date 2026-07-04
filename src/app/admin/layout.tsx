import type { Metadata } from 'next';
import { AuthProvider } from '@/contexts/AuthContext';
import { AdminAuthProvider } from '@/contexts/AdminAuthContext';

export const metadata: Metadata = {
  title: 'Admin Dashboard - TOAN Store',
  description: 'TOAN Store Admin Dashboard',
};

export const dynamic = 'force-dynamic';

export default function AdminRootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // [STRUCT-01 FIX] Bỏ bọc AuthProvider (của user thường) khỏi Admin layout
    // để tránh việc Admin phải gọi cả 2 API xác thực (auth/user và auth/me).
    <AdminAuthProvider>{children}</AdminAuthProvider>
  );
}
