'use client';

import { useState, useEffect } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import { format } from 'date-fns';
import { vi, enUS } from 'date-fns/locale';
import {
  Search,
  Filter,
  History,
  User,
  Activity,
  Globe,
  ArrowRight,
  RefreshCw,
} from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';

interface AuditLog {
  id: number;
  action: string;
  entityType: string;
  entityId: string;
  oldValues: any;
  newValues: any;
  ipAddress: string;
  userAgent: string;
  createdAt: string;
  adminName: string;
  adminUsername: string;
  isSignatureValid?: boolean;
  signatureHash?: string;
}

// ─────────────────────────────────────────────────────────────
// LABEL MAPS
// ─────────────────────────────────────────────────────────────
// LABEL MAPS & DICTIONARIES
// ─────────────────────────────────────────────────────────────

const MODULE_LABELS: Record<string, string> = {
  orders: 'Đơn hàng',
  order: 'Đơn hàng',
  products: 'Sản phẩm',
  product: 'Sản phẩm',
  categories: 'Danh mục',
  category: 'Danh mục',
  inventory: 'Tồn kho',
  purchase_orders: 'Đơn nhập hàng (PO)',
  purchase_order: 'Đơn nhập hàng (PO)',
  purchaseOrders: 'Đơn nhập hàng (PO)',
  size_charts: 'Bảng quy đổi Size',
  size_chart: 'Bảng quy đổi Size',
  sizeCharts: 'Bảng quy đổi Size',
  suppliers: 'Nhà cung cấp',
  supplier: 'Nhà cung cấp',
  point_transactions: 'Tích điểm & Hội viên',
  loyalty: 'Tích điểm & Hội viên',
  shipping_carriers: 'Nhà vận chuyển & Phí ship',
  shipping: 'Nhà vận chuyển & Phí ship',
  carriers: 'Nhà vận chuyển & Phí ship',
  job_positions: 'Tuyển dụng',
  careers: 'Tuyển dụng',
  bulk_discounts: 'Giảm giá chiến dịch',
  discounts: 'Giảm giá chiến dịch',
  vouchers: 'Voucher giảm giá',
  voucher: 'Voucher giảm giá',
  flash_sales: 'Flash Sale',
  flash_sale: 'Flash Sale',
  banners: 'Banner quảng cáo',
  banner: 'Banner quảng cáo',
  faqs: 'Câu hỏi thường gặp (FAQ)',
  faq: 'Câu hỏi thường gặp (FAQ)',
  news: 'Tin tức & Bài viết',
  gift_cards: 'Thẻ quà tặng',
  gift_card: 'Thẻ quà tặng',
  users: 'Khách hàng',
  user: 'Khách hàng',
  customers: 'Khách hàng',
  staff: 'Nhân viên & Quản trị',
  admin_users: 'Nhân viên & Quản trị',
  roles: 'Vai trò & Quyền hạn',
  role: 'Vai trò & Quyền hạn',
  site_settings: 'Cài đặt hệ thống',
  settings: 'Cài đặt hệ thống',
  automation: 'Tự động hóa',
  contacts: 'Liên hệ hỗ trợ',
  contact: 'Liên hệ hỗ trợ',
  data_requests: 'Yêu cầu dữ liệu',
};

