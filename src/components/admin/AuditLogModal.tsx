'use client';

import { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { vi } from 'date-fns/locale';
import { ArrowRight } from 'lucide-react';

interface AuditLog {
  id: number;
  action: string;
  adminName: string;
  adminUsername: string;
  createdAt: string;
  ipAddress: string;
  oldValues: any;
  newValues: any;
}

interface AuditLogModalProps {
  isOpen: boolean;
  onClose: () => void;
  entityType: string;
  entityId?: string | number;
  title: string;
}

// ─── Vietnamese translations ──────────────────────────────────
const ACTION_LABELS: Record<string, string> = {
  UPDATE_ORDER_STATUS: 'Cập nhật trạng thái đơn hàng',
  BULK_UPDATE_ORDER_STATUS: 'Cập nhật hàng loạt trạng thái đơn',
  CANCEL_ORDER: 'Hủy đơn hàng',
  UPDATE_ORDER_ADDRESS: 'Cập nhật địa chỉ đơn hàng',
  UPDATE_ORDER_TRACKING: 'Cập nhật mã vận đơn',
  DELETE_PRODUCT: 'Xóa sản phẩm',
  CREATE_PRODUCT: 'Tạo sản phẩm mới',
  UPDATE_PRODUCT: 'Cập nhật sản phẩm',
  IMPORT_PRODUCTS: 'Nhập sản phẩm từ file',
  BULK_DELETE_PRODUCTS: 'Xóa hàng loạt sản phẩm',
  TOGGLE_PRODUCT_STATUS: 'Thay đổi trạng thái sản phẩm',
  ADJUST_INVENTORY: 'Điều chỉnh tồn kho',
  UPDATE_INVENTORY: 'Cập nhật tồn kho',
  IMPORT_INVENTORY: 'Nhập tồn kho hàng loạt',
  CREATE_CATEGORY: 'Tạo danh mục mới',
  UPDATE_CATEGORY: 'Cập nhật danh mục',
  DELETE_CATEGORY: 'Xóa danh mục',
  CREATE_BANNER: 'Tạo banner mới',
  UPDATE_BANNER: 'Cập nhật banner',
  DELETE_BANNER: 'Xóa banner',
  CREATE_FAQ: 'Tạo câu hỏi FAQ mới',
  UPDATE_FAQ: 'Cập nhật FAQ',
  DELETE_FAQ: 'Xóa FAQ',
  CREATE_FLASH_SALE: 'Tạo Flash Sale',
  UPDATE_FLASH_SALE: 'Cập nhật Flash Sale',
  DELETE_FLASH_SALE: 'Xóa Flash Sale',
  ADD_FLASH_SALE_ITEM: 'Thêm sản phẩm vào Flash Sale',
  REMOVE_FLASH_SALE_ITEM: 'Xóa sản phẩm khỏi Flash Sale',
  CREATE_VOUCHER: 'Tạo mã giảm giá',
  UPDATE_VOUCHER: 'Cập nhật Voucher',
  DELETE_VOUCHER: 'Xóa Voucher',
  CREATE_JOB_POSITION: 'Đăng vị trí tuyển dụng',
  UPDATE_JOB_POSITION: 'Cập nhật vị trí tuyển dụng',
  DELETE_JOB_POSITION: 'Xóa vị trí tuyển dụng',
  TOGGLE_JOB_STATUS: 'Thay đổi trạng thái tuyển dụng',
  DELETE_USER: 'Xóa tài khoản khách hàng',
  UPDATE_USER: 'Cập nhật thông tin khách hàng',
  BAN_USER: 'Khóa tài khoản',
  UNBAN_USER: 'Mở khóa tài khoản',
  ADD_CUSTOMER_NOTE: 'Thêm ghi chú khách hàng',
  DELETE_CUSTOMER_NOTE: 'Xóa ghi chú khách hàng',
  CREATE_STAFF: 'Tạo tài khoản nhân viên',
  UPDATE_STAFF: 'Cập nhật nhân viên',
  DELETE_STAFF: 'Xóa tài khoản nhân viên',
  CHANGE_ROLE: 'Phân quyền tài khoản',
  UPDATE_SETTINGS: 'Thay đổi cài đặt hệ thống',
  ADMIN_LOGIN_SUCCESS: 'Đăng nhập Admin thành công',
  ADMIN_2FA_SETUP: 'Cài đặt xác thực 2 yếu tố',
  SECURITY_CHANGE: 'Thay đổi cấu hình bảo mật',
  CLEANUP_TOKENS: 'Dọn dẹp phiên đăng nhập hết hạn',
  RUN_AUTOMATION_TASK: 'Chạy tác vụ tự động',
  REPLY_CONTACT: 'Phản hồi liên hệ khách hàng',
  CONFIRM_ORDER_TELEGRAM: 'Duyệt đơn hàng (Telegram Bot)',
  CONFIRM_PAYMENT_TELEGRAM: 'Xác nhận thanh toán (Telegram Bot)',
  PACK_ORDER_TELEGRAM: 'Đóng gói đơn hàng (Telegram Bot)',
  SHIP_ORDER_TELEGRAM: 'Giao hàng (Telegram Bot)',
  DELIVER_ORDER_TELEGRAM: 'Hoàn tất giao hàng (Telegram Bot)',
  CANCEL_ORDER_TELEGRAM: 'Hủy đơn hàng (Telegram Bot)',
  BOT_STAFF_LOGIN_SUCCESS: 'Đăng nhập Telegram Bot thành công',
};

const FIELD_LABELS: Record<string, string> = {
  status: 'Trạng thái mới',
  oldStatus: 'Trạng thái cũ',
  orderNumber: 'Mã đơn hàng',
  price: 'Giá bán',
  msrpPrice: 'Giá gốc',
  stock: 'Tồn kho',
  quantity: 'Số lượng',
  adjustment: 'Điều chỉnh',
  reason: 'Lý do',
  fullName: 'Họ và tên',
  name: 'Tên',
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
  type: 'Hình thức',
  note: 'Ghi chú',
  membershipTier: 'Hạng thành viên',
  sku: 'Mã SKU',
  variantId: 'ID biến thể',
  productName: 'Tên sản phẩm',
  newStock: 'Tồn kho mới',
  oldStock: 'Tồn kho cũ',
  channel: 'Kênh thao tác',
  operatedBy: 'Người thực hiện',
  operatorRole: 'Vai trò',
  referenceString: 'Mã tham chiếu',
  previousStatus: 'Trạng thái cũ',
  newStatus: 'Trạng thái mới',
  previousPaymentStatus: 'Thanh toán cũ',
  newPaymentStatus: 'Thanh toán mới',
};

const STATUS_VI: Record<string, string> = {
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
  sent: 'Đã gửi cho nhà cung cấp',
  received: 'Đã nhập kho thành công',
  order_fulfilled: 'Hoàn tất xuất kho giao hàng',
  restock: 'Nhập hàng thêm vào kho',
  damage: 'Hàng hỏng / Lỗi kỹ thuật',
  inventory_audit: 'Kiểm kê tồn kho',
  audit: 'Kiểm kê kho',
  earn: 'Tích điểm thưởng',
  redeem: 'Đổi điểm thưởng',
  expire: 'Hết hạn điểm',
  refund: 'Hoàn tiền / Hoàn điểm',
  adjust: 'Điều chỉnh số dư',
  adjustment: 'Điều chỉnh số dư',
  purchase: 'Mua thẻ quà tặng',
  paid: 'Đã thanh toán',
  unpaid: 'Chưa thanh toán',
  failed: 'Thất bại',
  active: 'Đang hoạt động',
  inactive: 'Không hoạt động',
  closed: 'Đã đóng',
  draft: 'Đơn nháp',
  ordered: 'Đã đặt hàng',
  published: 'Đã đăng',
  hidden: 'Đã ẩn',
  bronze: 'Đồng (Bronze)',
  silver: 'Bạc (Silver)',
  gold: 'Vàng (Gold)',
  platinum: 'Bạch Kim (Platinum)',
  pending_application: 'Chờ duyệt',
  reviewed: 'Đã xem xét',
  interviewed: 'Đã phỏng vấn',
  accepted: 'Nhận việc',
  rejected: 'Từ chối',
};

function safeParseJson(val: any): any {
  if (!val) return null;
  if (typeof val === 'object') return val;
  try {
    return JSON.parse(val);
  } catch {
    return val;
  }
}

function translateValue(key: string, val: any): string {
  if (val === null || val === undefined) return '—';
  if (typeof val === 'boolean' || val === 0 || val === 1 || val === '0' || val === '1') {
    const isTrue = val === true || val === 1 || val === '1';
    if (['isBanned', 'is_banned', 'banned'].includes(key)) {
      return isTrue ? 'Đã khóa' : 'Bình thường';
    }
    return isTrue ? 'Bật (Hoạt động)' : 'Tắt (Tạm ngưng)';
  }
  if (Array.isArray(val)) {
    return `${val.length} mục (${val.slice(0, 3).join(', ')}${val.length > 3 ? '...' : ''})`;
  }
  const str = String(val).toLowerCase();
  const statusFields = ['status', 'oldStatus', 'paymentStatus', 'newStatus', 'membershipTier'];
  if (statusFields.includes(key) && STATUS_VI[str]) return STATUS_VI[str];
  if (STATUS_VI[str]) return STATUS_VI[str];
  if (typeof val === 'object') {
    return Object.entries(val)
      .slice(0, 3)
      .map(([k, v]) => `${FIELD_LABELS[k] || k}: ${translateValue(k, v)}`)
      .join(' | ');
  }
  return String(val);
}

function buildDiffRows(oldValues: any, newValues: any) {
  type Row = {
    key: string;
    label: string;
    oldVal: any;
    newVal: any;
    type: 'changed' | 'added' | 'removed' | 'info';
  };
  const rows: Row[] = [];

  // Special pattern: UPDATE_ORDER_STATUS packs oldStatus + status separately
  const hasOldStatus = oldValues && 'oldStatus' in oldValues;
  const hasNewStatus = newValues && 'status' in newValues;
  if (hasOldStatus && hasNewStatus) {
    rows.push({
      key: 'status',
      label: 'Trạng thái',
      oldVal: oldValues.oldStatus,
      newVal: newValues.status,
      type: 'changed',
    });
    Object.keys(newValues)
      .filter((k) => k !== 'status')
      .forEach((k) => {
        rows.push({
          key: k,
          label: FIELD_LABELS[k] || k,
          oldVal: undefined,
          newVal: newValues[k],
          type: 'info',
        });
      });
    return rows;
  }

  const allKeys = Array.from(
    new Set([...Object.keys(oldValues || {}), ...Object.keys(newValues || {})])
  );
  for (const key of allKeys) {
    const oldVal = oldValues?.[key];
    const newVal = newValues?.[key];
    const hasOld = oldValues && key in oldValues;
    const hasNew = newValues && key in newValues;
    let type: Row['type'] = 'changed';
    if (!hasOld) type = 'added';
    else if (!hasNew) type = 'removed';
    else if (JSON.stringify(oldVal) === JSON.stringify(newVal)) type = 'info';
    rows.push({ key, label: FIELD_LABELS[key] || key, oldVal, newVal, type });
  }
  return rows;
}

function getActionLabel(action: string) {
  return ACTION_LABELS[action] || action.replace(/_/g, ' ');
}

function getActionColor(action: string) {
  const a = action.toLowerCase();
  if (a.includes('delete') || a.includes('remove') || a.includes('cancel') || a.includes('ban'))
    return 'bg-rose-50 text-rose-700 border-rose-100';
  if (a.includes('create') || a.includes('add') || a.includes('insert'))
    return 'bg-emerald-50 text-emerald-700 border-emerald-100';
  if (
    a.includes('update') ||
    a.includes('edit') ||
    a.includes('patch') ||
    a.includes('toggle') ||
    a.includes('adjust')
  )
    return 'bg-blue-50 text-blue-700 border-blue-100';
  if (a.includes('login') || a.includes('signin') || a.includes('2fa'))
    return 'bg-indigo-50 text-indigo-700 border-indigo-100';
  if (a.includes('import') || a.includes('bulk'))
    return 'bg-amber-50 text-amber-700 border-amber-100';
  return 'bg-zinc-50 text-zinc-600 border-zinc-200';
}

function getBorderColor(action: string) {
  const a = action.toLowerCase();
  if (a.includes('delete') || a.includes('cancel') || a.includes('ban')) return 'border-rose-400';
  if (a.includes('create') || a.includes('add')) return 'border-emerald-400';
  if (a.includes('update') || a.includes('toggle') || a.includes('adjust'))
    return 'border-blue-400';
  if (a.includes('login') || a.includes('2fa')) return 'border-indigo-400';
  return 'border-zinc-300';
}

// ─── Main Component ───────────────────────────────────────────
const PAGE_SIZE = 5;

export default function AuditLogModal({
  isOpen,
  onClose,
  entityType,
  entityId,
  title,
}: AuditLogModalProps) {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [filterAction, setFilterAction] = useState('');

  useEffect(() => {
    if (isOpen) {
      setPage(1);
      setFilterAction('');
      fetchLogs();
    }
  }, [isOpen, entityType, entityId]);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      let url = `/api/admin/audit-logs?module=${entityType}&limit=100`;
      if (entityId && entityId !== 'global') {
        url += `&entityId=${entityId}`;
      }
      const res = await fetch(url);
      const data = await res.json();
      if (data.success) {
        setLogs(
          (data.data || []).map((log: AuditLog) => ({
            ...log,
            oldValues: safeParseJson(log.oldValues),
            newValues: safeParseJson(log.newValues),
          }))
        );
      }
    } catch (error) {
      console.error('Failed to fetch audit logs:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  // Filter + paginate
  const filtered = filterAction ? logs.filter((l) => l.action === filterAction) : logs;
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  // Unique actions for filter dropdown
  const uniqueActions = Array.from(new Set(logs.map((l) => l.action)));

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
      <div className="w-full max-w-3xl bg-white rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="p-5 border-b flex justify-between items-start bg-gray-50">
          <div>
            <h2 className="text-lg font-bold text-gray-900">Nhật Ký Hoạt Động</h2>
            <p className="text-xs text-gray-500 mt-0.5">
              {title} · ID: {entityId}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <a
              href="/admin/audit-logs"
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs px-3 py-1.5 border border-zinc-200 rounded-lg hover:bg-zinc-100 text-zinc-600 font-medium transition-colors"
            >
              Xem tất cả ↗
            </a>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-700 transition-colors text-2xl leading-none"
            >
              &times;
            </button>
          </div>
        </div>

        {/* Filter bar */}
        {!loading && logs.length > 0 && (
          <div className="px-5 py-3 border-b bg-white flex items-center gap-3">
            <span className="text-xs text-zinc-500 font-medium shrink-0">
              {filtered.length} / {logs.length} thao tác
            </span>
            <select
              value={filterAction}
              onChange={(e) => {
                setFilterAction(e.target.value);
                setPage(1);
              }}
              className="ml-auto text-xs border border-zinc-200 rounded-lg px-2.5 py-1.5 bg-white text-zinc-700 focus:outline-none focus:ring-2 focus:ring-black/10"
            >
              <option value="">Tất cả hành động</option>
              {uniqueActions.map((a) => (
                <option key={a} value={a}>
                  {getActionLabel(a)}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5">
          {loading ? (
            <div className="flex justify-center items-center h-40">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-black" />
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-12 text-gray-400 italic text-sm">
              {logs.length === 0
                ? 'Chưa có lịch sử thao tác nào cho mục này.'
                : 'Không có thao tác nào khớp với bộ lọc.'}
            </div>
          ) : (
            <div className="space-y-4">
              {paginated.map((log) => {
                const oldV = log.oldValues;
                const newV = log.newValues;
                const rows = oldV || newV ? buildDiffRows(oldV, newV) : [];
                return (
                  <div
                    key={log.id}
                    className={`border-l-4 ${getBorderColor(log.action)} pl-4 py-3 bg-gray-50/70 rounded-r-xl`}
                  >
                    {/* Action Header */}
                    <div className="flex flex-wrap justify-between items-start gap-2 mb-3">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={`font-bold text-[10px] uppercase tracking-widest px-2 py-0.5 border rounded-md ${getActionColor(log.action)}`}
                        >
                          {getActionLabel(log.action)}
                        </span>
                        <span className="text-sm font-medium text-gray-700">
                          bởi{' '}
                          <span className="font-bold text-gray-900">
                            {log.adminName || 'Hệ thống'}
                          </span>
                        </span>
                      </div>
                      <span className="text-[11px] text-gray-400 font-mono whitespace-nowrap">
                        {format(new Date(log.createdAt), 'dd/MM/yyyy HH:mm', { locale: vi })}
                      </span>
                    </div>

                    {/* Human-readable Diff */}
                    {rows.length > 0 ? (
                      <div className="border border-zinc-200 rounded-xl overflow-x-auto bg-white text-xs">
                        <table className="w-full min-w-[340px]">
                          <thead className="bg-zinc-50 border-b border-zinc-100">
                            <tr>
                              <th className="p-2.5 text-left text-zinc-500 font-bold uppercase tracking-wider text-[10px]">
                                Thông tin
                              </th>
                              <th className="p-2.5 text-left text-rose-600 font-bold uppercase tracking-wider text-[10px] bg-rose-50/40">
                                Giá trị cũ
                              </th>
                              <th className="p-2.5 text-left text-emerald-600 font-bold uppercase tracking-wider text-[10px] bg-emerald-50/40">
                                Giá trị mới
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-zinc-100">
                            {rows.map(({ key, label, oldVal, newVal, type }) => (
                              <tr
                                key={key}
                                className={
                                  type === 'info' ? 'bg-blue-50/20' : 'hover:bg-zinc-50/60'
                                }
                              >
                                <td className="p-2.5 font-semibold text-zinc-700 capitalize bg-zinc-50/30">
                                  {label}
                                </td>
                                <td className="p-2.5 bg-rose-50/20">
                                  {type === 'added' || type === 'info' ? (
                                    <span className="text-zinc-300 italic">—</span>
                                  ) : (
                                    <span className="text-rose-700 font-medium">
                                      {translateValue(key, oldVal)}
                                    </span>
                                  )}
                                </td>
                                <td className="p-2.5 bg-emerald-50/20">
                                  {type === 'removed' ? (
                                    <span className="text-zinc-300 italic">Đã xóa</span>
                                  ) : (
                                    <span
                                      className={`font-bold ${type === 'info' ? 'text-blue-700' : 'text-emerald-700'}`}
                                    >
                                      {translateValue(key, newVal)}
                                    </span>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <p className="text-xs text-zinc-400 italic">
                        Không có thay đổi dữ liệu chi tiết.
                      </p>
                    )}

                    <div className="mt-2 text-[10px] text-gray-400">IP: {log.ipAddress}</div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer: Pagination + Close */}
        <div className="p-4 border-t bg-gray-50 flex items-center justify-between">
          {totalPages > 1 ? (
            <div className="flex items-center gap-2">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="px-3 py-1.5 text-xs border border-zinc-200 rounded-lg disabled:opacity-40 hover:bg-zinc-100 transition-colors font-medium"
              >
                ← Trước
              </button>
              <span className="text-xs text-zinc-500 font-medium">
                Trang {page} / {totalPages}
              </span>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="px-3 py-1.5 text-xs border border-zinc-200 rounded-lg disabled:opacity-40 hover:bg-zinc-100 transition-colors font-medium"
              >
                Sau →
              </button>
            </div>
          ) : (
            <div />
          )}
          <button
            onClick={onClose}
            className="px-6 py-2 bg-black text-white rounded-xl hover:bg-gray-800 transition-all font-medium shadow-sm"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}
