'use client';

import React, { createContext, useContext, useState, useEffect, useRef, ReactNode } from 'react';

interface AdminUser {
  id: number;
  username: string;
  email: string;
  fullName: string;
  roleId: number;
  roleName: string;
}

interface AdminAuthContextType {
  admin: AdminUser | null;
  permissions: string[];
  isLoading: boolean;
  hasPermission: (permission: string) => boolean;
  refresh: () => Promise<void>;
}

const AdminAuthContext = createContext<AdminAuthContextType | undefined>(undefined);

export function AdminAuthProvider({ children }: { children: ReactNode }) {
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [permissions, setPermissions] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const isLoadingRef = useRef(true);

  const fetchMe = async () => {
    // Safety timeout: 5 seconds (uses ref to avoid stale closure)
    const timeout = setTimeout(() => {
      if (isLoadingRef.current) {
        console.warn('Auth check timed out, forcing loading state to false');
        setIsLoading(false);
        isLoadingRef.current = false;
      }
    }, 5000);

    try {
      const res = await fetch('/api/admin/auth/me', { cache: 'no-store' });
      if (res.ok) {
        const result = await res.json();
        setAdmin(result.data.user);
        setPermissions(result.data.permissions);
      } else {
        setAdmin(null);
        setPermissions([]);
      }
    } catch (error) {
      console.error('Failed to fetch admin profile:', error);
    } finally {
      clearTimeout(timeout);
      setIsLoading(false);
      isLoadingRef.current = false;
    }
  };

  useEffect(() => {
    fetchMe();
  }, []);

  const hasPermission = (permission: string): boolean => {
    if (!admin) return false;
    if (permissions.includes('*') || permissions.includes('all')) return true; // Full access / Wildcard bypass
    return permissions.includes(permission);
  };

  return (
    <AdminAuthContext.Provider
      value={{
        admin,
        permissions,
        isLoading,
        hasPermission,
        refresh: fetchMe,
      }}
    >
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth() {
  const context = useContext(AdminAuthContext);
  if (context === undefined) {
    throw new Error('useAdminAuth must be used within an AdminAuthProvider');
  }
  return context;
}

/**
 * Component bọc để ẩn/hiện nội dung dựa trên quyền hạn.
 */
export function HasPermission({
  do: permission,
  children,
  fallback = null,
}: {
  do: string;
  children: ReactNode;
  fallback?: ReactNode;
}) {
  const { hasPermission, isLoading } = useAdminAuth();

  if (isLoading) return null;

  return hasPermission(permission) ? <>{children}</> : <>{fallback}</>;
}
