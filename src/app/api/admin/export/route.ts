import { NextRequest } from 'next/server';
import { requirePermission } from '@/lib/auth/auth';
import { ResponseWrapper } from '@/lib/api/api-response';
import { db } from '@/lib/db/drizzle';
import { sql } from 'drizzle-orm';
import fs from 'fs';
import path from 'path';

export const dynamic = 'force-dynamic';

const EXPORTS_DIR = path.join(process.cwd(), 'private_exports');

// Đảm bảo bảng export_jobs và thư mục tồn tại
async function ensureSetup() {
  if (!fs.existsSync(EXPORTS_DIR)) fs.mkdirSync(EXPORTS_DIR, { recursive: true });
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS \`admin_export_jobs\` (
      \`id\` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      \`type\` VARCHAR(50) NOT NULL COMMENT 'orders|users|inventory|products|suppliers|purchase-orders',
      \`status\` ENUM('pending', 'processing', 'done', 'failed') NOT NULL DEFAULT 'pending',
      \`file_name\` VARCHAR(255) NULL,
      \`total_rows\` INT DEFAULT 0,
      \`error_message\` TEXT NULL,
      \`filters_json\` JSON NULL,
      \`admin_user_id\` BIGINT UNSIGNED NULL,
      \`created_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      \`completed_at\` TIMESTAMP NULL,
      INDEX \`idx_admin_export_jobs_user\` (\`admin_user_id\`),
      INDEX \`idx_admin_export_jobs_status\` (\`status\`),
      CONSTRAINT \`fk_admin_export_jobs_admin_user\` FOREIGN KEY (\`admin_user_id\`) REFERENCES \`admin_users\` (\`id\`) ON DELETE SET NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
  `);
}

/**
 * GET /api/admin/export — lấy danh sách export jobs gần đây
 */
export async function GET(req: NextRequest) {
  try {
    const admin = await requirePermission('read:settings');
    if (!admin) return ResponseWrapper.forbidden('Không có quyền');
    await ensureSetup();

    const jobs: any[] = await db.execute(
      sql`SELECT j.*, u.full_name as admin_name
          FROM admin_export_jobs j
          LEFT JOIN admin_users u ON j.admin_user_id = u.id
          ORDER BY j.created_at DESC
          LIMIT 30`
    );
    const rows = (jobs[0] as any[]).map((r: any) => ({
      ...r,
      downloadUrl:
        r.file_name && r.status === 'done'
          ? `/api/admin/export/download?file=${encodeURIComponent(r.file_name)}`
          : null,
    }));

    return ResponseWrapper.success(rows, 'Lấy danh sách export jobs thành công');
  } catch (error: any) {
    return ResponseWrapper.serverError('Lỗi khi lấy export jobs', error);
  }
}

/**
 * POST /api/admin/export — tạo export job + xử lý ngay (streaming nền)
 * Body: { type: 'orders'|'users'|'inventory', filters?: object }
 */
export async function POST(req: NextRequest) {
  try {
    const admin = await requirePermission('read:settings');
    if (!admin) return ResponseWrapper.forbidden('Không có quyền');
    await ensureSetup();

    const body = await req.json().catch(() => ({}));
    const { type, filters } = body as { type: string; filters?: Record<string, any> };

    const VALID_TYPES = [
      'orders',
      'users',
      'inventory',
      'products',
      'suppliers',
      'purchase-orders',
    ];
    if (!type || !VALID_TYPES.includes(type))
      return ResponseWrapper.badRequest(
        `Loại export không hợp lệ. Hợp lệ: ${VALID_TYPES.join(', ')}`
      );

    // Tạo job record
    const dateStr = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const fileName = `export_${type}_${dateStr}.csv`;

    const insertResult: any = await db.execute(
      sql`INSERT INTO admin_export_jobs (type, status, file_name, filters_json, admin_user_id)
          VALUES (${type}, 'processing', ${fileName}, ${JSON.stringify(filters || {})}, ${admin.userId})`
    );
    const jobId = insertResult[0]?.insertId ?? insertResult?.insertId ?? Date.now();

    // Xử lý export ngay trong request (không cần queue riêng vì Next.js chạy async)
    processExportJob(jobId, type, fileName, filters || {}, admin.userId).catch((e) => {
      console.error(`Export job ${jobId} failed:`, e);
    });

    return ResponseWrapper.success(
      { jobId, fileName, status: 'processing', downloadUrl: null },
      'Đã khởi tạo tác vụ xuất file. Hệ thống đang xử lý, bạn sẽ nhận thông báo khi hoàn tất.'
    );
  } catch (error: any) {
    return ResponseWrapper.serverError('Lỗi khi tạo export job', error);
  }
}

