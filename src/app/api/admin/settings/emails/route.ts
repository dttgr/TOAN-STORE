import { NextRequest } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { emailTemplates } from '@/lib/db/schema';
import { logAdminAction } from '@/lib/db/repositories/audit';
import { ResponseWrapper } from '@/lib/api/api-response';
import { requirePermission } from '@/lib/auth/auth';
import { eq, asc } from 'drizzle-orm';

/**
 * API Quản lý danh sách mẫu Email hệ thống.
 */
export async function GET() {
  try {
    const admin = await requirePermission('read:email_settings');
    if (!admin) return ResponseWrapper.forbidden('Bạn không có quyền xem mẫu email');

    const templates = await db.select().from(emailTemplates).orderBy(asc(emailTemplates.name));

    return ResponseWrapper.success(templates);
  } catch (error) {
    console.error('Fetch Email Templates Error:', error);
    return ResponseWrapper.serverError();
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const admin = await requirePermission('write:email_settings');
    if (!admin || admin.role !== 'super_admin') {
      return ResponseWrapper.forbidden();
    }

    const body = await request.json();
    const { id, subject, htmlBody } = body;

    if (!id) return ResponseWrapper.error('ID là bắt buộc', 400);

    await db
      .update(emailTemplates)
      .set({
        ...(subject && { subject }),
        ...(htmlBody && { htmlBody }),
      })
      .where(eq(emailTemplates.id, id));

    return ResponseWrapper.success(null, 'Đã cập nhật mẫu email thành công');
  } catch (error) {
    console.error('Update Email Template Error:', error);
    return ResponseWrapper.serverError();
  }
}

/**
 * Endpoint Seed dữ liệu mẫu email (Dùng một lần).
 */
