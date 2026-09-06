/**
 * Danh Mục Toàn Diện 47 Phân Hệ Nghiệp Vụ Web Admin TOAN Store
 * Dành cho Telegram Bot Điều Hành
 */

export interface AdminCategory {
  id: string;
  name: string;
  icon: string;
  description: string;
  pages: AdminPage[];
}

export interface AdminPage {
  slug: string;
  name: string;
  icon: string;
  path: string;
  description: string;
  requiredPermissions: string[];
}

export const ADMIN_CATEGORIES: AdminCategory[] = [
  {
    id: 'finance',
    name: '1. Tài Chính, Báo Cáo & Phân Tích',
    icon: '📊',
    description: 'Doanh số, báo cáo lợi nhuận, phân tích phễu, AI giám sát rủi ro và vận chuyển',
    pages: [
      {
        slug: 'dashboard',
        name: 'Bảng Điều Khiển (Dashboard)',
        icon: '📊',
        path: '/admin/dashboard',
        description: 'Tổng quan doanh số, đơn hàng, khách truy cập và KPIs kinh doanh',
        requiredPermissions: ['view_reports', 'read:reports', 'all'],
      },
      {
        slug: 'reports',
        name: 'Báo Cáo Doanh Thu (Reports)',
        icon: '📑',
        path: '/admin/reports',
        description: 'Báo cáo doanh thu theo ngày, tuần, tháng, quý và phương thức thanh toán',
        requiredPermissions: ['view_reports', 'read:reports', 'all'],
      },
      {
        slug: 'analytics',
        name: 'Phân Tích Nâng Cao (Analytics)',
        icon: '📈',
        path: '/admin/analytics',
        description: 'Phân tích hành vi khách hàng, tỷ lệ chuyển đổi, cohort và nguồn truy cập',
        requiredPermissions: ['view_reports', 'read:reports', 'all'],
      },
      {
        slug: 'ai-monitor',
        name: 'AI Giám Sát Rủi Ro (AI Monitor)',
        icon: '🤖',
        path: '/admin/ai-monitor',
        description: 'Trí tuệ nhân tạo quét đơn hàng giá trị lớn, phát hiện gian lận và boom hàng',
        requiredPermissions: ['view_reports', 'read:reports', 'all'],
      },
      {
        slug: 'shipping',
        name: 'Vận Chuyển & Phí Ship',
        icon: '🚚',
        path: '/admin/shipping',
        description: 'Đơn vị vận chuyển (GHTK, GHN, Viettel Post) và bảng phí giao hàng',
        requiredPermissions: ['manage_orders', 'read:orders', 'all'],
      },
      {
        slug: 'settings',
        name: 'Cài Đặt Cổng Thanh Toán',
        icon: '💳',
        path: '/admin/settings',
        description: 'Cấu hình VietQR SePay, VNPAY, MoMo, COD và giới hạn thanh toán',
        requiredPermissions: ['read:settings', 'manage_settings', 'all'],
      },
    ],
  },
  {
    id: 'orders',
    name: '2. Đơn Hàng, Xử Lý & Đổi Trả',
    icon: '🛒',
    description: 'Xử lý đơn hàng, quy trình đóng gói, xuất kho, đổi trả RMA và bồi hoàn',
    pages: [
      {
        slug: 'orders',
        name: 'Quản Lý Đơn Hàng (Orders)',
        icon: '🛒',
        path: '/admin/orders',
        description: 'Danh sách đơn hàng, duyệt đơn, in phiếu giao và cập nhật tiến độ',
        requiredPermissions: ['manage_orders', 'read:orders', 'all'],
      },
      {
        slug: 'returns-exchanges',
        name: 'Đổi Trả Hàng (RMA)',
        icon: '🔄',
        path: '/admin/returns-exchanges',
        description: 'Tiếp nhận yêu cầu đổi size, đổi mẫu và trả hàng hoàn tiền từ khách',
        requiredPermissions: ['manage_orders', 'read:returns', 'all'],
      },
      {
        slug: 'refunds',
        name: 'Yêu Cầu Hoàn Tiền (Refunds)',
        icon: '↩️',
        path: '/admin/refunds',
        description: 'Xử lý hoàn tiền qua SePay / VNPAY / MoMo cho các đơn hủy hoặc trả',
        requiredPermissions: ['manage_orders', 'read:refunds', 'all'],
      },
      {
        slug: 'automation',
        name: 'Tự Động Hóa (Automation)',
        icon: '⚡',
        path: '/admin/automation',
        description: 'Quy tắc tự động hủy đơn quá hạn, tự động gửi email và thông báo',
        requiredPermissions: ['read:settings', 'manage_settings', 'all'],
      },
      {
        slug: 'trash',
        name: 'Thùng Rác Dữ Liệu (Trash)',
        icon: '🗑️',
        path: '/admin/trash',
        description: 'Khôi phục hoặc xóa vĩnh viễn các đơn hàng và dữ liệu đã xóa mềm',
        requiredPermissions: ['read:settings', 'all'],
      },
    ],
  },
  {
    id: 'inventory',
    name: '3. Sản Phẩm, Kho Bãi & Cung Ứng',
    icon: '📦',
    description: 'Danh mục giày Nike, kiểm kho, đơn nhập hàng PO, nhà cung cấp và chuỗi chi nhánh',
    pages: [
      {
        slug: 'products',
        name: 'Sản Phẩm & Biến Thể',
        icon: '👟',
        path: '/admin/products',
        description: 'Danh sách giày, biến thể size/màu, giá bán, giá sale và hình ảnh',
        requiredPermissions: ['manage_products', 'view_products', 'all'],
      },
      {
        slug: 'categories',
        name: 'Danh Mục Sản Phẩm',
        icon: '📁',
        path: '/admin/categories',
        description: 'Cây danh mục: Running, Basketball, Lifestyle, Jordan, v.v.',
        requiredPermissions: ['manage_products', 'all'],
      },
      {
        slug: 'inventory',
        name: 'Quản Lý Tồn Kho (Inventory)',
        icon: '📦',
        path: '/admin/inventory',
        description: 'Kiểm kê số lượng tồn kho từng size, cảnh báo hết hàng và lịch sử nhập/xuất',
        requiredPermissions: ['manage_inventory', 'read:inventory', 'all'],
      },
      {
        slug: 'purchase-orders',
        name: 'Đơn Nhập Hàng (PO)',
        icon: '🏭',
        path: '/admin/purchase-orders',
        description: 'Tạo và phê duyệt đơn đặt hàng từ xưởng hoặc nhà phân phối Nike',
        requiredPermissions: ['manage_inventory', 'read:suppliers', 'all'],
      },
      {
        slug: 'suppliers',
        name: 'Nhà Cung Cấp (Suppliers)',
        icon: '🏢',
        path: '/admin/suppliers',
        description: 'Danh bạ đối tác cung ứng, đầu mối liên hệ và điều khoản thanh toán',
        requiredPermissions: ['manage_inventory', 'read:suppliers', 'all'],
      },
      {
        slug: 'warehouses',
        name: 'Hệ Thống Kho Bãi',
        icon: '🏬',
        path: '/admin/warehouses',
        description: 'Quản lý các kho chứa hàng: Kho Tổng, Kho Trung Chuyển, Kho HCM/HN',
        requiredPermissions: ['manage_inventory', 'read:inventory', 'all'],
      },
      {
        slug: 'stores',
        name: 'Chuỗi Chi Nhánh Cửa Hàng',
        icon: '🏪',
        path: '/admin/stores',
        description: 'Địa chỉ, hotline, giờ mở cửa các điểm bán lẻ trực tiếp của TOAN Store',
        requiredPermissions: ['read:settings', 'all'],
      },
      {
        slug: 'size-charts',
        name: 'Bảng Size Giày Chuẩn',
        icon: '📐',
        path: '/admin/size-charts',
        description: 'Bảng quy đổi kích cỡ chuẩn Nike US/UK/EU/CM cho khách hàng',
        requiredPermissions: ['manage_products', 'all'],
      },
    ],
  },
  {
    id: 'crm',
    name: '4. Khách Hàng, CRM & CSKH',
    icon: '👥',
    description:
      'Hồ sơ người dùng, CSKH trực tuyến, đánh giá sản phẩm, điểm thưởng và quyền riêng tư',
    pages: [
      {
        slug: 'users',
        name: 'Quản Lý Khách Hàng (Users)',
        icon: '👥',
        path: '/admin/users',
        description: 'Danh sách thành viên, tổng chi tiêu, lịch sử mua và trạng thái tài khoản',
        requiredPermissions: ['manage_users', 'read:users', 'all'],
      },
      {
        slug: 'support',
        name: 'CSKH Live Chat (Support)',
        icon: '💬',
        path: '/admin/support',
        description: 'Hộp thoại tư vấn trực tuyến 2 chiều với khách hàng đang trên website',
        requiredPermissions: ['write:support', 'read:support', 'all'],
      },
      {
        slug: 'reviews',
        name: 'Đánh Giá & Nhận Xét',
        icon: '⭐',
        path: '/admin/reviews',
        description: 'Kiểm duyệt nhận xét, hình ảnh feedback và phản hồi đánh giá khách hàng',
        requiredPermissions: ['read:reviews', 'manage_products', 'all'],
      },
      {
        slug: 'loyalty',
        name: 'Điểm Thưởng Loyalty (Tiers)',
        icon: '🏆',
        path: '/admin/loyalty',
        description: 'Hạng thành viên (Đồng, Bạc, Vàng, Kim Cương), tỷ lệ tích điểm và đổi quà',
        requiredPermissions: ['manage_users', 'all'],
      },
      {
        slug: 'wishlist',
        name: 'Sản Phẩm Yêu Thích (Wishlist)',
        icon: '❤️',
        path: '/admin/wishlist',
        description: 'Theo dõi các sản phẩm khách đang quan tâm chờ giảm giá hoặc restock',
        requiredPermissions: ['view_products', 'all'],
      },
      {
        slug: 'data-requests',
        name: 'Quyền Riêng Tư (GDPR)',
        icon: '📑',
        path: '/admin/data-requests',
        description:
          'Xử lý các yêu cầu xuất dữ liệu hoặc xóa tài khoản vĩnh viễn theo chuẩn bảo mật',
        requiredPermissions: ['manage_users', 'read:settings', 'all'],
      },
    ],
  },
  {
    id: 'marketing',
    name: '5. Marketing, Khuyến Mãi & Tăng Trưởng',
    icon: '⚡',
    description: 'Mã giảm giá, Flash Sales, Combos, Gift Cards, Banners và Tiếp thị liên kết',
    pages: [
      {
        slug: 'vouchers',
        name: 'Mã Giảm Giá (Vouchers)',
        icon: '🎟️',
        path: '/admin/vouchers',
        description: 'Tạo mã voucher giảm theo %, số tiền cố định, điều kiện đơn tối thiểu',
        requiredPermissions: ['manage_products', 'read:vouchers', 'all'],
      },
      {
        slug: 'flash-sales',
        name: 'Giờ Vàng Flash Sales',
        icon: '⚡',
        path: '/admin/flash-sales',
        description: 'Lên lịch đợt giảm giá thần tốc theo khung giờ giới hạn số lượng',
        requiredPermissions: ['manage_products', 'all'],
      },
      {
        slug: 'combos',
        name: 'Combo Khuyến Mãi',
        icon: '🎁',
        path: '/admin/combos',
        description: 'Gói combo mua kèm giảm giá (ví dụ: Mua giày tặng tất Nike hoặc vệ sinh giày)',
        requiredPermissions: ['manage_products', 'all'],
      },
      {
        slug: 'gift-cards',
        name: 'Thẻ Quà Tặng (Gift Cards)',
        icon: '💳',
        path: '/admin/gift-cards',
        description: 'Phát hành thẻ quà tặng điện tử với mã bảo mật nạp tiền mua hàng',
        requiredPermissions: ['manage_products', 'all'],
      },
      {
        slug: 'banners',
        name: 'Banner Chiến Dịch',
        icon: '🖼️',
        path: '/admin/banners',
        description: 'Hình ảnh slider trang chủ, banner bộ sưu tập mới và popup ưu đãi',
        requiredPermissions: ['manage_products', 'all'],
      },
      {
        slug: 'referrals',
        name: 'Tiếp Thị Liên Kết (Referrals)',
        icon: '🤝',
        path: '/admin/referrals',
        description: 'Chương trình giới thiệu bạn bè nhận thưởng và hoa hồng Affiliate',
        requiredPermissions: ['manage_users', 'all'],
      },
      {
        slug: 'marketing',
        name: 'Email Newsletter & Khuyến Mãi',
        icon: '📧',
        path: '/admin/marketing',
        description: 'Thu thập danh sách email đăng ký và gửi tin tức khuyến mãi định kỳ',
        requiredPermissions: ['manage_products', 'all'],
      },
    ],
  },
  {
    id: 'content',
    name: '6. Nội Dung, Truyền Thông & Giao Diện',
    icon: '📰',
    description: 'Bài viết tin tức, media Cloudinary, hộp thư liên hệ, câu hỏi FAQs và trang tĩnh',
    pages: [
      {
        slug: 'news',
        name: 'Tin Tức & Blog Giày',
        icon: '📰',
        path: '/admin/news',
        description: 'Đăng bài viết chia sẻ kinh nghiệm chọn giày, unbox và tin tức thời trang',
        requiredPermissions: ['manage_products', 'all'],
      },
      {
        slug: 'media',
        name: 'Thư Viện Media (Cloudinary/R2)',
        icon: '🎨',
        path: '/admin/media',
        description: 'Quản lý toàn bộ hình ảnh sản phẩm, banner và video đã tải lên đám mây',
        requiredPermissions: ['manage_products', 'all'],
      },
      {
        slug: 'contact',
        name: 'Hộp Thư Liên Hệ (Contact)',
        icon: '📩',
        path: '/admin/contact',
        description: 'Hộp thư tiếp nhận thắc mắc và góp ý của khách hàng gửi từ trang Liên hệ',
        requiredPermissions: ['read:support', 'all'],
      },
      {
        slug: 'faqs',
        name: 'Câu Hỏi Thường Gặp (FAQs)',
        icon: '❓',
        path: '/admin/faqs',
        description: 'Bộ câu hỏi và lời giải đáp về chính sách bảo hành, đổi trả, ship hàng',
        requiredPermissions: ['manage_products', 'all'],
      },
      {
        slug: 'careers',
        name: 'Tuyển Dụng & Ứng Viên',
        icon: '💼',
        path: '/admin/careers',
        description: 'Đăng tin tuyển dụng nhân viên bán hàng, kho, CSKH và tiếp nhận hồ sơ',
        requiredPermissions: ['read:settings', 'all'],
      },
      {
        slug: 'menus',
        name: 'Cấu Hình Menu Điều Hướng',
        icon: '🌲',
        path: '/admin/menus',
        description: 'Cấu hình các liên kết trên thanh điều hướng Header và Footer website',
        requiredPermissions: ['manage_settings', 'all'],
      },
      {
        slug: 'pages',
        name: 'Quản Lý Trang Tĩnh & Nội Dung',
        icon: '📄',
        path: '/admin/pages',
        description: 'Chỉnh sửa nội dung trang Giới thiệu, Chính sách bảo mật, Điều khoản dịch vụ',
        requiredPermissions: ['manage_settings', 'all'],
      },
    ],
  },
  {
    id: 'system',
    name: '7. Quản Trị Hệ Thống, Bảo Mật & Kỹ Thuật',
    icon: '🛡️',
    description: 'Nhân sự, phân quyền vai trò RBAC, audit log, tường lửa, sao lưu CSDL và SEO',
    pages: [
      {
        slug: 'staff',
        name: 'Nhân Viên Quản Trị (Staff)',
        icon: '👥',
        path: '/admin/staff',
        description: 'Danh sách tài khoản admin/nhân viên, cấp quyền và trạng thái hoạt động',
        requiredPermissions: ['manage_staff', 'all'],
      },
      {
        slug: 'roles',
        name: 'Phân Quyền Vai Trò (RBAC)',
        icon: '🔑',
        path: '/admin/roles',
        description: 'Ma trận quyền hạn chi tiết theo vai trò: Super Admin, Quản lý, Kho, CSKH',
        requiredPermissions: ['manage_staff', 'all'],
      },
      {
        slug: 'audit-logs',
        name: 'Nhật Ký Kiểm Toán (Audit Logs)',
        icon: '📋',
        path: '/admin/audit-logs',
        description: 'Ghi lại 100% mọi thao tác thêm, sửa, xóa, duyệt đơn của nhân viên',
        requiredPermissions: ['read:audit_logs', 'all'],
      },
      {
        slug: 'security',
        name: 'Tường Lửa & Chặn IP (Security)',
        icon: '🛡️',
        path: '/admin/security',
        description: 'Danh sách IP bị chặn, chống Brute-force và lịch sử các đợt tấn công mạng',
        requiredPermissions: ['manage_security', 'all'],
      },
      {
        slug: 'backup',
        name: 'Sao Lưu Cơ Sở Dữ Liệu (Backup)',
        icon: '💾',
        path: '/admin/backup',
        description: 'Tải xuống bản dump SQL sao lưu toàn bộ đơn hàng, sản phẩm và khách hàng',
        requiredPermissions: ['read:settings', 'all'],
      },
      {
        slug: 'seo',
        name: 'Cấu Hình SEO & Meta Tags',
        icon: '🌐',
        path: '/admin/seo',
        description: 'Tối ưu hóa từ khóa Google, OpenGraph Facebook, thẻ canonical và sitemap',
        requiredPermissions: ['manage_settings', 'all'],
      },
      {
        slug: 'telegram',
        name: 'Cấu Hình Bot Telegram',
        icon: '🤖',
        path: '/admin/telegram',
        description: 'Quản lý Token, Chat ID, nút bấm nhanh và bật/tắt các loại thông báo',
        requiredPermissions: ['read:settings', 'all'],
      },
      {
        slug: 'notifications',
        name: 'Thông Báo & Broadcast',
        icon: '🔔',
        path: '/admin/notifications',
        description: 'Gửi thông báo đẩy hàng loạt (Broadcast) tới toàn bộ thành viên website',
        requiredPermissions: ['manage_settings', 'all'],
      },
    ],
  },
];