const ACTION_LABELS: Record<string, string> = {
  // ─── Đơn hàng ────────────────────────────────────────────────
  UPDATE_ORDER_STATUS: 'Cập nhật trạng thái đơn hàng',
  BULK_UPDATE_ORDER_STATUS: 'Cập nhật hàng loạt trạng thái đơn hàng',
  CANCEL_ORDER: 'Hủy đơn hàng',
  UPDATE_ORDER_ADDRESS: 'Cập nhật địa chỉ đơn hàng',
  UPDATE_ORDER_TRACKING: 'Cập nhật mã vận đơn',

  // ─── Vận chuyển / Giao hàng ──────────────────────────────────
  CREATE_SHIPMENT: 'Tạo lô giao hàng mới',
  UPDATE_SHIPMENT: 'Cập nhật thông tin giao hàng',
  DELETE_SHIPMENT: 'Xóa lô giao hàng',
  CREATE_SHIPPING_CARRIER: 'Thêm nhà vận chuyển mới',
  UPDATE_SHIPPING_CARRIER: 'Cập nhật nhà vận chuyển',
  DELETE_SHIPPING_CARRIER: 'Xóa nhà vận chuyển',

  // ─── Đơn nhập hàng PO ────────────────────────────────────────
  CREATE_PURCHASE_ORDER: 'Tạo đơn nhập hàng (PO) mới',
  UPDATE_PURCHASE_ORDER: 'Cập nhật đơn nhập hàng (PO)',
  UPDATE_PURCHASE_ORDER_STATUS: 'Cập nhật trạng thái đơn nhập (PO)',
  RECEIVE_PURCHASE_ORDER: 'Xác nhận nhập kho thành công',
  DELETE_PURCHASE_ORDER: 'Xóa đơn nhập hàng (PO)',

  // ─── Bảng size & Nhà cung cấp ────────────────────────────────
  CREATE_SIZE_CHART: 'Tạo bảng quy đổi size mới',
  UPDATE_SIZE_CHART: 'Cập nhật bảng quy đổi size',
  DELETE_SIZE_CHART: 'Xóa bảng quy đổi size',
  CREATE_SUPPLIER: 'Tạo nhà cung cấp mới',
  UPDATE_SUPPLIER: 'Cập nhật nhà cung cấp',
  DELETE_SUPPLIER: 'Xóa nhà cung cấp',

  // ─── Điểm thưởng & Hội viên ──────────────────────────────────
  ADJUST_LOYALTY_POINTS: 'Điều chỉnh điểm thưởng khách hàng',
  ADD_LOYALTY_POINTS: 'Cộng điểm thưởng khách hàng',
  ADJUST_CUSTOMER_POINTS: 'Điều chỉnh điểm thưởng khách hàng',
  DELETE_POINT_TRANSACTION: 'Xóa giao dịch điểm thưởng',

  // ─── Chiến dịch giảm giá ─────────────────────────────────────
  CREATE_BULK_DISCOUNT: 'Tạo chiến dịch giảm giá hàng loạt',
  UPDATE_BULK_DISCOUNT: 'Cập nhật chiến dịch giảm giá',
  DELETE_BULK_DISCOUNT: 'Xóa chiến dịch giảm giá',
  TOGGLE_BULK_DISCOUNT: 'Thay đổi trạng thái chiến dịch giảm giá',

  // ─── Sản phẩm & Tồn kho ──────────────────────────────────────
  DELETE_PRODUCT: 'Xóa sản phẩm',
  CREATE_PRODUCT: 'Tạo sản phẩm mới',
  UPDATE_PRODUCT: 'Cập nhật thông tin sản phẩm',
  IMPORT_PRODUCTS: 'Nhập sản phẩm từ file',
  BULK_IMPORT_PRODUCTS: 'Nhập hàng loạt sản phẩm từ file',
  BULK_DELETE_PRODUCTS: 'Xóa hàng loạt sản phẩm',
  TOGGLE_PRODUCT_STATUS: 'Thay đổi trạng thái hiển thị sản phẩm',
  BULK_TOGGLE_PRODUCT_STATUS: 'Thay đổi hàng loạt trạng thái sản phẩm',
  ADJUST_INVENTORY: 'Điều chỉnh số lượng tồn kho',
  UPDATE_INVENTORY: 'Cập nhật tồn kho sản phẩm',
  IMPORT_INVENTORY: 'Nhập tồn kho hàng loạt',
  INVENTORY_BULK_DELETE: 'Xóa hàng loạt dữ liệu tồn kho',

  // ─── Danh mục ────────────────────────────────────────────────
  CREATE_CATEGORY: 'Tạo danh mục mới',
  UPDATE_CATEGORY: 'Cập nhật danh mục',
  DELETE_CATEGORY: 'Xóa danh mục',
  REORDER_CATEGORIES: 'Sắp xếp lại thứ tự danh mục',
  IMPORT_CATEGORIES: 'Nhập danh mục từ file',
  BULK_DELETE_CATEGORIES: 'Xóa hàng loạt danh mục',
  CATEGORIES_BULK_DELETE: 'Xóa hàng loạt danh mục',
  CATEGORIES_BULK_RESTORE: 'Khôi phục hàng loạt danh mục',

  // ─── Banner ──────────────────────────────────────────────────
  CREATE_BANNER: 'Tạo banner mới',
  UPDATE_BANNER: 'Cập nhật banner',
  DELETE_BANNER: 'Xóa banner',
  TOGGLE_BANNER: 'Thay đổi trạng thái banner',

  // ─── FAQ ─────────────────────────────────────────────────────
  CREATE_FAQ: 'Tạo câu hỏi thường gặp mới',
  UPDATE_FAQ: 'Cập nhật câu hỏi thường gặp',
  DELETE_FAQ: 'Xóa câu hỏi thường gặp',
  IMPORT_FAQS: 'Nhập câu hỏi từ file',
  CREATE_FAQ_CATEGORY: 'Tạo danh mục FAQ mới',
  UPDATE_FAQ_CATEGORY: 'Cập nhật danh mục FAQ',
  DELETE_FAQ_CATEGORY: 'Xóa danh mục FAQ',

  // ─── Flash Sale & Voucher ─────────────────────────────────────
  CREATE_FLASH_SALE: 'Tạo chiến dịch Flash Sale',
  UPDATE_FLASH_SALE: 'Cập nhật Flash Sale',
  DELETE_FLASH_SALE: 'Xóa Flash Sale',
  ADD_FLASH_SALE_ITEM: 'Thêm sản phẩm vào Flash Sale',
  REMOVE_FLASH_SALE_ITEM: 'Xóa sản phẩm khỏi Flash Sale',
  CREATE_VOUCHER: 'Tạo mã giảm giá (Voucher)',
  UPDATE_VOUCHER: 'Cập nhật Voucher',
  DELETE_VOUCHER: 'Xóa Voucher',

  // ─── Mã Coupon / Promo ───────────────────────────────────────
  CREATE_COUPON: 'Tạo mã khuyến mãi (Coupon) mới',
  UPDATE_COUPON: 'Cập nhật mã khuyến mãi',
  DELETE_COUPON: 'Xóa mã khuyến mãi',
  IMPORT_COUPONS: 'Nhập hàng loạt mã khuyến mãi từ file',

  // ─── Thẻ quà tặng ────────────────────────────────────────────
  CREATE_GIFT_CARD: 'Tạo thẻ quà tặng mới',
  UPDATE_GIFT_CARD: 'Cập nhật thẻ quà tặng',
  DELETE_GIFT_CARD: 'Xóa thẻ quà tặng',

  // ─── Tin tức ─────────────────────────────────────────────────
  CREATE_NEWS: 'Đăng bài tin tức mới',
  UPDATE_NEWS: 'Cập nhật bài tin tức',
  DELETE_NEWS: 'Xóa bài tin tức',

  // ─── Menu ────────────────────────────────────────────────────
  CREATE_MENU: 'Tạo menu điều hướng mới',
  UPDATE_MENU: 'Cập nhật menu điều hướng',
  DELETE_MENU: 'Xóa menu điều hướng',

  // ─── Trang CMS ───────────────────────────────────────────────
  CREATE_PAGE: 'Tạo trang nội dung mới',
  UPDATE_PAGE: 'Cập nhật trang nội dung',
  DELETE_PAGE: 'Xóa trang nội dung',
  CREATE_PAGE_SECTION: 'Tạo phần (section) nội dung trang mới',
  UPDATE_PAGE_SECTION: 'Cập nhật phần nội dung trang',
  DELETE_PAGE_SECTION: 'Xóa phần nội dung trang',

  // ─── SEO ─────────────────────────────────────────────────────
  UPDATE_SEO: 'Cập nhật thông tin SEO',
  DELETE_SEO: 'Xóa thông tin SEO',
  UPDATE_SEO_FILE: 'Cập nhật file SEO (sitemap / robots.txt)',

  // ─── Media ───────────────────────────────────────────────────
  UPLOAD_MEDIA: 'Tải lên tệp media',
  DELETE_MEDIA: 'Xóa tệp media',

  // ─── Tuyển dụng ──────────────────────────────────────────────
  CREATE_JOB_POSITION: 'Đăng vị trí tuyển dụng mới',
  UPDATE_JOB_POSITION: 'Cập nhật vị trí tuyển dụng',
  DELETE_JOB_POSITION: 'Xóa vị trí tuyển dụng',
  TOGGLE_JOB_STATUS: 'Thay đổi trạng thái tuyển dụng',
  UPDATE_JOB_APPLICATION_STATUS: 'Cập nhật trạng thái đơn ứng tuyển',

  // ─── Khách hàng ──────────────────────────────────────────────
  DELETE_USER: 'Xóa tài khoản khách hàng',
  SOFT_DELETE_USER: 'Ẩn tài khoản khách hàng (soft delete)',
  UPDATE_USER: 'Cập nhật thông tin khách hàng',
  PATCH_USER: 'Chỉnh sửa nhanh thông tin khách hàng',
  BAN_USER: 'Khóa tài khoản khách hàng',
  UNBAN_USER: 'Mở khóa tài khoản khách hàng',
  ADD_CUSTOMER_NOTE: 'Thêm ghi chú khách hàng',
  DELETE_CUSTOMER_NOTE: 'Xóa ghi chú khách hàng',
  VIEW_CUSTOMER_NOTES: 'Xem ghi chú khách hàng',

  // ─── Nhân viên ───────────────────────────────────────────────
  CREATE_STAFF: 'Tạo tài khoản nhân viên mới',
  UPDATE_STAFF: 'Cập nhật thông tin nhân viên',
  DELETE_STAFF: 'Xóa tài khoản nhân viên',
  CHANGE_ROLE: 'Phân quyền tài khoản',

  // ─── Vai trò & Quyền hạn ─────────────────────────────────────
  CREATE_ROLE: 'Tạo vai trò mới',
  UPDATE_ROLE: 'Cập nhật vai trò',
  DELETE_ROLE: 'Xóa vai trò',
  GRANT_PERMISSION: 'Cấp thêm quyền hạn',
  REVOKE_PERMISSION: 'Thu hồi quyền hạn',

  // ─── Kho hàng & Cửa hàng ─────────────────────────────────────
  CREATE_WAREHOUSE: 'Tạo kho hàng mới',
  UPDATE_WAREHOUSE: 'Cập nhật thông tin kho hàng',
  DELETE_WAREHOUSE: 'Xóa kho hàng',
  CREATE_STORE: 'Tạo cửa hàng / chi nhánh mới',
  UPDATE_STORE_STATUS: 'Cập nhật trạng thái cửa hàng',

  // ─── Cài đặt hệ thống ────────────────────────────────────────
  UPDATE_SETTINGS: 'Thay đổi cài đặt hệ thống',
  CREATE_SETTING: 'Tạo cài đặt hệ thống mới',
  UPDATE_SETTING: 'Cập nhật cài đặt hệ thống',
  DELETE_SETTING_OVERRIDE: 'Xóa ghi đè cài đặt',
  UPDATE_SETTING_OVERRIDE: 'Cập nhật ghi đè cài đặt',
  CREATE_SETTING_OVERRIDE: 'Tạo ghi đè cài đặt mới',
  CREATE_EXTERNAL_API_KEY: 'Tạo khóa API bên ngoài',
  REVOKE_EXTERNAL_API_KEY: 'Thu hồi khóa API bên ngoài',

  // ─── Bảo mật & Xác thực ──────────────────────────────────────
  ADMIN_LOGIN_SUCCESS: 'Đăng nhập Admin thành công',
  ADMIN_2FA_SETUP: 'Cài đặt xác thực 2 yếu tố (2FA)',
  ADMIN_2FA_DISABLE: 'Tắt xác thực 2 yếu tố (2FA)',
  ENABLE_2FA: 'Bật xác thực 2 yếu tố (2FA)',
  DISABLE_2FA: 'Tắt xác thực 2 yếu tố (2FA)',
  SECURITY_CHANGE: 'Thay đổi cấu hình bảo mật',
  CLEANUP_TOKENS: 'Dọn dẹp phiên đăng nhập hết hạn',

  // ─── Tự động hóa & Metrics ───────────────────────────────────
  RUN_AUTOMATION_TASKS: 'Chạy tác vụ tự động hóa',
  TRIGGER_METRICS_AGGREGATION: 'Kích hoạt tổng hợp chỉ số hệ thống',

  // ─── Liên hệ & GDPR ──────────────────────────────────────────
  REPLY_CONTACT: 'Phản hồi liên hệ khách hàng',
  APPROVE_DATA_REQUEST: 'Duyệt yêu cầu dữ liệu (GDPR)',
  REJECT_DATA_REQUEST: 'Từ chối yêu cầu dữ liệu (GDPR)',
};

