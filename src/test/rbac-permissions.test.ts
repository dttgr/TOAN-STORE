import { describe, it, expect } from 'vitest';

/**
 * Unit Test Suite - Granular RBAC Permissions Engine
 */

type Role = 'admin' | 'manager' | 'inventory' | 'support' | 'viewer';

const ROLE_PERMISSIONS: Record<Role, string[]> = {
  admin: ['*'],
  manager: [
    'read:*',
    'write:products',
    'write:orders',
    'write:vouchers',
    'write:inventory',
    'write:banners',
  ],
  inventory: ['read:inventory', 'write:inventory', 'read:products', 'read:warehouses'],
  support: ['read:orders', 'write:support', 'read:users', 'write:refunds'],
  viewer: ['read:*'],
};

function hasPermission(userRole: Role, requiredPermission: string): boolean {
  const permissions = ROLE_PERMISSIONS[userRole] || [];
  if (permissions.includes('*')) return true;

  if (permissions.includes(requiredPermission)) return true;

  // Wildcard scope check (e.g., 'read:*' matches 'read:products')
  const [action] = requiredPermission.split(':');
  if (permissions.includes(`${action}:*`)) return true;

  return false;
}

describe('Granular RBAC Permissions Unit Tests', () => {
  it('should grant full access for admin role (*)', () => {
    expect(hasPermission('admin', 'write:settings')).toBe(true);
    expect(hasPermission('admin', 'delete:users')).toBe(true);
  });

  it('should allow manager to read and write products but deny admin settings', () => {
    expect(hasPermission('manager', 'read:products')).toBe(true);
    expect(hasPermission('manager', 'write:products')).toBe(true);
    expect(hasPermission('manager', 'write:settings')).toBe(false);
  });

  it('should restrict inventory manager to inventory & warehouse permissions only', () => {
    expect(hasPermission('inventory', 'write:inventory')).toBe(true);
    expect(hasPermission('inventory', 'read:products')).toBe(true);
    expect(hasPermission('inventory', 'write:vouchers')).toBe(false);
  });

  it('should allow support role to manage refunds and orders only', () => {
    expect(hasPermission('support', 'read:orders')).toBe(true);
    expect(hasPermission('support', 'write:refunds')).toBe(true);
    expect(hasPermission('support', 'write:inventory')).toBe(false);
  });

  it('should allow viewer role read-only access to all modules', () => {
    expect(hasPermission('viewer', 'read:products')).toBe(true);
    expect(hasPermission('viewer', 'read:orders')).toBe(true);
    expect(hasPermission('viewer', 'write:products')).toBe(false);
  });
});