// Danh sách phẳng gồm đầy đủ 47 trang để tra cứu nhanh
export const ALL_ADMIN_PAGES: AdminPage[] = ADMIN_CATEGORIES.flatMap((c) => c.pages);

/**
 * Từ điển ánh xạ từ khóa viết tắt, tiếng Việt, số ít/số nhiều tới chính xác slug của 47 phân hệ
 */
export const PAGE_ALIASES: Record<string, string> = {
  // 1. Tài chính, báo cáo & phân tích
  dashboard: 'dashboard',
  tongquan: 'dashboard',
  'tong-quan': 'dashboard',
  report: 'reports',
  reports: 'reports',
  baocao: 'reports',
  'bao-cao': 'reports',
  doanhthu: 'reports',
  'doanh-thu': 'reports',
  analytic: 'analytics',
  analytics: 'analytics',
  phantich: 'analytics',
  'phan-tich': 'analytics',
  ai: 'ai-monitor',
  'ai-monitor': 'ai-monitor',
  aimonitor: 'ai-monitor',
  gianlan: 'ai-monitor',
  'gian-lan': 'ai-monitor',
  fraud: 'ai-monitor',
  ship: 'shipping',
  shipping: 'shipping',
  vanchuyen: 'shipping',
  'van-chuyen': 'shipping',
  giaohang: 'shipping',
  setting: 'settings',
  settings: 'settings',
  caidat: 'settings',
  'cai-dat': 'settings',
  thanhtoan: 'settings',
  'thanh-toan': 'settings',
  payment: 'settings',
  payments: 'settings',

  // 2. Đơn hàng & xử lý
  order: 'orders',
  orders: 'orders',
  donhang: 'orders',
  'don-hang': 'orders',
  don: 'orders',
  return: 'returns-exchanges',
  returns: 'returns-exchanges',
  'returns-exchanges': 'returns-exchanges',
  'return-exchange': 'returns-exchanges',
  rma: 'returns-exchanges',
  doitra: 'returns-exchanges',
  'doi-tra': 'returns-exchanges',
  refund: 'refunds',
  refunds: 'refunds',
  hoantien: 'refunds',
  'hoan-tien': 'refunds',
  automation: 'automation',
  tudong: 'automation',
  tudonghoa: 'automation',
  'tu-dong-hoa': 'automation',
  trash: 'trash',
  thungrac: 'trash',
  'thung-rac': 'trash',

  // 3. Sản phẩm, kho & cung ứng
  product: 'products',
  products: 'products',
  sanpham: 'products',
  'san-pham': 'products',
  sp: 'products',
  category: 'categories',
  categories: 'categories',
  danhmuc: 'categories',
  'danh-muc': 'categories',
  inventory: 'inventory',
  kho: 'inventory',
  tonkho: 'inventory',
  'ton-kho': 'inventory',
  po: 'purchase-orders',
  'purchase-order': 'purchase-orders',
  'purchase-orders': 'purchase-orders',
  purchaseorder: 'purchase-orders',
  purchaseorders: 'purchase-orders',
  nhaphang: 'purchase-orders',
  'nhap-hang': 'purchase-orders',
  supplier: 'suppliers',
  suppliers: 'suppliers',
  ncc: 'suppliers',
  nhacungcap: 'suppliers',
  'nha-cung-cap': 'suppliers',
  warehouse: 'warehouses',
  warehouses: 'warehouses',
  khobai: 'warehouses',
  'kho-bai': 'warehouses',
  store: 'stores',
  stores: 'stores',
  cuahang: 'stores',
  'cua-hang': 'stores',
  chinhanh: 'stores',
  'chi-nhanh': 'stores',
  showroom: 'stores',
  size: 'size-charts',
  sizes: 'size-charts',
  'size-chart': 'size-charts',
  'size-charts': 'size-charts',
  sizechart: 'size-charts',
  sizecharts: 'size-charts',
  bangsize: 'size-charts',
  'bang-size': 'size-charts',

  // 4. Khách hàng & CSKH
  user: 'users',
  users: 'users',
  khachhang: 'users',
  'khach-hang': 'users',
  khach: 'users',
  thanhvien: 'users',
  member: 'users',
  members: 'users',
  support: 'support',
  cskh: 'support',
  chat: 'support',
  livechat: 'support',
  review: 'reviews',
  reviews: 'reviews',
  danhgia: 'reviews',
  'danh-gia': 'reviews',
  nhanxet: 'reviews',
  loyalty: 'loyalty',
  diemthuong: 'loyalty',
  'diem-thuong': 'loyalty',
  hangthanhvien: 'loyalty',
  wishlist: 'wishlist',
  yeuthich: 'wishlist',
  'yeu-thich': 'wishlist',
  'data-request': 'data-requests',
  'data-requests': 'data-requests',
  datarequests: 'data-requests',
  gdpr: 'data-requests',
  privacy: 'data-requests',

  // 5. Marketing & bán hàng
  voucher: 'vouchers',
  vouchers: 'vouchers',
  magiamgia: 'vouchers',
  'ma-giam-gia': 'vouchers',
  giamgia: 'vouchers',
  coupon: 'vouchers',
  coupons: 'vouchers',
  flashsale: 'flash-sales',
  flashsales: 'flash-sales',
  'flash-sale': 'flash-sales',
  'flash-sales': 'flash-sales',
  giovang: 'flash-sales',
  combo: 'combos',
  combos: 'combos',
  giftcard: 'gift-cards',
  giftcards: 'gift-cards',
  'gift-card': 'gift-cards',
  'gift-cards': 'gift-cards',
  thequatang: 'gift-cards',
  'the-qua-tang': 'gift-cards',
  banner: 'banners',
  banners: 'banners',
  quangcao: 'banners',
  referral: 'referrals',
  referrals: 'referrals',
  affiliate: 'referrals',
  tiepthilienket: 'referrals',
  marketing: 'marketing',
  newsletter: 'marketing',
  email: 'marketing',

  // 6. Nội dung & giao diện
  news: 'news',
  tintuc: 'news',
  'tin-tuc': 'news',
  blog: 'news',
  baiviet: 'news',
  media: 'media',
  thuvien: 'media',
  hinhanh: 'media',
  cloudinary: 'media',
  contact: 'contact',
  contacts: 'contact',
  lienhe: 'contact',
  'lien-he': 'contact',
  hopthu: 'contact',
  faq: 'faqs',
  faqs: 'faqs',
  hoidap: 'faqs',
  'hoi-dap': 'faqs',
  career: 'careers',
  careers: 'careers',
  tuyendung: 'careers',
  'tuyen-dung': 'careers',
  ungvien: 'careers',
  menu: 'menus',
  menus: 'menus',
  dieuhuong: 'menus',
  page: 'pages',
  pages: 'pages',
  trangtinh: 'pages',
  'page-content': 'pages',

  // 7. Hệ thống & bảo mật
  staff: 'staff',
  nhanvien: 'staff',
  'nhan-vien': 'staff',
  quantri: 'staff',
  role: 'roles',
  roles: 'roles',
  phanquyen: 'roles',
  'phan-quyen': 'roles',
  rbac: 'roles',
  audit: 'audit-logs',
  'audit-log': 'audit-logs',
  'audit-logs': 'audit-logs',
  auditlog: 'audit-logs',
  auditlogs: 'audit-logs',
  nhatky: 'audit-logs',
  kiemtoan: 'audit-logs',
  security: 'security',
  baomat: 'security',
  'bao-mat': 'security',
  tuonglua: 'security',
  firewall: 'security',
  backup: 'backup',
  saoluu: 'backup',
  'sao-luu': 'backup',
  seo: 'seo',
  google: 'seo',
  metatags: 'seo',
  telegram: 'telegram',
  bot: 'telegram',
  notification: 'notifications',
  notifications: 'notifications',
  thongbao: 'notifications',
  'thong-bao': 'notifications',
  broadcast: 'notifications',
  push: 'notifications',
};