const FIELD_LABELS: Record<string, string> = {
  status: 'Trạng thái mới',
  oldStatus: 'Trạng thái cũ',
  orderNumber: 'Mã đơn hàng',
  poNumber: 'Mã đơn nhập (PO)',
  supplierId: 'Nhà cung cấp',
  supplierName: 'Tên nhà cung cấp',
  totalAmount: 'Tổng tiền',
  expectedDeliveryDate: 'Ngày giao dự kiến',
  receivedAt: 'Thời điểm nhập kho',
  brand: 'Thương hiệu',
  gender: 'Giới tính',
  sizeEu: 'Size EU',
  sizeUs: 'Size US',
  sizeUk: 'Size UK',
  sizeCm: 'Chiều dài chân (CM)',
  contactName: 'Người liên hệ',
  carrierName: 'Nhà vận chuyển',
  baseFee: 'Phí giao hàng chuẩn',
  freeShippingThreshold: 'Ngưỡng miễn phí ship',
  discountPercentage: 'Phần trăm giảm (%)',
  points: 'Số điểm thưởng',
  price: 'Giá bán',
  msrpPrice: 'Giá gốc (MSRP)',
  stock: 'Tồn kho',
  quantity: 'Số lượng',
  adjustment: 'Biến động',
  reason: 'Lý do',
  fullName: 'Họ và tên',
  name: 'Tên / Tiêu đề',
  title: 'Tiêu đề',
  email: 'Email',
  phone: 'Số điện thoại',
  role: 'Vai trò / Phân quyền',
  isActive: 'Kích hoạt',
  isBanned: 'Khóa tài khoản',
  paymentStatus: 'Trạng thái thanh toán',
  trackingNumber: 'Mã vận đơn',
  carrier: 'Đơn vị vận chuyển',
  discount: 'Mức giảm giá',
  code: 'Mã ưu đãi',
  startDate: 'Ngày bắt đầu',
  endDate: 'Ngày kết thúc',
  description: 'Mô tả',
  category: 'Danh mục',
  address: 'Địa chỉ',
  deletedId: 'ID đã xóa',
  count: 'Số lượng',
  ids: 'Danh sách ID',
  taskName: 'Tên tác vụ',
  department: 'Phòng ban',
  location: 'Địa điểm',
  type: 'Hình thức / Phân loại',
  note: 'Ghi chú',
  totalOrders: 'Tổng đơn',
  userId: 'ID khách hàng',
  ip: 'Địa chỉ IP',
  key: 'Khóa cấu hình',
  value: 'Giá trị cài đặt',
};

