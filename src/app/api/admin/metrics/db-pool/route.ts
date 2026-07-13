import { NextRequest } from 'next/server';
import { requirePermission } from '@/lib/auth/auth';
import { ResponseWrapper } from '@/lib/api/api-response';
import { pool } from '@/lib/db/connection';

/**
 * API Xem trạng thái và hiệu năng của Database Connection Pool.
 * Bảo mật: Chỉ dành cho Admin có quyền read:settings.
 */
export async function GET(request: NextRequest) {
  try {
    const admin = await requirePermission('read:settings');
    if (!admin) {
      return ResponseWrapper.forbidden('Bạn không có quyền xem thông tin kỹ thuật hệ thống');
    }

    // Lấy thông tin từ mysql2 connection pool
    const anyPool = pool as any;

    // Đếm số lượng kết nối từ thuộc tính nội bộ của mysql2
    const allConnections = anyPool._allConnections ? anyPool._allConnections.length : 0;
    const freeConnections = anyPool._freeConnections ? anyPool._freeConnections.length : 0;
    const acquiringConnections = anyPool._acquiringConnections
      ? anyPool._acquiringConnections.length
      : 0;
    const activeConnections = allConnections - freeConnections;
    const queuedRequests = anyPool._connectionQueue ? anyPool._connectionQueue.length : 0;

    const poolMetrics = {
      status: 'active',
      connectionLimit: anyPool.config?.connectionLimit || 100,
      host: anyPool.config?.connectionConfig?.host || 'localhost',
      database: anyPool.config?.connectionConfig?.database || 'toan_store',
      connections: {
        total: allConnections,
        active: activeConnections,
        free: freeConnections,
        acquiring: acquiringConnections,
        queued: queuedRequests,
      },
      metricsTimestamp: new Date().toISOString(),
    };

    return ResponseWrapper.success(poolMetrics);
  } catch (error) {
    console.error('[DB Pool Metrics Error]:', error);
    return ResponseWrapper.serverError('Lỗi server khi lấy telemetry cơ sở dữ liệu', error);
  }
}