/**
 * Tìm kiếm trang admin thông minh theo slug, alias, tên hoặc từ khóa
 */
export function findAdminPage(keyword: string): AdminPage | undefined {
  let clean = keyword
    .toLowerCase()
    .trim()
    .replace(/^https?:\/\/[^\/]+/i, '') // bỏ domain nếu dán link
    .replace(/^\/admin\//, '')
    .replace(/^\//, '')
    .replace(/\s+/g, '-');

  if (!clean) return undefined;

  // 1. Tra cứu theo Alias chuẩn hóa trước
  const aliasedSlug = PAGE_ALIASES[clean] || PAGE_ALIASES[clean.replace(/-/g, '')];
  if (aliasedSlug) {
    const found = ALL_ADMIN_PAGES.find((p) => p.slug === aliasedSlug);
    if (found) return found;
  }

  // 2. Tra cứu theo dạng số ít/số nhiều (vd: store <-> stores, product <-> products)
  const singular = clean.endsWith('s') ? clean.slice(0, -1) : clean;
  const plural = clean.endsWith('s') ? clean : `${clean}s`;

  return ALL_ADMIN_PAGES.find(
    (p) =>
      p.slug.toLowerCase() === clean ||
      p.slug.toLowerCase() === singular ||
      p.slug.toLowerCase() === plural ||
      p.slug.replace(/-/g, '').toLowerCase() === clean.replace(/-/g, '') ||
      p.path.toLowerCase() === `/admin/${clean}` ||
      p.path.toLowerCase() === `/admin/${singular}` ||
      p.name.toLowerCase().includes(clean.replace(/-/g, ' '))
  );
}

/**
 * Lấy danh sách trang theo nhóm nghiệp vụ
 */
export function getPagesByCategory(categoryId: string): AdminPage[] {
  const cat = ADMIN_CATEGORIES.find((c) => c.id === categoryId);
  return cat ? cat.pages : [];
}