// Dịch các giá trị status sang tiếng Việt dễ hiểu
const STATUS_VI: Record<string, string> = {
  // Đơn hàng
  pending: 'Chờ xử lý',
  pending_payment_confirmation: 'Chờ xác nhận thanh toán',
  payment_received: 'Đã nhận thanh toán',
  confirmed: 'Đã xác nhận',
  processing: 'Đang xử lý',
  shipping: 'Đang giao hàng',
  shipped: 'Đang giao hàng',
  delivered: 'Đã giao thành công',
  cancelled: 'Đã hủy',
  refunded: 'Đã hoàn tiền',
  returned: 'Đã trả hàng',

  // Đơn nhập kho PO & Vận chuyển
  draft: 'Đơn nháp',
  sent: 'Đã gửi cho nhà cung cấp',
  ordered: 'Đã đặt hàng',
  received: 'Đã nhập kho thành công',
  order_fulfilled: 'Hoàn tất xuất kho giao hàng',
  restock: 'Nhập hàng thêm vào kho',
  damage: 'Hàng hỏng / Lỗi kỹ thuật',
  inventory_audit: 'Kiểm kê tồn kho',
  audit: 'Kiểm kê kho',

  // Điểm thưởng & Thẻ quà tặng
  earn: 'Tích điểm thưởng',
  redeem: 'Đổi điểm thưởng',
  expire: 'Hết hạn điểm',
  refund: 'Hoàn tiền / Hoàn điểm',
  adjust: 'Điều chỉnh số dư',
  adjustment: 'Điều chỉnh số dư',
  purchase: 'Mua thẻ quà tặng',

  // Thanh toán
  paid: 'Đã thanh toán',
  unpaid: 'Chưa thanh toán',
  failed: 'Thanh toán thất bại',
  pending_payment: 'Chờ thanh toán',
  cod: 'Thanh toán khi nhận hàng (COD)',

  // Trạng thái chung
  active: 'Đang hoạt động',
  inactive: 'Không hoạt động',
  closed: 'Đã đóng',
  published: 'Đã đăng',
  hidden: 'Đã ẩn',

  // Ứng viên
  pending_application: 'Chờ duyệt',
  reviewed: 'Đã xem',
  interviewed: 'Đã phỏng vấn',
  accepted: 'Nhận việc',
  rejected: 'Từ chối',

  // Boolean
  true: 'Bật (Hoạt động)',
  false: 'Tắt (Tạm ngưng)',
  '1': 'Bật (Hoạt động)',
  '0': 'Tắt (Tạm ngưng)',

  // Flash sale
  upcoming: 'Sắp diễn ra',
  ongoing: 'Đang diễn ra',
  ended: 'Đã kết thúc',
};

const STATUS_EN: Record<string, string> = {
  pending: 'Pending',
  pending_payment_confirmation: 'Pending Payment Confirmation',
  payment_received: 'Payment Received',
  confirmed: 'Confirmed',
  processing: 'Processing',
  shipping: 'Shipping',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
  refunded: 'Refunded',
  returned: 'Returned',
  draft: 'Draft',
  sent: 'Sent to Supplier',
  ordered: 'Ordered',
  received: 'Received into Warehouse',
  order_fulfilled: 'Order Fulfilled',
  restock: 'Restock Inventory',
  damage: 'Damaged Goods',
  inventory_audit: 'Inventory Audit',
  audit: 'Audit',
  earn: 'Earn Points',
  redeem: 'Redeem Points',
  expire: 'Points Expired',
  refund: 'Refund',
  adjust: 'Adjustment',
  adjustment: 'Balance Adjustment',
  purchase: 'Purchase Gift Card',
  paid: 'Paid',
  unpaid: 'Unpaid',
  failed: 'Failed',
  pending_payment: 'Pending Payment',
  cod: 'Cash on Delivery (COD)',
  active: 'Active',
  inactive: 'Inactive',
  closed: 'Closed',
  published: 'Published',
  hidden: 'Hidden',
  pending_application: 'Pending Application',
  reviewed: 'Reviewed',
  interviewed: 'Interviewed',
  accepted: 'Accepted',
  rejected: 'Rejected',
  true: 'Enabled (On)',
  false: 'Disabled (Off)',
  '1': 'Enabled (On)',
  '0': 'Disabled (Off)',
  upcoming: 'Upcoming',
  ongoing: 'Ongoing',
  ended: 'Ended',
};

function getFieldLabel(key: string, isEn: boolean): string {
  if (isEn) {
    const FIELD_LABELS_EN: Record<string, string> = {
      status: 'New Status',
      oldStatus: 'Old Status',
      orderNumber: 'Order Number',
      poNumber: 'PO Number',
      supplierId: 'Supplier ID',
      supplierName: 'Supplier Name',
      totalAmount: 'Total Amount',
      expectedDeliveryDate: 'Expected Delivery Date',
      receivedAt: 'Received Time',
      brand: 'Brand',
      gender: 'Gender',
      sizeEu: 'Size EU',
      sizeUs: 'Size US',
      sizeUk: 'Size UK',
      sizeCm: 'Foot Length (CM)',
      contactName: 'Contact Name',
      carrierName: 'Carrier Name',
      baseFee: 'Standard Shipping Fee',
      freeShippingThreshold: 'Free Ship Threshold',
      discountPercentage: 'Discount (%)',
      points: 'Reward Points',
      price: 'Price',
      msrpPrice: 'MSRP Price',
      stock: 'Stock',
      quantity: 'Quantity',
      adjustment: 'Adjustment',
      reason: 'Reason',
      fullName: 'Full Name',
      name: 'Name / Title',
      title: 'Title',
      email: 'Email',
      phone: 'Phone',
      role: 'Role / Permissions',
      isActive: 'Active',
      isBanned: 'Banned',
      paymentStatus: 'Payment Status',
      trackingNumber: 'Tracking Number',
      carrier: 'Shipping Carrier',
      discount: 'Discount Value',
      code: 'Promo Code',
      startDate: 'Start Date',
      endDate: 'End Date',
      description: 'Description',
      category: 'Category',
      address: 'Address',
      deletedId: 'Deleted ID',
      count: 'Count',
      ids: 'IDs list',
      taskName: 'Task Name',
      department: 'Department',
      location: 'Location',
      type: 'Type',
      note: 'Note',
      totalOrders: 'Total Orders',
      userId: 'Customer ID',
      ip: 'IP Address',
      key: 'Setting Key',
      value: 'Setting Value',
    };
    return (
      FIELD_LABELS_EN[key] ||
      key.replace(/([A-Z])/g, ' $1').replace(/^./, (str) => str.toUpperCase())
    );
  }
  return FIELD_LABELS[key] || key;
}