/** Xử lý export job ngầm */
async function processExportJob(
  jobId: number,
  type: string,
  fileName: string,
  filters: Record<string, any>,
  adminUserId: number
) {
  const filePath = path.join(EXPORTS_DIR, fileName);

  try {
    let rows: any[] = [];

    // Truy vấn dữ liệu theo loại với tên cột chuẩn xác từ database
    if (type === 'orders') {
      const result: any = await db.execute(sql`
        SELECT 
          o.order_number AS \`Mã đơn hàng\`,
          COALESCE(
            JSON_UNQUOTE(JSON_EXTRACT(o.shipping_address_snapshot, '$.recipient_name')),
            NULLIF(TRIM(CONCAT(COALESCE(u.first_name, ''), ' ', COALESCE(u.last_name, ''))), ''),
            'Khách vãng lai'
          ) AS \`Tên khách hàng\`,
          COALESCE(o.email, u.email, 'N/A') AS \`Email\`,
          COALESCE(
            JSON_UNQUOTE(JSON_EXTRACT(o.shipping_address_snapshot, '$.phone')),
            o.phone,
            u.phone,
            'N/A'
          ) AS \`Số điện thoại\`,
          o.subtotal AS \`Tạm tính\`,
          o.shipping_fee AS \`Phí vận chuyển\`,
          o.discount AS \`Giảm giá\`,
          o.total AS \`Tổng tiền\`,
          o.payment_method AS \`Phương thức thanh toán\`,
          o.payment_status AS \`Trạng thái thanh toán\`,
          o.status AS \`Trạng thái đơn hàng\`,
          DATE_FORMAT(o.placed_at, '%d/%m/%Y %H:%i:%s') AS \`Thời gian đặt\`
        FROM orders o
        LEFT JOIN users u ON o.user_id = u.id
        WHERE o.deleted_at IS NULL
        ORDER BY o.placed_at DESC
        LIMIT 200000
      `);
      rows = result[0] || [];
    } else if (type === 'users') {
      const result: any = await db.execute(sql`
        SELECT 
          u.id AS \`ID\`,
          u.email AS \`Email\`,
          u.email_encrypted,
          u.is_encrypted,
          NULLIF(TRIM(CONCAT(COALESCE(u.first_name, ''), ' ', COALESCE(u.last_name, ''))), '') AS \`Họ và tên\`,
          u.phone AS \`Số điện thoại\`,
          u.phone_encrypted,
          CASE WHEN u.gender = 'male' THEN 'Nam' WHEN u.gender = 'female' THEN 'Nữ' ELSE 'Khác' END AS \`Giới tính\`,
          CASE WHEN u.is_active = 1 THEN 'Hoạt động' ELSE 'Vô hiệu hóa' END AS \`Trạng thái\`,
          CASE WHEN u.is_banned = 1 THEN 'Bị khóa' ELSE 'Bình thường' END AS \`Khóa tài khoản\`,
          u.membership_tier AS \`Hạng thành viên\`,
          u.available_points AS \`Điểm khả dụng\`,
          DATE_FORMAT(u.created_at, '%d/%m/%Y %H:%i:%s') AS \`Ngày đăng ký\`
        FROM users u
        WHERE u.deleted_at IS NULL
        ORDER BY u.created_at DESC
        LIMIT 200000
      `);
      const rawUsers = result[0] || [];
      const { decrypt } = await import('@/lib/security/encryption');
      rows = rawUsers.map((r: any) => {
        const resolvedEmail =
          r.is_encrypted && r.email_encrypted ? decrypt(r.email_encrypted) : r.Email;
        const resolvedPhone =
          r.is_encrypted && r.phone_encrypted
            ? decrypt(r.phone_encrypted)
            : r['Số điện thoại'] !== '***'
              ? r['Số điện thoại']
              : '';
        const { email_encrypted, is_encrypted, phone_encrypted, ...cleanRow } = r;
        return {
          ...cleanRow,
          Email: resolvedEmail,
          'Số điện thoại': resolvedPhone,
        };
      });
    } else if (type === 'inventory') {
      const result: any = await db.execute(sql`
        SELECT 
          pv.sku AS \`Mã SKU\`,
          p.name AS \`Tên sản phẩm\`,
          pv.size AS \`Kích thước / Dung tích\`,
          COALESCE(pc.name, JSON_UNQUOTE(JSON_EXTRACT(pv.attributes, '$.color')), 'Mặc định') AS \`Màu sắc / Biến thể\`,
          COALESCE(SUM(inv.quantity), 0) AS \`Tồn kho thực tế\`,
          COALESCE(SUM(inv.reserved), 0) AS \`Đang giữ hàng\`,
          (COALESCE(SUM(inv.quantity), 0) - COALESCE(SUM(inv.reserved), 0)) AS \`Khả dụng bán\`,
          pv.price AS \`Đơn giá bán\`,
          DATE_FORMAT(pv.updated_at, '%d/%m/%Y %H:%i:%s') AS \`Cập nhật gần nhất\`
        FROM product_variants pv
        JOIN products p ON pv.product_id = p.id
        LEFT JOIN product_colors pc ON pv.color_id = pc.id
        LEFT JOIN inventory inv ON pv.id = inv.product_variant_id
        WHERE pv.deleted_at IS NULL AND p.deleted_at IS NULL
        GROUP BY pv.id, pv.sku, p.name, pv.size, pc.name, pv.attributes, pv.price, pv.updated_at
        ORDER BY p.name, pv.sku
        LIMIT 200000
      `);
      rows = result[0] || [];
    } else if (type === 'products') {
      const result: any = await db.execute(sql`
        SELECT 
          p.id AS \`ID\`,
          p.sku AS \`Mã SKU gốc\`,
          p.name AS \`Tên sản phẩm\`,
          p.slug AS \`Đường dẫn Slug\`,
          p.gender AS \`Phân loại\`,
          CASE WHEN p.is_active = 1 THEN 'Đang bán' ELSE 'Tạm ẩn' END AS \`Trạng thái\`,
          p.price_cache AS \`Giá bán\`,
          p.msrp_price AS \`Giá niêm yết\`,
          p.cost_price AS \`Giá vốn\`,
          c.name AS \`Danh mục\`,
          DATE_FORMAT(p.created_at, '%d/%m/%Y %H:%i:%s') AS \`Ngày tạo\`
        FROM products p
        LEFT JOIN categories c ON p.category_id = c.id
        WHERE p.deleted_at IS NULL
        ORDER BY p.created_at DESC
        LIMIT 200000
      `);
      rows = result[0] || [];
    } else if (type === 'suppliers') {
      const result: any = await db.execute(sql`
        SELECT 
          s.id AS \`ID\`,
          s.code AS \`Mã nhà cung cấp\`,
          s.name AS \`Tên nhà cung cấp\`,
          s.contact_name AS \`Người liên hệ\`,
          s.email AS \`Email\`,
          s.phone AS \`Số điện thoại\`,
          s.address AS \`Địa chỉ\`,
          CASE WHEN s.status = 'active' THEN 'Đang hợp tác' ELSE 'Tạm dừng' END AS \`Trạng thái\`,
          DATE_FORMAT(s.created_at, '%d/%m/%Y %H:%i:%s') AS \`Ngày tạo\`
        FROM suppliers s
        WHERE s.deleted_at IS NULL
        ORDER BY s.name
        LIMIT 200000
      `);
      rows = result[0] || [];
    } else if (type === 'purchase-orders') {
      const result: any = await db.execute(sql`
        SELECT 
          po.po_number AS \`Mã đơn nhập\`,
          s.name AS \`Nhà cung cấp\`,
          s.code AS \`Mã NCC\`,
          po.status AS \`Trạng thái\`,
          po.total_amount AS \`Tổng tiền nhập\`,
          DATE_FORMAT(po.expected_delivery, '%d/%m/%Y %H:%i:%s') AS \`Dự kiến giao\`,
          DATE_FORMAT(po.received_at, '%d/%m/%Y %H:%i:%s') AS \`Thời gian nhận hàng\`,
          DATE_FORMAT(po.created_at, '%d/%m/%Y %H:%i:%s') AS \`Ngày tạo\`
        FROM purchase_orders po
        LEFT JOIN suppliers s ON po.supplier_id = s.id
        WHERE po.deleted_at IS NULL
        ORDER BY po.created_at DESC
        LIMIT 200000
      `);
      rows = result[0] || [];
    }

    // CSV Sanitizer to prevent Formula Injection (=, +, -, @)
    const sanitizeCSV = (value: any) => {
      if (value === null || value === undefined) return '""';
      const str = String(value);
      if (/^[=+\-@\t\r]/.test(str)) {
        return `"\t${str.replace(/"/g, '""')}"`;
      }
      return `"${str.replace(/"/g, '""')}"`;
    };

    // Build CSV với UTF-8 BOM
    if (rows.length === 0) {
      await db.execute(
        sql`UPDATE admin_export_jobs SET status='done', total_rows=0, completed_at=NOW() WHERE id=${jobId}`
      );
      // Tạo file rỗng
      fs.writeFileSync(filePath, '\uFEFFKhông có dữ liệu', 'utf8');
    } else {
      const BOM = '\uFEFF';
      const columns = Object.keys(rows[0]);
      const header = columns.map((c) => `"${c}"`).join(',');
      const dataRows = rows.map((row) => columns.map((col) => sanitizeCSV(row[col])).join(','));
      const csvContent = BOM + [header, ...dataRows].join('\n');
      fs.writeFileSync(filePath, csvContent, 'utf8');

      await db.execute(
        sql`UPDATE admin_export_jobs SET status='done', total_rows=${rows.length}, completed_at=NOW() WHERE id=${jobId}`
      );
    }

    // Gửi thông báo chuông cho admin (vào bảng notifications - dùng user_id của admin)
    try {
      await db.execute(sql`
        INSERT INTO notifications (user_id, title, message, type, link_url)
        VALUES (${adminUserId}, ${'File xuất dữ liệu đã sẵn sàng'},
          ${`Xuất ${type} hoàn tất (${rows.length.toLocaleString()} dòng). Nhấn để tải xuống.`},
          ${'success'}, ${`/api/admin/export/download?file=${encodeURIComponent(fileName)}`})
      `);
    } catch {
      /* notification không bắt buộc */
    }

    // Gửi email thông báo
    try {
      const { sendEmail } = await import('@/lib/mail/mail');
      const [adminRow]: any = await db.execute(
        sql`SELECT email, full_name FROM admin_users WHERE id = ${adminUserId} LIMIT 1`
      );
      const adminInfo = (adminRow as any[])[0];
      if (adminInfo?.email) {
        await sendEmail({
          to: adminInfo.email,
          subject: `[TOAN STORE] Xuất file ${type} hoàn tất`,
          html: `
            <h2>File xuất dữ liệu đã sẵn sàng 🎉</h2>
            <p>Xin chào <strong>${adminInfo.full_name || 'Admin'}</strong>,</p>
            <p>Tác vụ xuất dữ liệu <strong>${type}</strong> đã hoàn tất với <strong>${rows.length.toLocaleString()} dòng</strong>.</p>
            <p>
              <a href="${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/api/admin/export/download?file=${encodeURIComponent(fileName)}"
                style="background:#000;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:bold;">
                📥 Tải xuống file CSV
              </a>
            </p>
            <p style="color:#888;font-size:12px;">File sẽ có sẵn trong 7 ngày. Sau đó sẽ bị dọn dẹp tự động.</p>
          `,
        });
      }
    } catch {
      /* email không bắt buộc */
    }
  } catch (error: any) {
    console.error(`Export job ${jobId} processing error:`, error);
    await db
      .execute(
        sql`UPDATE admin_export_jobs SET status='failed', error_message=${error?.message?.slice(0, 500) || 'Lỗi không xác định'}, completed_at=NOW() WHERE id=${jobId}`
      )
      .catch(() => {});
  }
}
