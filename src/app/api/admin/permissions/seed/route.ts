import { db } from '@/lib/db/drizzle';
import { permissions } from '@/lib/db/schema';
import { ResponseWrapper } from '@/lib/api/api-response';
import { checkAdminAuth } from '@/lib/auth/auth';

/**
 * API Khởi tạo danh sách quyền hạn mặc định cho hệ thống.
 * Chỉ dành cho Super Admin.
 */
export async function POST() {
  try {
    const admin = await checkAdminAuth();
    if (!admin || admin.role !== 'super_admin') {
      return ResponseWrapper.forbidden();
    }

    const basePermissions = [
      // Products
      { name: 'read:products', description: 'Xem danh sách sản phẩm' },
      { name: 'write:products', description: 'Thêm/Sửa sản phẩm' },
      { name: 'delete:products', description: 'Xóa sản phẩm' },

      // Categories
      { name: 'read:categories', description: 'Xem danh mục sản phẩm' },
      { name: 'write:categories', description: 'Thêm/Sửa/Xóa danh mục' },

      // Orders
      { name: 'read:orders', description: 'Xem đơn hàng' },
      { name: 'view:orders', description: 'Xem chi tiết đơn hàng' },
      { name: 'write:orders', description: 'Cập nhật trạng thái đơn hàng' },
      { name: 'delete:orders', description: 'Xóa đơn hàng (nếu được phép)' },

      // Users
      { name: 'read:users', description: 'Xem danh sách khách hàng' },
      { name: 'write:users', description: 'Quản lý thông tin khách hàng' },

      // Staff & Roles
      { name: 'read:staff', description: 'Xem danh sách nhân viên' },
      { name: 'write:staff', description: 'Quản lý tài khoản nhân viên' },
      { name: 'read:roles', description: 'Xem danh sách vai trò' },
      { name: 'write:roles', description: 'Cấu hình vai trò & quyền hạn' },

      // Inventory
      { name: 'read:inventory', description: 'Xem kho hàng' },
      { name: 'write:inventory', description: 'Cập nhật số lượng tồn kho' },

      // Media
      { name: 'read:media', description: 'Xem thư viện media' },
      { name: 'write:media', description: 'Upload/Xóa tệp media' },

      // Refunds
      { name: 'read:refunds', description: 'Xem yêu cầu hoàn tiền' },
      { name: 'write:refunds', description: 'Phê duyệt/Từ chối hoàn tiền' },

      // News
      { name: 'read:news', description: 'Xem bài viết tin tức' },
      { name: 'write:news', description: 'Thêm/Sửa/Xóa tin tức' },

      // Marketing
      { name: 'read:marketing', description: 'Xem banners, vouchers, flash sales' },
      { name: 'write:marketing', description: 'Thiết lập chiến dịch marketing' },

      // CMS & SEO
      { name: 'read:cms', description: 'Xem nội dung trang, blog, menu' },
      { name: 'write:cms', description: 'Quản lý nội dung trang web' },
      { name: 'write:seo', description: 'Cấu hình SEO hệ thống' },

      // System
      { name: 'read:audit_logs', description: 'Xem nhật ký hoạt động' },
      { name: 'view:audit_logs', description: 'Xem lịch sử thay đổi' },
      { name: 'read:settings', description: 'Xem cài đặt chung' },
      { name: 'write:settings', description: 'Thay đổi cài đặt hệ thống' },
    ];

    // Chèn hàng loạt (Bỏ qua nếu đã tồn tại name trùng)
    for (const p of basePermissions) {
      try {
        await db.insert(permissions).values(p);
      } catch (e) {
        // Skip duplicate
      }
    }

    return ResponseWrapper.success(null, 'Đã khởi tạo danh sách quyền hạn thành công');
  } catch (error) {
    console.error('Seed Permissions Error:', error);
    return ResponseWrapper.serverError('Internal Server Error');
  }
}