function getModuleLabel(moduleName: string, isEn: boolean): string {
  const m = moduleName.toLowerCase();
  if (isEn) {
    if (m === 'orders' || m === 'order') return 'Orders';
    if (m === 'products' || m === 'product') return 'Products';
    if (m === 'categories' || m === 'category') return 'Categories';
    if (m === 'inventory') return 'Inventory';
    if (m === 'purchase_orders' || m === 'purchase_order' || m === 'purchaseorders')
      return 'Purchase Orders (PO)';
    if (m === 'size_charts' || m === 'size_chart' || m === 'sizecharts') return 'Size Charts';
    if (m === 'suppliers' || m === 'supplier') return 'Suppliers';
    if (m === 'point_transactions' || m === 'loyalty') return 'Loyalty Points';
    if (m === 'shipping_carriers' || m === 'shipping' || m === 'carriers')
      return 'Shipping Carriers';
    if (m === 'job_positions' || m === 'careers') return 'Careers';
    if (m === 'bulk_discounts' || m === 'discounts') return 'Campaign Discounts';
    if (m === 'vouchers' || m === 'voucher') return 'Vouchers';
    if (m === 'flash_sales' || m === 'flash_sale') return 'Flash Sales';
    if (m === 'banners' || m === 'banner') return 'Banners';
    if (m === 'faqs' || m === 'faq') return 'FAQs';
    if (m === 'news') return 'News & Articles';
    if (m === 'gift_cards' || m === 'gift_card') return 'Gift Cards';
    if (m === 'users' || m === 'user' || m === 'customers') return 'Customers';
    if (m === 'staff' || m === 'admin_users') return 'Staff & Admins';
    if (m === 'roles' || m === 'role') return 'Roles & Permissions';
    if (m === 'site_settings' || m === 'settings') return 'System Settings';
    if (m === 'automation') return 'Automation';
    if (m === 'contacts' || m === 'contact') return 'Contact Messages';
    if (m === 'data_requests') return 'Data Requests';
    return moduleName;
  }
  return MODULE_LABELS[moduleName] || moduleName;
}

function translateValue(key: string, val: any, isEn: boolean = false): string {
  if (val === null || val === undefined) return isEn ? '—' : '—';
  if (typeof val === 'boolean' || val === 0 || val === 1 || val === '0' || val === '1') {
    const isTrue = val === true || val === 1 || val === '1';
    if (['isBanned', 'is_banned', 'banned'].includes(key)) {
      if (isEn) return isTrue ? 'Banned' : 'Active';
      return isTrue ? 'Đã khóa' : 'Bình thường';
    }
    if (isEn) return isTrue ? 'Enabled (On)' : 'Disabled (Off)';
    return isTrue ? 'Bật (Hoạt động)' : 'Tắt (Tạm ngưng)';
  }
  if (Array.isArray(val)) {
    if (isEn)
      return `${val.length} items (${val.slice(0, 3).join(', ')}${val.length > 3 ? '...' : ''})`;
    return `${val.length} mục (${val.slice(0, 3).join(', ')}${val.length > 3 ? '...' : ''})`;
  }

  const strVal = String(val).toLowerCase();

  if (isEn) {
    if (strVal in STATUS_EN) return STATUS_EN[strVal];
  } else {
    if (strVal in STATUS_VI) return STATUS_VI[strVal];
  }

  // Nếu là object lồng → flatten ra từng cặp key-value
  if (typeof val === 'object') {
    return Object.entries(val)
      .map(([k, v]) => `${getFieldLabel(k, isEn)}: ${translateValue(k, v, isEn)}`)
      .join(' | ');
  }

  return String(val);
}

function buildDiffRows(
  oldValues: any,
  newValues: any,
  isEn: boolean = false
): Array<{
  key: string;
  label: string;
  oldVal: any;
  newVal: any;
  type: 'changed' | 'added' | 'removed' | 'info';
}> {
  const rows: ReturnType<typeof buildDiffRows> = [];

  const hasOldStatus = oldValues && 'oldStatus' in oldValues;
  const hasNewStatus = newValues && 'status' in newValues;

  if (hasOldStatus && hasNewStatus) {
    rows.push({
      key: 'status',
      label: isEn ? 'Order Status' : 'Trạng thái đơn hàng',
      oldVal: oldValues.oldStatus,
      newVal: newValues.status,
      type: 'changed',
    });
    const extraKeys = Object.keys(newValues).filter((k) => k !== 'status');
    for (const k of extraKeys) {
      rows.push({
        key: k,
        label: getFieldLabel(k, isEn),
        oldVal: undefined,
        newVal: newValues[k],
        type: 'info',
      });
    }
    return rows;
  }

  const allKeys = Array.from(
    new Set([...Object.keys(oldValues || {}), ...Object.keys(newValues || {})])
  );
  for (const key of allKeys) {
    const oldVal = oldValues ? oldValues[key] : undefined;
    const newVal = newValues ? newValues[key] : undefined;
    const hasOld = oldValues && key in oldValues;
    const hasNew = newValues && key in newValues;

    let type: 'changed' | 'added' | 'removed' | 'info' = 'changed';
    if (!hasOld) type = 'added';
    else if (!hasNew) type = 'removed';
    else if (JSON.stringify(oldVal) === JSON.stringify(newVal)) type = 'info';

    rows.push({ key, label: getFieldLabel(key, isEn), oldVal, newVal, type });
  }
  return rows;
}

