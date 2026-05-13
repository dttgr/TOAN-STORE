import { executeQuery } from '../src/lib/db/connection';
import dotenv from 'dotenv';
import path from 'path';

// Load environment variables
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

/**
 * Script dọn dẹp dữ liệu rác/test trước khi đưa vào vận hành thực tế (Production).
 * CẢNH BÁO: Hành động này sẽ xóa vĩnh viễn các dữ liệu liên quan đến đơn hàng, giao dịch, đánh giá và log.
 */
async function cleanup() {
  console.log('🚀 Bắt đầu quá trình dọn dẹp dữ liệu test (V2)...');

  const tablesToTruncate = [
    'users',
    'user_addresses',
    'transactions',
    'order_items',
    'order_history',
    'orders',
    'refund_requests',
    'product_reviews',
    'news_comments',
    'admin_activity_logs',
    'activity_logs',
    'security_logs',
    'search_analytics',
    'inventory_logs',
    'user_notifications',
    'point_transactions',
    'newsletter_subscriptions',
    'user_consents',
    'data_requests',
    'cart_items',
    'wishlists',
    'search_history',
    'carts',
    'wishlist_items',
    'stock_reservations',
    'stock_reservation_items',
    'vouchers',
    'coupon_usage',
    'gift_cards',
    'gift_card_transactions',
    'gift_card_lockouts',
    'coupons',
    'contact_messages',
    'support_chats',
    'support_messages',
    'notifications',
    'user_notification_preferences',
    'password_resets',
    'ip_blocklist',
    'sepay_transactions',
    'customer_notes',
    'bulk_discounts',
    'daily_metrics',
    'system_logs',
    'shipments',
    'shipment_items',
    'news_comment_likes',
    'review_media',
    'refunds',
    'inventory_logs',
  ];

  try {
    // 1. Tắt kiểm tra khóa ngoại
    await executeQuery('SET FOREIGN_KEY_CHECKS = 0');

    // 2. Truncate các bảng dữ liệu phát sinh
    for (const table of tablesToTruncate) {
      try {
        await executeQuery(`TRUNCATE TABLE \`${table}\``);
        console.log(`✅ Đã xóa sạch dữ liệu bảng: ${table}`);
      } catch (err) {
        // Bỏ qua lỗi nếu bảng không tồn tại trong phiên bản database hiện tại
      }
    }

    // 3. Xóa sản phẩm test (DANG THANH TOAN - ID 20)
    await executeQuery('DELETE FROM product_images WHERE product_id = 20');
    await executeQuery('DELETE FROM product_variants WHERE product_id = 20');
    await executeQuery('DELETE FROM products WHERE id = 20');

    // 4. Xóa bài viết test và banner test (localhost)
    await executeQuery("DELETE FROM news WHERE title LIKE '%DANG THANH TOAN%' OR slug = 'toan'");
    await executeQuery("DELETE FROM banners WHERE title = 'TOAN' OR link_url LIKE '%localhost%'");

    console.log('✅ Đã dọn dẹp nội dung test (News, Banners, Products).');

    // 5. Reset các cài đặt placeholder (Pixel, GA, Social)
    await executeQuery(
      "UPDATE site_settings SET value = '\"\"' WHERE `key` IN ('facebook_pixel_id', 'google_analytics_id', 'facebook', 'instagram', 'twitter', 'youtube', 'tiktok')"
    );
    console.log('✅ Đã reset các mã tracking và mạng xã hội về trống.');

    // 6. Reset trạng thái kho (Release all reserves)
    await executeQuery('UPDATE inventory SET reserved = 0');
    console.log('✅ Đã reset toàn bộ số lượng giữ chỗ (reserved) trong kho về 0.');

    // 7. Bật lại kiểm tra khóa ngoại
    await executeQuery('SET FOREIGN_KEY_CHECKS = 1');

    console.log('\n✨ QUÁ TRÌNH DỌN DẸP HOÀN TẤT! Hệ thống đã hoàn toàn sạch sẽ cho Production.');
    process.exit(0);
  } catch (error) {
    console.error('❌ Lỗi nghiêm trọng khi dọn dẹp:', error);
    process.exit(1);
  }
}

cleanup();