export async function POST() {
  try {
    const admin = await requirePermission('write:email_settings');
    if (!admin || admin.role !== 'super_admin') return ResponseWrapper.forbidden();

    const defaults = [
      {
        name: 'Xác nhận đơn hàng',
        slug: 'order_confirmation',
        subject: 'Cám ơn bạn đã đặt hàng tại TOAN Store - Mã đơn: {{order_number}}',
        htmlBody:
          '<h1>Chào {{customer_name}},</h1><p>Đơn hàng của bạn đã được tiếp nhận và đang được xử lý.</p><p>Tổng tiền: {{order_total}}</p>',
        variables: 'customer_name, order_number, order_total',
        description: 'Gửi ngay khi khách hàng đặt hàng thành công.',
      },
      {
        name: 'Khôi phục mật khẩu',
        slug: 'password_reset',
        subject: 'Yêu cầu thay đổi mật khẩu tại TOAN Store',
        htmlBody:
          '<p>Bạn nhận được email này vì có yêu cầu đổi mật khẩu. Vui lòng click vào link: <a href="{{reset_link}}">Đổi mật khẩu</a></p>',
        variables: 'reset_link',
        description: 'Gửi khi khách hàng sử dụng tính năng "Quên mật khẩu".',
      },
      {
        name: 'Chào mừng thành viên mới',
        slug: 'welcome_email',
        subject: 'Chào mừng bạn đến với đại gia đình TOAN Store!',
        htmlBody:
          '<h1>Chào mừng {{customer_name}}!</h1><p>Cám ơn bạn đã đăng ký tài khoản. Hãy bắt đầu mua sắm ngay!</p>',
        variables: 'customer_name',
        description: 'Gửi ngay khi khách hàng đăng ký tài khoản thành công.',
      },
      {
        name: 'Chúc mừng sinh nhật',
        slug: 'birthday_email',
        subject: 'Chúc mừng sinh nhật {{customer_name}}! Nhận quà từ TOAN Store',
        htmlBody:
          '<p>Xin chào&nbsp;<strong style="color: #111;">{{customer_name}},</strong></p><p>TOAN Store chúc bạn một ngày sinh nhật thật ý nghĩa và rạng rỡ.</p><p style="margin-top: 20px;">Để ngày vui thêm trọn vẹn, chúng tôi dành tặng bạn món quà nhỏ:</p><div style="border: 2px solid #000; background-color: #fff; margin: 30px 0; text-align: center; padding: 20px;"><p style="margin: 0; color: #666; font-size: 12px; letter-spacing: 2px;">VOUCHER QUÀ TẶNG</p><h2 style="font-size: 40px; margin: 10px 0;">{{discount_value}}</h2><div style="background: #000; color: #fff; padding: 10px; display: inline-block; letter-spacing: 3px; font-weight: bold; font-size: 20px;">{{voucher_code}}</div></div><p style="font-size: 14px; color: #555;">Mã giảm giá có hiệu lực trong vòng 30 ngày kể từ hôm nay.</p>',
        variables: 'customer_name, voucher_code, discount_value',
        description: 'Gửi chúc mừng sinh nhật khách hàng kèm mã giảm giá.',
      },
      {
        name: 'Gửi mã giảm giá',
        slug: 'voucher_email',
        subject: 'Quà tặng đặc biệt: Nhận ngay mã giảm giá {{discount_value}} từ TOAN Store',
        htmlBody:
          '<p>Xin chào&nbsp;<strong style="color: #111;">{{customer_name}},</strong></p><p>Chúng tôi xin gửi tặng bạn một mã giảm giá đặc biệt để mua sắm các sản phẩm mới nhất tại TOAN Store:</p><div style="border: 2px dashed #f04e40; background-color: #fcfcfc; margin: 30px 0; text-align: center; padding: 20px;"><p style="margin: 0; color: #666; font-size: 12px; letter-spacing: 2px;">MÃ GIẢM GIÁ</p><h2 style="font-size: 40px; margin: 10px 0; color: #f04e40;">{{discount_value}}</h2><div style="background: #f04e40; color: #fff; padding: 10px; display: inline-block; letter-spacing: 3px; font-weight: bold; font-size: 20px;">{{voucher_code}}</div></div><p style="font-size: 14px; color: #555;">Mã giảm giá có hiệu lực đến ngày {{expiry_date}}.</p>',
        variables: 'customer_name, voucher_code, discount_value, expiry_date',
        description: 'Gửi mã giảm giá khuyến mãi/tri ân cho khách hàng.',
      },
      {
        name: 'Đơn hàng đang giao',
        slug: 'shipping_notification',
        subject: 'Đơn hàng #{{order_number}} đang được giao - TOAN Store',
        htmlBody:
          '<p>Xin chào&nbsp;<strong style="color: #111;">{{customer_name}},</strong></p><p>Đơn hàng <strong style="color: #111;">#{{order_number}}</strong> của bạn đã được giao cho đơn vị vận chuyển.</p><div style="text-align: left; padding: 15px; background: #f9f9f9; border-radius: 8px; margin: 20px 0;"><p style="margin: 5px 0;"><strong>Đơn vị vận chuyển:</strong> {{carrier}}</p><p style="margin: 5px 0;"><strong>Mã vận đơn:</strong> {{tracking_number}}</p></div><p>Hãy sẵn sàng nhận hàng nhé!</p>',
        variables: 'customer_name, order_number, carrier, tracking_number',
        description: 'Gửi khi đơn hàng chuyển sang trạng thái đang giao.',
      },
      {
        name: 'Giao hàng thành công',
        slug: 'delivery_confirmation',
        subject: 'Đơn hàng #{{order_number}} đã giao thành công - TOAN Store',
        htmlBody:
          '<p>Xin chào&nbsp;<strong style="color: #111;">{{customer_name}},</strong></p><p>Đơn hàng <strong style="color: #111;">#{{order_number}}</strong> đã được giao thành công!</p><p>Cảm ơn bạn đã mua sắm tại TOAN Store. Chúng tôi hy vọng bạn hài lòng với sản phẩm đã nhận.</p>',
        variables: 'customer_name, order_number',
        description: 'Gửi khi đơn hàng giao thành công đến tay khách hàng.',
      },
      {
        name: 'Hủy đơn hàng',
        slug: 'order_cancelled',
        subject: 'Xác nhận hủy đơn hàng #{{order_number}} - TOAN Store',
        htmlBody:
          '<p>Xin chào&nbsp;<strong style="color: #111;">{{customer_name}},</strong></p><p>Đơn hàng <strong style="color: #111;">#{{order_number}}</strong> của bạn đã được hủy thành công theo yêu cầu.</p><p>Nếu bạn đã thanh toán online, số tiền sẽ được hoàn trả về phương thức thanh toán ban đầu trong vòng 3-5 ngày làm việc.</p>',
        variables: 'customer_name, order_number',
        description: 'Gửi xác nhận khi đơn hàng bị hủy.',
      },
      {
        name: 'Cảnh báo đăng nhập mới',
        slug: 'new_login_alert',
        subject: 'Cảnh báo: Đăng nhập mới vào tài khoản TOAN Store',
        htmlBody:
          '<p>Xin chào&nbsp;<strong style="color: #111;">{{customer_name}},</strong></p><p>Chúng tôi phát hiện một phiên đăng nhập mới vào tài khoản của bạn tại TOAN Store.</p><div style="border-left: 4px solid #18181b; padding: 15px; background: #f9f9f9; margin: 20px 0;"><p style="margin: 5px 0;"><strong>Thời gian:</strong> {{login_time}}</p><p style="margin: 5px 0;"><strong>Địa chỉ IP:</strong> {{ip_address}}</p><p style="margin: 5px 0;"><strong>Vị trí (Dự đoán):</strong> {{location}}</p><p style="margin: 5px 0;"><strong>Thiết bị/Trình duyệt:</strong> {{device}}</p></div><p style="font-size: 14px;">Nếu đây là bạn, bạn có thể bỏ qua email này.</p><p style="color: #d32f2f; font-size: 14px; font-weight: bold;">Nếu không phải bạn, vui lòng đổi mật khẩu ngay lập tức!</p>',
        variables: 'customer_name, login_time, ip_address, location, device',
        description: 'Gửi cảnh báo bảo mật khi phát hiện đăng nhập lạ.',
      },
      {
        name: 'Thay đổi mật khẩu',
        slug: 'password_changed',
        subject: 'Mật khẩu tài khoản của bạn đã được thay đổi',
        htmlBody:
          '<p>Xin chào&nbsp;<strong style="color: #111;">{{customer_name}},</strong></p><p>Mật khẩu tài khoản TOAN Store của bạn vừa được thay đổi thành công.</p><div style="border-left: 4px solid #20bf6b; padding: 15px; background: #f9f9f9; margin: 20px 0;"><p style="margin: 5px 0;"><strong>Thời gian:</strong> {{change_time}}</p><p style="margin: 5px 0;"><strong>Từ địa chỉ IP:</strong> {{ip_address}}</p></div><p style="font-size: 14px;">Nếu bạn thực hiện thay đổi này, bạn có thể an tâm bỏ qua email này.</p><p style="color: #d32f2f; font-size: 14px; font-weight: bold;">Nếu không phải bạn, hãy liên hệ ngay bộ phận hỗ trợ!</p>',
        variables: 'customer_name, change_time, ip_address',
        description: 'Gửi thông báo xác nhận mật khẩu đã đổi thành công.',
      },
      {
        name: 'Nhắc nhở giỏ hàng bị bỏ quên',
        slug: 'abandoned_cart',
        subject: 'Bạn quên {{item_count}} sản phẩm trong giỏ hàng! - TOAN Store',
        htmlBody:
          '<p>Xin chào&nbsp;<strong style="color: #111;">{{customer_name}},</strong></p><p>Bạn còn <strong>{{item_count}} sản phẩm</strong> trong giỏ hàng đang chờ bạn!</p><div style="text-align: left; padding: 15px; background: #f9f9f9; border-radius: 8px; margin: 20px 0;"><p style="margin: 0 0 10px 0;"><strong>Sản phẩm:</strong> {{product_names}}</p><p style="font-size: 20px; font-weight: bold; margin: 0;">Tổng cộng: {{cart_total}}</p></div><p>Đừng để sản phẩm yêu thích hết hàng nhé! Hoàn tất đơn hàng ngay bây giờ.</p>',
        variables: 'customer_name, item_count, product_names, cart_total',
        description: 'Gửi nhắc nhở khi khách hàng bỏ sản phẩm vào giỏ nhưng chưa thanh toán.',
      },
      {
        name: 'Giảm giá sản phẩm yêu thích',
        slug: 'wishlist_sale',
        subject: 'Giảm giá: {{product_name}} trong danh sách yêu thích đã giảm giá!',
        htmlBody:
          '<p>Xin chào&nbsp;<strong style="color: #111;">{{customer_name}},</strong></p><p>Sản phẩm trong danh sách yêu thích của bạn đang giảm giá cực tốt!</p><div style="border: 1px dashed #f04e40; padding: 15px; border-radius: 8px; margin: 20px 0;"><h2 style="font-size: 20px; margin: 0;">{{product_name}}</h2><p style="font-size: 18px; margin-top: 10px;"><span style="text-decoration: line-through; color: #999;">{{old_price}}</span><strong style="color: #f04e40; margin-left: 10px;">{{new_price}}</strong></p></div><p>Hãy ghé website của chúng tôi để sở hữu ngay nhé!</p>',
        variables: 'customer_name, product_name, old_price, new_price, product_id',
        description: 'Gửi khi sản phẩm trong danh sách yêu thích của khách hàng được giảm giá.',
      },
      {
        name: 'Sản phẩm yêu thích có hàng lại',
        slug: 'wishlist_restock',
        subject: 'Hàng về: {{product_name}} đã có hàng trở lại!',
        htmlBody:
          '<p>Xin chào&nbsp;<strong style="color: #111;">{{customer_name}},</strong></p><p>Tin vui! Sản phẩm bạn quan tâm đã có hàng trở lại tại kho.</p><div style="padding: 15px; background: #e6f4ea; border-radius: 8px; margin: 20px 0;"><h2 style="font-size: 20px; margin: 0;">{{product_name}}</h2><p style="color: #28a745; font-weight: 600; margin-top: 8px;">Đã có hàng (Restocked)</p></div><p>Hãy nhanh tay đặt mua trước khi hết hàng lần nữa nhé!</p>',
        variables: 'customer_name, product_name, product_id',
        description: 'Gửi khi sản phẩm trong danh sách yêu thích có hàng trở lại trong kho.',
      },
      {
        name: 'Khảo sát ý kiến khách hàng',
        slug: 'customer_survey',
        subject: 'Chia sẻ trải nghiệm của bạn về đơn hàng #{{order_number}}',
        htmlBody:
          '<p>Xin chào&nbsp;<strong style="color: #111;">{{customer_name}},</strong></p><p>Gần đây bạn đã nhận được sản phẩm từ đơn hàng <strong style="color: #111;">#{{order_number}}</strong>.</p><p>Sự hài lòng của bạn là ưu tiên hàng đầu của chúng tôi. Hãy chia sẻ trải nghiệm mua sắm vừa qua của bạn nhé.</p>',
        variables: 'customer_name, order_number',
        description: 'Gửi sau khi giao hàng thành công để khảo sát mức độ hài lòng.',
      },
      {
        name: 'Bản tin thành viên VIP',
        slug: 'monthly_digest',
        subject: 'Tổng kết hoạt động thành viên tháng này - {{customer_name}}',
        htmlBody:
          '<p>Xin chào&nbsp;<strong style="color: #111;">{{customer_name}},</strong></p><p>Cùng nhìn lại hành trình thành viên của bạn tại TOAN Store trong tháng qua:</p><div style="padding: 20px; background: #f8fafc; border-radius: 12px; margin: 20px 0;"><p style="margin: 5px 0;">Hạng thành viên: <strong>{{tier}}</strong></p><p style="margin: 5px 0;">Điểm tích lũy hiện có: <strong>{{current_points}}</strong></p><p style="margin: 5px 0;">Số tiền đã tiết kiệm: <strong>{{money_saved}}</strong></p><p style="margin: 5px 0; color: #d32f2f;">Điểm sắp hết hạn: <strong>{{points_near_expiry}}</strong></p></div>',
        variables: 'customer_name, tier, current_points, money_saved, points_near_expiry',
        description: 'Gửi tổng kết điểm tích lũy và quyền lợi VIP hàng tháng.',
      },
      {
        name: 'Thăng hạng thành viên',
        slug: 'tier_upgrade',
        subject: 'Chúc mừng bạn đã thăng hạng {{new_tier}} tại TOAN Store!',
        htmlBody:
          '<p>Xin chào&nbsp;<strong style="color: #111;">{{customer_name}},</strong></p><p>Chúc mừng bạn! Nhờ sự ủng hộ nhiệt tình của bạn, mức thẻ hội viên của bạn vừa được thăng hạng thành công.</p><div style="border: 1px solid #eab308; background-color: #fefce8; padding: 20px; text-align: center; margin: 20px 0; border-radius: 8px;"><h2 style="color: #ca8a04; font-size: 24px; margin: 0 0 10px 0;">HẠNG {{new_tier}}</h2><p style="margin: 0; color: #555;">Tổng điểm tích luỹ: <strong>{{total_points}} điểm</strong></p></div><p>Với hạng thẻ mới, bạn sẽ nhận được nhiều đặc quyền, ưu đãi chiết khấu và quà tặng độc quyền từ TOAN Store.</p>',
        variables: 'customer_name, old_tier, new_tier, total_points',
        description: 'Gửi chúc mừng khi khách hàng được thăng hạng hội viên.',
      },
    ];

    for (const d of defaults) {
      try {
        await db.insert(emailTemplates).values(d);
      } catch (e) {
        // Skip duplicates
      }
    }

    return ResponseWrapper.success(null, 'Đã khởi tạo các mẫu email mặc định');
  } catch (error) {
    return ResponseWrapper.serverError();
  }
}
