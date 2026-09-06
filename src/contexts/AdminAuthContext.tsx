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
  logout: () => Promise<void>;
}

const AdminAuthContext = createContext<AdminAuthContextType | undefined>(undefined);

export function AdminAuthProvider({ children }: { children: ReactNode }) {
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [permissions, setPermissions] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const isLoadingRef = useRef(true);
  const isLoggingOutRef = useRef(false);

  const handleForceLogout = async () => {
    if (isLoggingOutRef.current) return;
    isLoggingOutRef.current = true;
    setAdmin(null);
    setPermissions([]);

    // Clear client-side cookie immediately
    if (typeof document !== 'undefined') {
      document.cookie = 'toan_admin_session=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT;';
    }

    try {
      await fetch('/api/admin/auth/logout', { method: 'POST', cache: 'no-store' });
    } catch {
      // Ignore logout errors
    }

    if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/admin/login')) {
      window.location.href = '/admin/login?reason=account_locked';
    }
  };

  const fetchMe = async () => {
    // Safety timeout: 5 seconds
    const timeout = setTimeout(() => {
      if (isLoadingRef.current) {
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
        if (res.status === 401 || res.status === 403) {
          // If unauthenticated or forbidden (account locked), trigger instant logout & redirect
          handleForceLogout();
        }
      }
    } catch (error) {
      console.error('Failed to fetch admin profile:', error);
    } finally {
      clearTimeout(timeout);
      setIsLoading(false);
      isLoadingRef.current = false;
    }
  };

  // 1. Check auth on mount
  useEffect(() => {
    fetchMe();
  }, []);

  // 2. Periodic heartbeat check every 10 seconds + Window Focus listener
  useEffect(() => {
    if (typeof window === 'undefined' || window.location.pathname.startsWith('/admin/login')) {
      return;
    }

    const interval = setInterval(() => {
      fetchMe();
    }, 10000);

    const onFocus = () => {
      fetchMe();
    };

    window.addEventListener('focus', onFocus);

    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', onFocus);
    };
  }, []);

  // 3. Global Fetch Interceptor to catch 401 Unauthorized API responses in real-time
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const originalFetch = window.fetch;
    window.fetch = async (...args) => {
      const response = await originalFetch(...args);
      if (response.status === 401) {
        const url = typeof args[0] === 'string' ? args[0] : (args[0] as Request)?.url || '';
        if (url.includes('/api/admin/') && !url.includes('/api/admin/auth/login')) {
          handleForceLogout();
        }
      }
      return response;
    };

    return () => {
      window.fetch = originalFetch;
    };
  }, []);

  const hasPermission = (permission: string): boolean => {
    if (!admin) return false;
    if (
      admin.roleId === 1 ||
      (admin.roleName && admin.roleName.toLowerCase().includes('super')) ||
      permissions.includes('*') ||
      permissions.includes('all')
    ) {
      return true; // Full access / Wildcard bypass
    }
    if (permissions.includes(permission)) return true;

    // Đồng bộ hóa từ đồng nghĩa read / view (Ví dụ 'read:products' khớp với 'view:products')
    if (permission.startsWith('read:')) {
      const altView = permission.replace('read:', 'view:');
      if (permissions.includes(altView)) return true;
    } else if (permission.startsWith('view:')) {
      const altRead = permission.replace('view:', 'read:');
      if (permissions.includes(altRead)) return true;
    }

    // Hỗ trợ kiểm tra quyền theo nhóm Wildcard: ví dụ 'write:vouchers' khớp với 'vouchers:*' hoặc 'write:*' hoặc 'vouchers:all'
    if (permission.includes(':')) {
      const [action, moduleName] = permission.split(':');
      if (
        permissions.includes(`${moduleName}:*`) ||
        permissions.includes(`${action}:*`) ||
        permissions.includes(`${moduleName}:all`) ||
        permissions.includes(`${moduleName}:${action}`) ||
        (action === 'read' && permissions.includes(`${moduleName}:view`)) ||
        (action === 'view' && permissions.includes(`${moduleName}:read`))
      ) {
        return true;
      }
    }

    return false;
  };

  return (
    <AdminAuthContext.Provider
      value={{
        admin,
        permissions,
        isLoading,
        hasPermission,
        refresh: fetchMe,
        logout: handleForceLogout,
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
  permission,
  do: doPermission,
  children,
  fallback = null,
}: {
  permission?: string;
  do?: string;
  children: ReactNode;
  fallback?: ReactNode;
}) {
  const { hasPermission } = useAdminAuth();
  const targetPermission = permission || doPermission || '';
  return hasPermission(targetPermission) ? <>{children}</> : <>{fallback}</>;
}
