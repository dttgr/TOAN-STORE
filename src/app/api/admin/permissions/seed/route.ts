import { db } from '@/lib/db/drizzle';
import { permissions } from '@/lib/db/schema';
import { logAdminAction } from '@/lib/db/repositories/audit';
import { ResponseWrapper } from '@/lib/api/api-response';
import { requirePermission } from '@/lib/auth/auth';

/**
 * API Khởi tạo danh sách quyền hạn mặc định cho hệ thống.
 * Chỉ dành cho Super Admin.
 */
export async function POST() {
  try {
    const admin = await requirePermission('write:roles');
    if (!admin || admin.role !== 'super_admin') {
      return ResponseWrapper.forbidden();
    }

    const basePermissions = [
      // Dashboard
      { name: 'read:dashboard', description: 'Xem bảng điều khiển' },

      // Products
      { name: 'read:products', description: 'Xem danh sách sản phẩm' },
      { name: 'write:products', description: 'Thêm/Sửa sản phẩm' },
      { name: 'delete:products', description: 'Xóa sản phẩm' },

      // Categories
      { name: 'read:categories', description: 'Xem danh mục sản phẩm' },
      { name: 'write:categories', description: 'Thêm/Sửa/Xóa danh mục' },
      { name: 'delete:categories', description: 'Xóa danh mục sản phẩm' },

      // Orders
      { name: 'read:orders', description: 'Xem đơn hàng' },
      { name: 'view:orders', description: 'Xem chi tiết đơn hàng' },
      { name: 'write:orders', description: 'Cập nhật trạng thái đơn hàng' },
      { name: 'delete:orders', description: 'Xóa đơn hàng (nếu được phép)' },

      // Users
      { name: 'read:users', description: 'Xem danh sách khách hàng' },
      { name: 'write:users', description: 'Quản lý thông tin khách hàng' },
      { name: 'delete:users', description: 'Xóa hoặc khóa tài khoản khách hàng' },

      // Staff & Roles
      { name: 'read:staff', description: 'Xem danh sách nhân viên' },
      { name: 'write:staff', description: 'Quản lý tài khoản nhân viên' },
      { name: 'delete:staff', description: 'Xóa hoặc vô hiệu hóa nhân viên' },
      { name: 'read:roles', description: 'Xem danh sách vai trò' },
      { name: 'write:roles', description: 'Cấu hình vai trò & quyền hạn' },
      { name: 'delete:roles', description: 'Xóa vai trò phân quyền' },

      // Inventory
      { name: 'read:inventory', description: 'Xem kho hàng' },
      { name: 'write:inventory', description: 'Cập nhật số lượng tồn kho' },
      { name: 'delete:inventory', description: 'Xóa kho hoặc bản ghi tồn kho' },

      // Media
      { name: 'read:media', description: 'Xem thư viện media' },
      { name: 'write:media', description: 'Upload/Xóa tệp media' },
      { name: 'delete:media', description: 'Xóa tệp media' },

      // Refunds
      { name: 'read:refunds', description: 'Xem yêu cầu hoàn tiền' },
      { name: 'write:refunds', description: 'Phê duyệt/Từ chối hoàn tiền' },

      // Contact Requests & Support
      { name: 'read:contact', description: 'Xem yêu cầu liên hệ từ khách hàng' },
      { name: 'write:contact', description: 'Cập nhật trạng thái yêu cầu liên hệ' },
      { name: 'delete:contact', description: 'Xóa yêu cầu liên hệ' },
      { name: 'read:support', description: 'Xem phiên chat hỗ trợ khách hàng' },
      { name: 'write:support', description: 'Gán, trả lời và đóng phiên chat hỗ trợ' },

      // Data Privacy Requests
      { name: 'read:data_requests', description: 'Xem yêu cầu dữ liệu cá nhân' },
      { name: 'write:data_requests', description: 'Cập nhật xử lý yêu cầu dữ liệu cá nhân' },

      // Reviews
      { name: 'read:reviews', description: 'Xem đánh giá sản phẩm' },
      { name: 'write:reviews', description: 'Duyệt, ẩn hoặc cập nhật đánh giá' },
      { name: 'delete:reviews', description: 'Xóa đánh giá sản phẩm' },

      // News
      { name: 'read:news', description: 'Xem bài viết tin tức' },
      { name: 'write:news', description: 'Thêm/Sửa/Xóa tin tức' },
      { name: 'delete:news', description: 'Xóa tin tức' },

      // Marketing & Discounts
      { name: 'read:marketing', description: 'Xem tổng quan marketing' },
      { name: 'write:marketing', description: 'Thiết lập tổng quan marketing' },
      { name: 'read:banners', description: 'Xem banner marketing' },
      { name: 'write:banners', description: 'Tạo/Sửa banner marketing' },
      { name: 'delete:banners', description: 'Xóa banner marketing' },
      { name: 'read:flash_sales', description: 'Xem danh sách flash sale' },
      { name: 'write:flash_sales', description: 'Tạo/Sửa flash sale' },
      { name: 'delete:flash_sales', description: 'Xóa flash sale' },
      { name: 'read:discounts', description: 'Xem chiến dịch giảm giá' },
      { name: 'write:discounts', description: 'Tạo/Sửa chiến dịch giảm giá' },
      { name: 'delete:discounts', description: 'Xóa chiến dịch giảm giá' },
      { name: 'read:vouchers', description: 'Xem voucher và coupon' },
      { name: 'write:vouchers', description: 'Tạo/Sửa voucher và coupon' },
      { name: 'delete:vouchers', description: 'Xóa voucher và coupon' },
      { name: 'read:gift_cards', description: 'Xem gift card' },
      { name: 'write:gift_cards', description: 'Tạo/Sửa/khóa/mở khóa gift card' },
      { name: 'delete:gift_cards', description: 'Xóa gift card' },
      { name: 'read:newsletter', description: 'Xem đăng ký bản tin' },
      { name: 'write:newsletter', description: 'Gửi bản tin marketing' },
      { name: 'delete:newsletter', description: 'Xóa đăng ký bản tin' },

      // CMS & SEO
      { name: 'read:cms', description: 'Xem tổng quan CMS' },
      { name: 'write:cms', description: 'Quản lý tổng quan CMS' },
      { name: 'read:pages', description: 'Xem danh sách trang CMS' },
      { name: 'write:pages', description: 'Tạo/Sửa trang CMS' },
      { name: 'delete:pages', description: 'Xóa trang CMS' },
      { name: 'read:menus', description: 'Xem danh sách menu điều hướng' },
      { name: 'write:menus', description: 'Tạo/Sửa menu điều hướng' },
      { name: 'delete:menus', description: 'Xóa menu điều hướng' },
      { name: 'read:page_content', description: 'Xem nội dung trang tĩnh' },
      { name: 'write:page_content', description: 'Cập nhật nội dung trang tĩnh' },
      { name: 'read:seo', description: 'Xem cấu hình SEO' },
      { name: 'write:seo', description: 'Cấu hình SEO hệ thống' },
      { name: 'read:faqs', description: 'Xem câu hỏi thường gặp' },
      { name: 'write:faqs', description: 'Tạo/Sửa câu hỏi thường gặp' },
      { name: 'delete:faqs', description: 'Xóa câu hỏi thường gặp' },

      // Warehouses
      { name: 'read:warehouses', description: 'Xem danh sách kho hàng' },
      { name: 'write:warehouses', description: 'Tạo/Sửa kho hàng' },
      { name: 'delete:warehouses', description: 'Xóa kho hàng' },

      // Stores
      { name: 'read:stores', description: 'Xem danh sách cửa hàng' },
      { name: 'write:stores', description: 'Thêm/Sửa thông tin cửa hàng' },
      { name: 'delete:stores', description: 'Xóa cửa hàng' },

      // System Settings & API Keys / Trash / Wishlist / Security / Automation
      { name: 'read:settings', description: 'Xem cài đặt chung' },
      { name: 'write:settings', description: 'Thay đổi cài đặt hệ thống' },
      { name: 'read:email_settings', description: 'Xem cấu hình email' },
      { name: 'write:email_settings', description: 'Cấu hình mẫu và máy chủ email' },
      { name: 'read:api_keys', description: 'Xem danh sách API keys' },
      { name: 'write:api_keys', description: 'Tạo/Sửa API keys' },
      { name: 'delete:api_keys', description: 'Xóa API keys' },
      { name: 'read:trash', description: 'Xem thùng rác' },
      { name: 'write:trash', description: 'Khôi phục mục từ thùng rác' },
      { name: 'delete:trash', description: 'Xóa vĩnh viễn mục trong thùng rác' },
      { name: 'read:wishlist', description: 'Xem phân tích danh sách mong muốn' },
      { name: 'read:security', description: 'Xem cấu hình bảo mật hệ thống' },
      { name: 'write:security', description: 'Cấu hình các thiết lập bảo mật và 2FA' },
      { name: 'read:automation', description: 'Xem cấu hình tự động hóa' },
      { name: 'write:automation', description: 'Quản lý tác vụ tự động hóa' },
      { name: 'read:audit_logs', description: 'Xem nhật ký hoạt động' },
      { name: 'view:audit_logs', description: 'Xem lịch sử thay đổi' },
      // Reports
      { name: 'read:reports', description: 'Xem báo cáo và phân tích hệ thống' },
      { name: 'write:reports', description: 'Kích hoạt hoặc cập nhật dữ liệu báo cáo' },

      // ── NEW FEATURES ────────────────────────────────────────────────────────

      // Returns & Exchanges (RMA)
      { name: 'read:returns_exchanges', description: 'Xem danh sách yêu cầu đổi/trả hàng (RMA)' },
      {
        name: 'write:returns_exchanges',
        description: 'Duyệt, xử lý và cập nhật trạng thái yêu cầu đổi/trả hàng',
      },

      // Combos & Bundles
      { name: 'read:combos', description: 'Xem danh sách combo và gói sản phẩm' },
      { name: 'write:combos', description: 'Tạo/Sửa combo và gói sản phẩm' },
      { name: 'delete:combos', description: 'Xóa combo và gói sản phẩm' },

      // AI Chatbot Knowledge Base & Monitor
      {
        name: 'read:ai_knowledge',
        description: 'Xem tài liệu huấn luyện AI và lịch sử hội thoại chatbot',
      },
      {
        name: 'write:ai_knowledge',
        description: 'Thêm/Sửa/Xóa tài liệu huấn luyện AI và tiếp quản hội thoại',
      },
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