function buildLogSummary(log: AuditLog, isEn: boolean = false): string {
  const { action, oldValues, newValues } = log;

  if (action === 'UPDATE_ORDER_STATUS') {
    const oldS = oldValues?.oldStatus;
    const newS = newValues?.status;
    const num = newValues?.orderNumber;
    const parts: string[] = [];
    if (num) parts.push(`#${num}`);
    if (oldS || newS)
      parts.push(
        `${translateValue('status', oldS, isEn) ?? '—'} → ${translateValue('status', newS, isEn)}`
      );
    return parts.join(' · ');
  }

  if (action === 'TOGGLE_JOB_STATUS' || action === 'UPDATE_JOB_POSITION') {
    const s = newValues?.status;
    const title = newValues?.title;
    const parts: string[] = [];
    if (title) parts.push(title);
    if (s) parts.push(`${isEn ? 'Status' : 'Trạng thái'}: ${translateValue('status', s, isEn)}`);
    return parts.join(' · ');
  }

  if (action.includes('PURCHASE_ORDER')) {
    const po = newValues?.poNumber || newValues?.id || log.entityId;
    const status = newValues?.status;
    const parts: string[] = [];
    if (po) parts.push(isEn ? `PO Number: #${po}` : `Mã PO: #${po}`);
    if (status)
      parts.push(`${isEn ? 'Status' : 'Trạng thái'}: ${translateValue('status', status, isEn)}`);
    return parts.join(' · ');
  }

  if (action.includes('LOYALTY') || action.includes('POINTS')) {
    const pts = newValues?.points || newValues?.amount;
    const type = newValues?.type || newValues?.reason;
    const parts: string[] = [];
    if (pts)
      parts.push(
        `${isEn ? 'Change' : 'Biến động'}: ${Number(pts) > 0 ? '+' : ''}${pts} ${isEn ? 'pts' : 'điểm'}`
      );
    if (type) parts.push(`${isEn ? 'Type' : 'Loại'}: ${type}`);
    return parts.join(' · ');
  }

  if (action.includes('BULK_DISCOUNT')) {
    const name = newValues?.name;
    const pct = newValues?.discountPercentage;
    const parts: string[] = [];
    if (name) parts.push(`${isEn ? 'Campaign' : 'Chiến dịch'}: ${name}`);
    if (pct) parts.push(`${isEn ? 'Off' : 'Giảm'}: -${pct}%`);
    return parts.join(' · ');
  }

  if (action.includes('SETTING')) {
    const key = newValues?.key || log.entityId;
    const val = newValues?.value;
    if (key)
      return `${isEn ? 'Config' : 'Cấu hình'}: ${key}${val !== undefined ? ` = ${String(val).slice(0, 25)}` : ''}`;
  }

  if (action.includes('INVENTORY')) {
    const stock = newValues?.stock ?? newValues?.newStock;
    const adj = newValues?.adjustment;
    if (stock !== undefined) return `${isEn ? 'New Stock' : 'Tồn kho mới'}: ${stock}`;
    if (adj !== undefined)
      return `${isEn ? 'Change' : 'Thay đổi'}: ${Number(adj) > 0 ? '+' : ''}${adj}`;
  }

  // Fallback linh hoạt: lấy trường đại diện từ newValues hoặc oldValues
  const targetObj = newValues || oldValues;
  if (targetObj && typeof targetObj === 'object') {
    const entries = Object.entries(targetObj)
      .filter(([k]) => !['id', 'createdAt', 'updatedAt'].includes(k))
      .slice(0, 2);
    return entries
      .map(([k, v]) => {
        const label = getFieldLabel(k, isEn);
        const formattedVal =
          typeof v === 'object' ? JSON.stringify(v).slice(0, 20) : translateValue(k, v, isEn);
        return `${label}: ${formattedVal}`;
      })
      .filter(Boolean)
      .join(' · ');
  }
  return '';
}

// ─────────────────────────────────────────────────────────────
// MAIN PAGE
// ─────────────────────────────────────────────────────────────
export default function AuditLogsPage() {
  const { language } = useLanguage();
  const isEn = language === 'en';

  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [module, setModule] = useState('all');
  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);

  useEffect(() => {
    fetchLogs();
  }, [page, module]);

  const fetchLogs = async () => {
    setLoading(true);
    setRefreshing(true);
    try {
      const params = new URLSearchParams({ page: page.toString(), limit: '50', module });
      if (search) params.append('search', search);
      const res = await fetch(`/api/admin/audit-logs?${params}`, { cache: 'no-store' });
      const data = await res.json();
      if (data.success) {
        setLogs(data.data);
        setTotalPages(data.pagination?.totalPages ?? 1);
      }
    } catch (error) {
      console.error('Failed to fetch audit logs:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchLogs();
  };

  return (
    <AdminLayout>
      <div className="space-y-6 pb-20">
        <div>
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-extrabold text-zinc-900 tracking-tight">
                {isEn ? 'Audit Logs' : 'Nhật Ký Hoạt Động'}
              </h1>
              <p className="text-zinc-500 mt-1">
                {isEn
                  ? 'Detailed timeline of actions performed by administrative staff.'
                  : 'Lịch sử chi tiết mọi thao tác của nhân viên — hiển thị bằng tiếng Việt dễ hiểu.'}
              </p>
            </div>
            <button
              onClick={() => fetchLogs()}
              disabled={refreshing}
              className="flex items-center gap-2 px-4 py-2 bg-zinc-900 hover:bg-zinc-700 text-white rounded-xl transition-all font-semibold text-sm disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
              {isEn ? 'Refresh' : 'Làm mới'}
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <form onSubmit={handleSearch} className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                placeholder={
                  isEn
                    ? 'Search staff name, order number, action...'
                    : 'Tìm kiếm nhân viên, mã đơn hàng, hành động...'
                }
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-11 pr-4 py-3 bg-gray-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-black outline-none transition-all"
              />
            </div>
            <div className="w-full md:w-64 relative">
              <Filter className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
              <select
                value={module}
                onChange={(e) => setModule(e.target.value)}
                className="w-full pl-11 pr-4 py-3 bg-gray-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-black outline-none appearance-none cursor-pointer"
              >
                <option value="all">{isEn ? 'All Modules' : 'Tất cả module'}</option>
                <option value="orders">{isEn ? 'Orders' : 'Đơn hàng'}</option>
                <option value="products">{isEn ? 'Products' : 'Sản phẩm'}</option>
                <option value="categories">{isEn ? 'Categories' : 'Danh mục'}</option>
                <option value="banners">{isEn ? 'Banners' : 'Banners'}</option>
                <option value="flash_sales">{isEn ? 'Flash Sales' : 'Flash Sales'}</option>
                <option value="vouchers">{isEn ? 'Vouchers' : 'Vouchers'}</option>
                <option value="job_positions">{isEn ? 'Careers' : 'Tuyển dụng'}</option>
                <option value="faqs">{isEn ? 'FAQs' : 'FAQs'}</option>
                <option value="users">{isEn ? 'Customers' : 'Khách hàng'}</option>
                <option value="staff">{isEn ? 'Staff & Admins' : 'Nhân viên'}</option>
                <option value="settings">{isEn ? 'Settings' : 'Cài đặt'}</option>
                <option value="auth">{isEn ? 'Authentication' : 'Xác thực'}</option>
              </select>
            </div>
            <button
              type="submit"
              className="px-6 py-3 bg-black text-white rounded-xl hover:bg-zinc-800 transition-colors font-bold whitespace-nowrap"
            >
              {isEn ? 'Filter Results' : 'Lọc kết quả'}
            </button>
          </form>
        </div>

        {/* Logs Table */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          {loading ? (
            <div className="p-20 text-center">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-zinc-900" />
              <p className="mt-4 text-zinc-500">
                {isEn ? 'Loading logs...' : 'Đang tải nhật ký...'}
              </p>
            </div>
          ) : logs.length === 0 ? (
            <div className="p-20 text-center">
              <History className="w-12 h-12 text-gray-300 mx-auto mb-4" />
              <p className="text-zinc-500">
                {isEn
                  ? 'No logs matching current filters found.'
                  : 'Không tìm thấy nhật ký nào khớp với bộ lọc.'}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-100">
                    <th className="px-6 py-4 text-left text-xs font-bold text-gray-400 uppercase tracking-widest">
                      {isEn ? 'Timestamp' : 'Thời gian'}
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-bold text-gray-400 uppercase tracking-widest">
                      {isEn ? 'Staff / User' : 'Nhân viên'}
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-bold text-gray-400 uppercase tracking-widest">
                      {isEn ? 'Action performed' : 'Hành động'}
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-bold text-gray-400 uppercase tracking-widest">
                      {isEn ? 'Changes Summary' : 'Tóm tắt thay đổi'}
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-bold text-gray-400 uppercase tracking-widest">
                      {isEn ? 'IP Address' : 'IP'}
                    </th>
                    <th className="px-6 py-4 text-right text-xs font-bold text-gray-400 uppercase tracking-widest">
                      {isEn ? 'Details' : 'Chi tiết'}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {logs.map((log) => {
                    const summary = buildLogSummary(log, isEn);
                    return (
                      <tr key={log.id} className="hover:bg-zinc-50 transition-colors">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm font-medium text-zinc-900">
                            {format(new Date(log.createdAt), 'HH:mm:ss', {
                              locale: isEn ? enUS : vi,
                            })}
                          </div>
                          <div className="text-xs text-gray-400">
                            {format(new Date(log.createdAt), 'dd/MM/yyyy', {
                              locale: isEn ? enUS : vi,
                            })}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-zinc-100 flex items-center justify-center">
                              <User className="w-4 h-4 text-zinc-500" />
                            </div>
                            <div>
                              <div className="text-sm font-bold text-zinc-900">
                                {log.adminName || (isEn ? 'System' : 'Hệ thống')}
                              </div>
                              <div className="text-xs text-gray-400">
                                @{log.adminUsername || 'system'}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <span
                              className={`w-2 h-2 rounded-full flex-shrink-0 ${getActionColor(log.action)}`}
                            />
                            <span className="text-sm font-semibold text-zinc-900">
                              {getActionLabel(log.action, isEn)}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5 mt-1">
                            <span className="font-bold uppercase text-[9px] bg-zinc-100 px-1.5 py-0.5 rounded text-zinc-600 border border-zinc-200">
                              {getModuleLabel(log.entityType, isEn)}
                            </span>
                            {log.entityId && (
                              <span className="text-xs text-zinc-400 font-mono">
                                #{log.entityId}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4 max-w-xs">
                          {summary ? (
                            <span className="text-sm text-zinc-700 leading-snug">{summary}</span>
                          ) : (
                            <span className="text-xs text-zinc-400 italic">—</span>
                          )}
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-1.5 text-xs text-zinc-500">
                            <Globe className="w-3.5 h-3.5 opacity-40" />
                            <span>{log.ipAddress}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <button
                            className="p-2 bg-blue-50 text-blue-600 border border-blue-100 rounded-lg hover:bg-blue-100 hover:text-blue-700 transition-colors"
                            title={isEn ? 'View detailed activity log' : 'Xem chi tiết đầy đủ'}
                            onClick={() => setSelectedLog(log)}
                          >
                            <Activity className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="px-6 py-4 bg-zinc-50 border-t border-gray-100 flex items-center justify-between">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="px-4 py-2 bg-zinc-50 text-zinc-700 border border-zinc-200 rounded-xl hover:bg-zinc-100 transition-all font-bold disabled:opacity-50 text-sm"
              >
                {isEn ? 'Previous' : 'Trang trước'}
              </button>
              <span className="text-sm font-bold text-zinc-600">
                {isEn ? 'Page' : 'Trang'} {page} / {totalPages}
              </span>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="px-4 py-2 bg-zinc-50 text-zinc-700 border border-zinc-200 rounded-xl hover:bg-zinc-100 transition-all font-bold disabled:opacity-50 text-sm"
              >
                {isEn ? 'Next' : 'Tiếp theo'}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Modal Chi Tiết */}
      {selectedLog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl max-w-3xl w-full border border-zinc-200 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col animate-in fade-in zoom-in-95 duration-150">
            <div className="p-6 border-b border-zinc-200 bg-zinc-50 flex justify-between items-start">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span
                    className={`w-2.5 h-2.5 rounded-full ${getActionColor(selectedLog.action)}`}
                  />
                  <h3 className="text-lg font-bold text-zinc-950">
                    {getActionLabel(selectedLog.action, isEn)}
                  </h3>
                </div>
                <p className="text-xs text-zinc-500">
                  {isEn ? 'Performed by:' : 'Thực hiện bởi:'}{' '}
                  <span className="font-semibold text-zinc-800">
                    {selectedLog.adminName || (isEn ? 'System' : 'Hệ thống')}
                  </span>
                  {' · '}
                  {format(
                    new Date(selectedLog.createdAt),
                    isEn ? "dd/MM/yyyy 'at' HH:mm:ss" : "dd/MM/yyyy 'lúc' HH:mm:ss",
                    {
                      locale: isEn ? enUS : vi,
                    }
                  )}
                </p>
                {selectedLog.entityType && (
                  <p className="text-xs text-zinc-400 mt-0.5">
                    Module:{' '}
                    <span className="font-bold uppercase text-zinc-600 bg-zinc-200/60 px-1.5 py-0.5 rounded text-[10px]">
                      {getModuleLabel(selectedLog.entityType, isEn)}
                    </span>
                    {selectedLog.entityId && ` · ID: #${selectedLog.entityId}`}
                  </p>
                )}
              </div>
              <button
                onClick={() => setSelectedLog(null)}
                className="text-zinc-400 hover:text-black text-2xl leading-none ml-4 mt-0.5"
              >
                &times;
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5 flex-1 text-sm">
              {/* Meta info */}
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="bg-zinc-50 p-3 rounded-xl border border-zinc-200">
                  <span className="text-zinc-400 block mb-1 uppercase font-bold text-[9px] tracking-wider">
                    {isEn ? 'Authorized Staff' : 'Nhân viên thực hiện'}
                  </span>
                  <span className="font-bold text-zinc-900 text-sm">
                    {selectedLog.adminName || (isEn ? 'System' : 'Hệ thống')}
                  </span>
                  <span className="text-zinc-500 block text-xs">
                    @{selectedLog.adminUsername || 'system'}
                  </span>
                </div>
                <div className="bg-zinc-50 p-3 rounded-xl border border-zinc-200">
                  <span className="text-zinc-400 block mb-1 uppercase font-bold text-[9px] tracking-wider">
                    {isEn ? 'Connection Info' : 'Thông tin kết nối'}
                  </span>
                  <span className="font-semibold text-zinc-900 text-sm">
                    IP: {selectedLog.ipAddress}
                  </span>
                  <span
                    className="text-zinc-400 block text-[10px] truncate mt-0.5"
                    title={selectedLog.userAgent}
                  >
                    {selectedLog.userAgent?.split(' ').slice(0, 4).join(' ') || 'N/A'}
                  </span>
                </div>
              </div>

              {/* Diff Table */}
              <div>
                <span className="font-bold text-zinc-800 block text-xs uppercase tracking-wider mb-2">
                  {isEn ? 'Change Details' : 'Chi tiết thay đổi'}
                </span>
                <ReadableDiffTable
                  oldValues={selectedLog.oldValues}
                  newValues={selectedLog.newValues}
                  isEn={isEn}
                />
              </div>
            </div>

            <div className="p-4 border-t border-zinc-100 bg-zinc-50 flex justify-end">
              <button
                onClick={() => setSelectedLog(null)}
                className="px-5 py-2 text-sm font-bold bg-black text-white rounded-xl hover:bg-zinc-800 transition-colors"
              >
                {isEn ? 'Close' : 'Đóng'}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}

// ─────────────────────────────────────────────────────────────
// READABLE DIFF TABLE
// ─────────────────────────────────────────────────────────────
function ReadableDiffTable({
  oldValues,
  newValues,
  isEn,
}: {
  oldValues: any;
  newValues: any;
  isEn: boolean;
}) {
  if (!oldValues && !newValues) {
    return (
      <p className="text-zinc-400 italic text-xs">
        {isEn ? 'No additional change details.' : 'Không có chi tiết thay đổi thêm.'}
      </p>
    );
  }

  const rows = buildDiffRows(oldValues, newValues, isEn);
  if (rows.length === 0) {
    return (
      <p className="text-zinc-400 italic text-xs">
        {isEn ? 'No change details.' : 'Không có chi tiết thay đổi.'}
      </p>
    );
  }

  return (
    <div className="border border-zinc-200 rounded-xl overflow-hidden bg-white shadow-xs">
      <table className="w-full text-xs">
        <thead className="bg-zinc-100 text-zinc-600 font-bold border-b border-zinc-200">
          <tr>
            <th className="p-3 text-left">{isEn ? 'Field' : 'Thông tin'}</th>
            <th className="p-3 text-left bg-rose-50/60 text-rose-700">
              {isEn ? 'Old Value' : 'Giá trị cũ'}
            </th>
            <th className="p-3 text-left bg-emerald-50/60 text-emerald-700">
              {isEn ? 'New Value' : 'Giá trị mới'}
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-100">
          {rows.map(({ key, label, oldVal, newVal, type }) => (
            <tr key={key} className={type === 'info' ? 'bg-blue-50/20' : 'hover:bg-zinc-50/80'}>
              <td className="p-3 font-semibold text-zinc-700 bg-zinc-50/30 capitalize">{label}</td>
              <td className="p-3 bg-rose-50/20">
                {type === 'added' || type === 'info' ? (
                  <span className="text-zinc-300 italic">—</span>
                ) : (
                  <span className="text-rose-700 font-medium">
                    {translateValue(key, oldVal, isEn)}
                  </span>
                )}
              </td>
              <td className="p-3 bg-emerald-50/20">
                {type === 'removed' ? (
                  <span className="text-zinc-300 italic">{isEn ? 'Deleted' : 'Đã xóa'}</span>
                ) : (
                  <span
                    className={`font-bold ${type === 'info' ? 'text-blue-700' : 'text-emerald-700'}`}
                  >
                    {translateValue(key, newVal, isEn)}
                  </span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────────
function getActionLabel(action: string, isEn: boolean = false) {
  if (isEn) {
    return action
      .toLowerCase()
      .split('_')
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  }
  return ACTION_LABELS[action] || action.replace(/_/g, ' ');
}

function getActionColor(action: string) {
  const act = action.toLowerCase();
  if (
    act.includes('delete') ||
    act.includes('remove') ||
    act.includes('cancel') ||
    act.includes('ban')
  )
    return 'bg-rose-500';
  if (act.includes('create') || act.includes('add') || act.includes('insert'))
    return 'bg-emerald-500';
  if (
    act.includes('update') ||
    act.includes('edit') ||
    act.includes('patch') ||
    act.includes('toggle')
  )
    return 'bg-blue-500';
  if (act.includes('login') || act.includes('signin') || act.includes('2fa'))
    return 'bg-indigo-500';
  if (act.includes('import') || act.includes('bulk')) return 'bg-amber-500';
  return 'bg-zinc-400';
}
