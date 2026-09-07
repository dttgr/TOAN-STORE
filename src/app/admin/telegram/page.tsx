'use client';

import React, { useState, useEffect } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import { useLanguage } from '@/contexts/LanguageContext';
import { toast } from 'react-hot-toast';
import {
  Send,
  Bot,
  Key,
  Shield,
  Bell,
  Sliders,
  CheckCircle2,
  XCircle,
  Smartphone,
  RefreshCw,
  Save,
  Plus,
  Trash2,
  Check,
  AlertTriangle,
  Radio,
  Zap,
  Layers,
  HelpCircle,
  Eye,
  EyeOff,
  Edit2,
  RotateCcw,
  Clock,
  User,
  Activity,
  ArrowRight,
  ExternalLink,
} from 'lucide-react';

interface QuickButton {
  id: string;
  label: string;
  command: string;
  enabled: boolean;
}

interface TelegramConfig {
  enabled: boolean;
  botToken: string;
  botTokenMasked?: string;
  hasToken?: boolean;
  authorizedChatIds: string[];
  notifications: {
    newOrder: boolean;
    minOrderValueAlert: number;
    paymentReceived: boolean;
    lowStock: boolean;
    lowStockThreshold: number;
    returnExchange: boolean;
    refundRequest: boolean;
    negativeReview: boolean;
    securityAlert: boolean;
    dailyReport: boolean;
    dailyReportTime: string;
  };
  quickButtons: QuickButton[];
}

const DEFAULT_QUICK_BUTTONS: QuickButton[] = [
  { id: 'revenue', label: '📊 Doanh Thu', command: '/baocao', enabled: true },
  { id: 'orders_recent', label: '🛒 5 Đơn Mới', command: '/order list', enabled: true },
  { id: 'inventory', label: '📦 Kho Hàng', command: '/kho', enabled: true },
  { id: 'stores', label: '🏪 Cửa Hàng', command: '/stores', enabled: true },
  { id: 'orders_pending', label: '⏳ Chờ Duyệt', command: '/order pending', enabled: true },
  { id: 'rma', label: '🔄 Đổi Trả RMA', command: '/rma', enabled: true },
  { id: 'top_users', label: '👥 Khách VIP', command: '/user top', enabled: true },
  { id: 'vouchers', label: '🎟️ Voucher', command: '/voucher', enabled: true },
  { id: 'support', label: '💬 Live Chat CSKH', command: '/support', enabled: true },
  { id: 'broadcast', label: '📢 Phát Broadcast', command: '/broadcast', enabled: true },
  { id: 'omni_47', label: '📚 47 Phân Hệ', command: '/pages', enabled: true },
  { id: 'menu', label: '🎛️ Menu Lệnh', command: '/menu', enabled: true },
];

export default function TelegramAdminPage() {
  const { language } = useLanguage();
  const isVi = language === 'vi';

  const [activeTab, setActiveTab] = useState<
    'connection' | 'notifications' | 'keyboard' | 'diagnostics' | 'logs'
  >('connection');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testingChatId, setTestingChatId] = useState<string | null>(null);
  const [showToken, setShowToken] = useState(false);
  const [newToken, setNewToken] = useState('');
  const [newChatId, setNewChatId] = useState('');
  const [autoNotifyNewChatId, setAutoNotifyNewChatId] = useState(true);
  const [botStatus, setBotStatus] = useState<any>(null);
  const [quickDiagChatId, setQuickDiagChatId] = useState('');

  // Quick Button Modal State (Thêm / Sửa nút)
  const [isButtonModalOpen, setIsButtonModalOpen] = useState(false);
  const [editingButton, setEditingButton] = useState<QuickButton | null>(null);
  const [btnLabel, setBtnLabel] = useState('');
  const [btnCommand, setBtnCommand] = useState('');

  // Diagnostic history console log
  const [diagHistory, setDiagHistory] = useState<
    Array<{
      id: string;
      action: string;
      status: 'success' | 'error';
      message: string;
      time: string;
    }>
  >([]);

  // Audit logs state
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [loadingLogs, setLoadingLogs] = useState(false);

  const [config, setConfig] = useState<TelegramConfig>({
    enabled: true,
    botToken: '',
    botTokenMasked: '',
    hasToken: false,
    authorizedChatIds: [],
    notifications: {
      newOrder: true,
      minOrderValueAlert: 0,
      paymentReceived: true,
      lowStock: true,
      lowStockThreshold: 5,
      returnExchange: true,
      refundRequest: true,
      negativeReview: true,
      securityAlert: true,
      dailyReport: true,
      dailyReportTime: '22:00',
    },
    quickButtons: DEFAULT_QUICK_BUTTONS,
  });

  const fetchConfig = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/admin/telegram/settings');
      if (res.status === 401) {
        toast.error(
          isVi
            ? 'Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại'
            : 'Session expired, please login again'
        );
        return;
      }
      if (res.status === 403) {
        toast.error(
          isVi
            ? 'Bạn không có quyền xem cấu hình Telegram (Cần quyền read:settings)'
            : 'Forbidden: missing read:settings'
        );
        return;
      }
      if (res.status === 404) {
        toast.error(
          isVi
            ? 'API endpoint chưa sẵn sàng (Vui lòng kiểm tra Docker build hoặc restart server)'
            : 'API endpoint not found (404)'
        );
        return;
      }
      const data = await res.json().catch(() => ({}));
      if (data.success) {
        setConfig({
          ...data.data,
          quickButtons:
            Array.isArray(data.data.quickButtons) && data.data.quickButtons.length > 0
              ? data.data.quickButtons
              : DEFAULT_QUICK_BUTTONS,
        });
      } else {
        toast.error(
          data.message ||
            data.error ||
            (isVi ? 'Không thể tải cấu hình Telegram' : 'Failed to load Telegram config')
        );
      }
    } catch (err) {
      console.error('Fetch telegram config error:', err);
      toast.error(isVi ? 'Lỗi khi kết nối máy chủ' : 'Network error');
    } finally {
      setLoading(false);
    }
  };

  const fetchAuditLogs = async () => {
    try {
      setLoadingLogs(true);
      const res = await fetch('/api/admin/telegram/logs');
      if (res.status === 403) {
        toast.error(isVi ? 'Không có quyền xem nhật ký thao tác' : 'Forbidden: missing permission');
        return;
      }
      const data = await res.json().catch(() => ({}));
      if (data.success) {
        setAuditLogs(data.data || []);
      }
    } catch (err) {
      console.error('Fetch audit logs error:', err);
    } finally {
      setLoadingLogs(false);
    }
  };

  useEffect(() => {
    fetchConfig();
  }, []);

  const handleSave = async () => {
    try {
      setSaving(true);
      const payload: any = {
        enabled: config.enabled,
        authorizedChatIds: config.authorizedChatIds,
        notifications: config.notifications,
        quickButtons: config.quickButtons,
      };

      if (newToken.trim()) {
        payload.botToken = newToken.trim();
      }

      const res = await fetch('/api/admin/telegram/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (res.status === 401) {
        toast.error(
          isVi ? 'Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại' : 'Session expired'
        );
        return;
      }
      if (res.status === 403) {
        toast.error(
          isVi
            ? 'Bạn không có quyền sửa cấu hình (Cần quyền write:settings)'
            : 'Forbidden: missing write:settings'
        );
        return;
      }

      const data = await res.json().catch(() => ({}));
      if (data.success) {
        setConfig({
          ...data.data,
          quickButtons:
            Array.isArray(data.data.quickButtons) && data.data.quickButtons.length > 0
              ? data.data.quickButtons
              : config.quickButtons,
        });
        setNewToken('');
        toast.success(
          isVi ? 'Đã lưu cấu hình Telegram thành công!' : 'Saved Telegram settings successfully!'
        );
        if (activeTab === 'logs') {
          fetchAuditLogs();
        }
      } else {
        toast.error(
          data.message || data.error || (isVi ? 'Lỗi khi lưu cấu hình' : 'Failed to save config')
        );
      }
    } catch (err) {
      console.error('Save telegram config error:', err);
      toast.error(isVi ? 'Lỗi kết nối máy chủ' : 'Network error');
    } finally {
      setSaving(false);
    }
  };

  // Thêm Chat ID & Tùy chọn tự động bắn tin nhắn xác nhận
  const handleAddChatId = async () => {
    const trimmed = newChatId.trim();
    if (!trimmed) return;
    if (config.authorizedChatIds.includes(trimmed)) {
      toast.error(isVi ? 'Chat ID này đã tồn tại trong danh sách' : 'Chat ID already exists');
      return;
    }

    const updatedList = [...config.authorizedChatIds, trimmed];
    setConfig({
      ...config,
      authorizedChatIds: updatedList,
    });
    setNewChatId('');

    toast.success(
      isVi ? 'Đã thêm Chat ID. Nhớ bấm Lưu Cấu Hình.' : 'Chat ID added. Remember to Save.'
    );

    // Nếu người dùng chọn tự động bắn tin xác thực
    if (autoNotifyNewChatId) {
      await handleTestSingleChatId(trimmed);
    }
  };

  const handleRemoveChatId = (idToRemove: string) => {
    setConfig({
      ...config,
      authorizedChatIds: config.authorizedChatIds.filter((id) => id !== idToRemove),
    });
    toast.success(isVi ? 'Đã xóa Chat ID. Nhớ bấm Lưu Cấu Hình.' : 'Chat ID removed.');
  };

  // Bắn tin nhắn kiểm tra tới 1 Chat ID cụ thể
  const handleTestSingleChatId = async (chatId: string) => {
    try {
      setTestingChatId(chatId);
      const res = await fetch('/api/admin/telegram/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'test_chat_id', chatId }),
      });
      const data = await res.json().catch(() => ({}));
      if (data.success) {
        toast.success(data.message || (isVi ? 'Gửi tin nhắn test thành công!' : 'Test sent!'));
        setDiagHistory((prev) => [
          {
            id: Date.now().toString(),
            action: isVi ? `Xác thực Chat ID ${chatId}` : `Verify Chat ID ${chatId}`,
            status: 'success',
            message: data.message || 'Thành công',
            time: new Date().toLocaleTimeString('vi-VN'),
          },
          ...prev.slice(0, 19),
        ]);
      } else {
        toast.error(
          data.message || data.error || (isVi ? 'Không thể gửi tin nhắn' : 'Failed to send')
        );
        setDiagHistory((prev) => [
          {
            id: Date.now().toString(),
            action: isVi ? `Xác thực Chat ID ${chatId}` : `Verify Chat ID ${chatId}`,
            status: 'error',
            message: data.message || data.error || 'Thất bại',
            time: new Date().toLocaleTimeString('vi-VN'),
          },
          ...prev.slice(0, 19),
        ]);
      }
    } catch (err: any) {
      console.error('Test single chat ID error:', err);
      toast.error(isVi ? 'Lỗi kết nối khi gửi tin nhắn test' : 'Network error');
    } finally {
      setTestingChatId(null);
    }
  };

  // Quick Button Handlers
  const toggleQuickButton = (buttonId: string) => {
    setConfig({
      ...config,
      quickButtons: config.quickButtons.map((b) =>
        b.id === buttonId ? { ...b, enabled: !b.enabled } : b
      ),
    });
  };

  const handleOpenAddButton = () => {
    setEditingButton(null);
    setBtnLabel('');
    setBtnCommand('/');
    setIsButtonModalOpen(true);
  };

  const handleOpenEditButton = (btn: QuickButton) => {
    setEditingButton(btn);
    setBtnLabel(btn.label);
    setBtnCommand(btn.command);
    setIsButtonModalOpen(true);
  };

  const handleSaveButtonModal = () => {
    const trimmedLabel = btnLabel.trim();
    let trimmedCmd = btnCommand.trim();
    if (!trimmedLabel) {
      toast.error(isVi ? 'Vui lòng nhập tên hiển thị nút' : 'Please enter label');
      return;
    }
    if (!trimmedCmd) {
      toast.error(isVi ? 'Vui lòng nhập câu lệnh' : 'Please enter command');
      return;
    }
    if (!trimmedCmd.startsWith('/')) {
      trimmedCmd = '/' + trimmedCmd;
    }

    if (editingButton) {
      setConfig({
        ...config,
        quickButtons: config.quickButtons.map((b) =>
          b.id === editingButton.id ? { ...b, label: trimmedLabel, command: trimmedCmd } : b
        ),
      });
      toast.success(
        isVi ? 'Đã sửa nút bấm. Nhớ bấm Lưu Cấu Hình!' : 'Button updated. Remember to save!'
      );
    } else {
      const newBtn: QuickButton = {
        id: `custom_${Date.now()}`,
        label: trimmedLabel,
        command: trimmedCmd,
        enabled: true,
      };
      setConfig({
        ...config,
        quickButtons: [...config.quickButtons, newBtn],
      });
      toast.success(
        isVi ? 'Đã thêm nút bấm mới. Nhớ bấm Lưu Cấu Hình!' : 'Button added. Remember to save!'
      );
    }
    setIsButtonModalOpen(false);
  };

  const handleDeleteButton = (buttonId: string) => {
    setConfig({
      ...config,
      quickButtons: config.quickButtons.filter((b) => b.id !== buttonId),
    });
    toast.success(
      isVi ? 'Đã xóa nút bấm. Nhớ bấm Lưu Cấu Hình!' : 'Button deleted. Remember to save!'
    );
  };

  const handleResetButtons = () => {
    setConfig({
      ...config,
      quickButtons: DEFAULT_QUICK_BUTTONS,
    });
    toast.success(
      isVi ? 'Đã khôi phục 12 phím mặc định. Nhớ bấm Lưu!' : 'Restored defaults. Remember to save!'
    );
  };

  // Diagnostic Actions
  const handleDiagnosticAction = async (action: 'ping' | 'send_test' | 'sync_commands') => {
    try {
      setTesting(true);
      const res = await fetch('/api/admin/telegram/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, chatIds: config.authorizedChatIds }),
      });

      if (res.status === 401) {
        toast.error(
          isVi ? 'Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại' : 'Session expired'
        );
        return;
      }
      if (res.status === 403) {
        toast.error(
          isVi
            ? 'Bạn không có quyền thực hiện kiểm thử (Cần quyền write:settings)'
            : 'Forbidden: missing write:settings'
        );
        return;
      }
      if (res.status === 404) {
        toast.error(
          isVi
            ? 'Endpoint kiểm thử không tồn tại (Vui lòng kiểm tra Docker build)'
            : 'Test endpoint not found (404)'
        );
        return;
      }

      const data = await res.json().catch(() => ({}));

      if (data.success) {
        const msg =
          data.data?.message ||
          data.message ||
          (isVi ? 'Thao tác thành công!' : 'Action completed!');
        if (action === 'ping') {
          setBotStatus(data.data?.bot);
          toast.success(msg);
        } else {
          toast.success(msg);
        }
        setDiagHistory((prev) => [
          {
            id: Date.now().toString(),
            action:
              action === 'ping'
                ? 'Ping Telegram API'
                : action === 'send_test'
                  ? 'Bắn Tin Nhắn Mẫu (Broadcast Test)'
                  : 'Đồng Bộ Menu Lệnh (/setMyCommands)',
            status: 'success',
            message: msg,
            time: new Date().toLocaleTimeString('vi-VN'),
          },
          ...prev.slice(0, 19),
        ]);
      } else {
        const errMsg =
          data.message || data.error || (isVi ? 'Thao tác thất bại' : 'Operation failed');
        toast.error(errMsg);
        setDiagHistory((prev) => [
          {
            id: Date.now().toString(),
            action:
              action === 'ping'
                ? 'Ping Telegram API'
                : action === 'send_test'
                  ? 'Bắn Tin Nhắn Mẫu'
                  : 'Đồng Bộ Menu Lệnh',
            status: 'error',
            message: errMsg,
            time: new Date().toLocaleTimeString('vi-VN'),
          },
          ...prev.slice(0, 19),
        ]);
      }
    } catch (err) {
      console.error('Diagnostic action error:', err);
      toast.error(isVi ? 'Lỗi khi thực hiện kiểm thử' : 'Error executing test');
    } finally {
      setTesting(false);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6 pb-16">
        {/* Header Title */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-zinc-900 p-6 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 shadow-xs">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center flex-shrink-0">
              <Send className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="text-xl sm:text-2xl font-black text-zinc-900 dark:text-zinc-100 tracking-tight">
                  {isVi ? 'Quản Trị Telegram Bot Hub' : 'Telegram Bot Hub'}
                </h1>
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                    config.enabled
                      ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                      : 'bg-zinc-500/10 text-zinc-500 border border-zinc-500/20'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${config.enabled ? 'bg-emerald-500 animate-pulse' : 'bg-zinc-400'}`}
                  />
                  {config.enabled
                    ? isVi
                      ? 'Đang Hoạt Động'
                      : 'Active'
                    : isVi
                      ? 'Đang Tắt'
                      : 'Disabled'}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 mt-1">
                {isVi
                  ? 'Trung tâm điều hành doanh nghiệp bỏ túi, cảnh báo thời gian thực & phân quyền quản trị 2FA'
                  : 'Pocket operations center, real-time alerts & 2FA staff authorization'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={fetchConfig}
              disabled={loading || saving}
              className="px-3.5 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-xs font-semibold transition-colors flex items-center gap-2"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              {isVi ? 'Tải lại' : 'Reload'}
            </button>
            <button
              onClick={handleSave}
              disabled={saving || loading}
              className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-sm transition-all flex items-center gap-2 disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              {saving
                ? isVi
                  ? 'Đang lưu...'
                  : 'Saving...'
                : isVi
                  ? 'Lưu Cấu Hình'
                  : 'Save Changes'}
            </button>
          </div>
        </div>

        {/* Navigation Tabs - Đồng bộ class chuẩn với Sidebar Admin Web */}
        <div className="flex items-center gap-1.5 p-1.5 bg-zinc-100 dark:bg-zinc-800/80 rounded-2xl border border-zinc-200/80 dark:border-zinc-700/60 overflow-x-auto shadow-xs">
          {[
            {
              id: 'connection',
              label: isVi ? 'Kết Nối & Phân Quyền' : 'Connection & Auth',
              icon: Key,
              badge:
                config.authorizedChatIds.length > 0
                  ? `${config.authorizedChatIds.length} ID`
                  : undefined,
            },
            {
              id: 'notifications',
              label: isVi ? 'Trung Tâm Cảnh Báo' : 'Alerts & Events',
              icon: Bell,
            },
            {
              id: 'keyboard',
              label: isVi ? 'Tùy Biến Bàn Phím ĐT' : 'Mobile Keyboard',
              icon: Smartphone,
              badge: `${config.quickButtons.filter((b) => b.enabled).length}/${config.quickButtons.length}`,
            },
            {
              id: 'diagnostics',
              label: isVi ? 'Chẩn Đoán & Kiểm Thử' : 'Diagnostics',
              icon: Radio,
            },
            {
              id: 'logs',
              label: isVi ? 'Nhật Ký Thao Tác' : 'Audit Logs',
              icon: Activity,
            },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id as any);
                  if (tab.id === 'logs') fetchAuditLogs();
                }}
                className={`flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all duration-150 whitespace-nowrap ${
                  active
                    ? 'bg-white text-zinc-900 shadow-sm dark:bg-zinc-900 dark:text-zinc-100 ring-1 ring-zinc-200/80 dark:ring-zinc-700'
                    : 'text-zinc-600 dark:text-zinc-400 hover:bg-white/60 dark:hover:bg-zinc-800/60 hover:text-zinc-900 dark:hover:text-zinc-100'
                }`}
              >
                <Icon
                  className={`w-4 h-4 flex-shrink-0 ${active ? 'text-blue-600 dark:text-blue-400' : 'text-zinc-400 dark:text-zinc-500'}`}
                />
                <span>{tab.label}</span>
                {tab.badge && (
                  <span className="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-blue-500/10 text-blue-600 dark:text-blue-400">
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* TAB 1: KẾT NỐI & PHÂN QUYỀN */}
        {activeTab === 'connection' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white dark:bg-zinc-900 p-6 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 shadow-xs space-y-6">
              <div>
                <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
                  {isVi ? 'Cấu Hình Bot Token & Quyền Truy Cập' : 'Bot Token & Access Control'}
                </h2>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                  {isVi
                    ? 'Quản lý Token API bảo mật từ @BotFather và danh sách Chat ID quản trị viên'
                    : 'Manage Telegram Bot API token and authorized admin IDs'}
                </p>
              </div>

              {/* Bật/Tắt Bot */}
              <div className="flex items-center justify-between p-4 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-800/40">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                    <Bot className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="font-bold text-sm text-zinc-900 dark:text-zinc-100 block">
                      {isVi ? 'Trạng Thái Hoạt Động Của Bot' : 'Bot Activation'}
                    </span>
                    <span className="text-xs text-zinc-500 dark:text-zinc-400">
                      {isVi
                        ? 'Tắt công tắc này để tạm dừng nhận lệnh và thông báo khẩn cấp'
                        : 'Toggle off to disable bot alerts and commands'}
                    </span>
                  </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config.enabled}
                    onChange={(e) => setConfig({ ...config, enabled: e.target.checked })}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-zinc-300 peer-focus:outline-none rounded-full peer dark:bg-zinc-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-zinc-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                </label>
              </div>

              {/* Bot Token */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300 flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Key className="w-3.5 h-3.5 text-zinc-400" />
                    {isVi ? 'Telegram Bot Token' : 'Bot Token'}
                  </span>
                  {config.hasToken && (
                    <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" />
                      {isVi ? 'Đã cấu hình an toàn' : 'Configured'}
                    </span>
                  )}
                </label>
                <div className="relative">
                  <input
                    type={showToken ? 'text' : 'password'}
                    placeholder={
                      config.botTokenMasked
                        ? `Giữ nguyên: ${config.botTokenMasked}`
                        : 'Nhập token mới: 123456789:ABCDefgh...'
                    }
                    value={newToken}
                    onChange={(e) => setNewToken(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-mono focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all pr-24"
                  />
                  <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setShowToken(!showToken)}
                      className="p-1.5 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800"
                    >
                      {showToken ? (
                        <EyeOff className="w-3.5 h-3.5" />
                      ) : (
                        <Eye className="w-3.5 h-3.5" />
                      )}
                    </button>
                    {config.botTokenMasked && (
                      <span className="text-[10px] font-mono font-semibold text-zinc-500 bg-zinc-100 dark:bg-zinc-800 px-2 py-1 rounded-md">
                        {config.botTokenMasked}
                      </span>
                    )}
                  </div>
                </div>
                <p className="text-[11px] text-zinc-400">
                  {isVi
                    ? 'Token nhạy cảm được che giấu tự động. Chỉ nhập vào khi bạn muốn cập nhật token mới.'
                    : 'Token is masked for security. Leave empty to preserve current token.'}
                </p>
              </div>

              {/* Authorized Chat IDs & Bắn tin nhắn xác nhận */}
              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300 flex items-center gap-1.5">
                    <Shield className="w-3.5 h-3.5 text-zinc-400" />
                    {isVi ? 'Danh Sách Chat ID Quản Trị Viên' : 'Authorized Admin Chat IDs'}
                  </label>
                  <span className="text-[11px] text-zinc-400 font-medium">
                    {config.authorizedChatIds.length} {isVi ? 'người nhận' : 'recipients'}
                  </span>
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="VD: 1360461317 hoặc -100123456789 (Group)"
                    value={newChatId}
                    onChange={(e) => setNewChatId(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddChatId())}
                    className="flex-1 px-4 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-mono focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                  />
                  <button
                    type="button"
                    onClick={handleAddChatId}
                    disabled={!newChatId.trim()}
                    className="px-4 py-2 bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-zinc-200 text-white dark:text-zinc-900 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    {isVi ? 'Thêm ID' : 'Add'}
                  </button>
                </div>

                {/* Tùy chọn tự động bắn tin nhắn xác thực */}
                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="checkbox"
                    id="autoNotifyNew"
                    checked={autoNotifyNewChatId}
                    onChange={(e) => setAutoNotifyNewChatId(e.target.checked)}
                    className="w-3.5 h-3.5 accent-blue-600 rounded cursor-pointer"
                  />
                  <label
                    htmlFor="autoNotifyNew"
                    className="text-[11px] text-zinc-500 dark:text-zinc-400 cursor-pointer"
                  >
                    {isVi
                      ? 'Tự động gửi tin nhắn xác nhận liên kết ngay khi thêm Chat ID này'
                      : 'Auto dispatch verification alert when adding Chat ID'}
                  </label>
                </div>

                {/* Danh sách Chat ID với nút "Bắn Tin Thử" từng ID */}
                <div className="space-y-2 pt-2">
                  {config.authorizedChatIds.length === 0 ? (
                    <div className="p-4 rounded-xl border border-dashed border-zinc-200 dark:border-zinc-800 text-center text-xs text-zinc-400">
                      {isVi
                        ? 'Chưa có Chat ID nào được thêm. Hãy thêm ít nhất 1 ID để nhận thông báo.'
                        : 'No Chat IDs configured yet.'}
                    </div>
                  ) : (
                    config.authorizedChatIds.map((id) => (
                      <div
                        key={id}
                        className="flex items-center justify-between px-3.5 py-2.5 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-800/30 text-xs font-mono"
                      >
                        <div className="flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full bg-emerald-500" />
                          <span className="font-bold text-zinc-800 dark:text-zinc-200">{id}</span>
                          {id === '1360461317' && (
                            <span className="text-[10px] font-sans px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 font-semibold">
                              Owner / Super Admin
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5 font-sans">
                          <button
                            type="button"
                            onClick={() => handleTestSingleChatId(id)}
                            disabled={testingChatId === id}
                            className="px-2.5 py-1 text-[11px] rounded-lg bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 hover:bg-blue-100 font-semibold flex items-center gap-1 transition-colors"
                          >
                            <Send
                              className={`w-3 h-3 ${testingChatId === id ? 'animate-spin' : ''}`}
                            />
                            {testingChatId === id
                              ? isVi
                                ? 'Đang gửi...'
                                : 'Testing...'
                              : isVi
                                ? 'Bắn tin thử'
                                : 'Test Ping'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveChatId(id)}
                            className="p-1.5 text-zinc-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* Hướng dẫn lấy Chat ID */}
            <div className="lg:col-span-5 space-y-4">
              <div className="bg-white dark:bg-zinc-900 p-6 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 shadow-xs space-y-3">
                <div className="flex items-center gap-2.5 text-blue-600 dark:text-blue-400 font-bold text-sm">
                  <HelpCircle className="w-4 h-4" />
                  <h3>
                    {isVi
                      ? 'Cách Lấy Chat ID Telegram Của Bạn'
                      : 'How to Find Your Telegram Chat ID'}
                  </h3>
                </div>
                <div className="space-y-2.5 text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  <div className="flex items-start gap-2">
                    <span className="w-5 h-5 rounded-full bg-blue-50 dark:bg-blue-900/30 text-blue-600 text-center font-bold text-[11px] flex-shrink-0 flex items-center justify-center">
                      1
                    </span>
                    <p>
                      Mở bot Telegram của cửa hàng:{' '}
                      <a
                        href="https://t.me/TOANSTORE_BOT"
                        target="_blank"
                        rel="noreferrer"
                        className="text-blue-600 font-bold underline inline-flex items-center gap-0.5"
                      >
                        @TOANSTORE_BOT <ExternalLink className="w-3 h-3" />
                      </a>
                    </p>
                  </div>
                  <div className="flex items-start gap-2">
                    <span className="w-5 h-5 rounded-full bg-blue-50 dark:bg-blue-900/30 text-blue-600 text-center font-bold text-[11px] flex-shrink-0 flex items-center justify-center">
                      2
                    </span>
                    <p>
                      Gõ lệnh <b>/id</b> (hoặc gõ chữ <b>id</b>). Bot sẽ gửi ngay mã <b>Chat ID</b>{' '}
                      gồm các chữ số của bạn.
                    </p>
                  </div>
                  <div className="flex items-start gap-2">
                    <span className="w-5 h-5 rounded-full bg-blue-50 dark:bg-blue-900/30 text-blue-600 text-center font-bold text-[11px] flex-shrink-0 flex items-center justify-center">
                      3
                    </span>
                    <p>
                      Chạm vào mã số để sao chép, sau đó dán vào ô bên trái, bấm <b>Thêm ID</b> rồi
                      bấm <b>Lưu Cấu Hình</b>.
                    </p>
                  </div>
                  <div className="flex items-start gap-2">
                    <span className="w-5 h-5 rounded-full bg-blue-50 dark:bg-blue-900/30 text-blue-600 text-center font-bold text-[11px] flex-shrink-0 flex items-center justify-center">
                      4
                    </span>
                    <p>
                      <i>(Cách phụ):</i> Bạn cũng có thể mở bot{' '}
                      <a
                        href="https://t.me/userinfobot"
                        target="_blank"
                        rel="noreferrer"
                        className="text-blue-600 font-bold underline inline-flex items-center gap-0.5"
                      >
                        @userinfobot <ExternalLink className="w-3 h-3" />
                      </a>{' '}
                      và bấm <b>/start</b> để tra cứu Chat ID.
                    </p>
                  </div>
                </div>
              </div>

              {/* Bot Info card */}
              <div className="bg-gradient-to-br from-blue-600 to-indigo-700 p-6 rounded-2xl text-white shadow-md space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center">
                    <Bot className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm">@TOANSTORE_BOT</h4>
                    <p className="text-[11px] text-blue-100">Official Operational Assistant</p>
                  </div>
                </div>
                <div className="text-xs text-blue-50 space-y-1.5 pt-1">
                  <p>
                    • <b>Xác thực 2 bước (2FA)</b>: TOTP + Email OTP chống rò rỉ mật khẩu.
                  </p>
                  <p>
                    • <b>Smart Routing</b>: Tự tra cứu SĐT, Email, Mã đơn hàng ngay lập tức.
                  </p>
                  <p>
                    • <b>Tự động xóa tin nhắn nhạy cảm</b>: Bảo mật mật khẩu & mã OTP tuyệt đối.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: TRUNG TÂM CẢNH BÁO */}
        {activeTab === 'notifications' && (
          <div className="bg-white dark:bg-zinc-900 p-6 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 shadow-xs space-y-6">
            <div>
              <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
                {isVi
                  ? 'Thiết Lập Sự Kiện Bắn Thông Báo Tức Thời'
                  : 'Real-time Event Alert Dispatcher'}
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                {isVi
                  ? 'Bật hoặc tắt các sự kiện nghiệp vụ quan trọng. Thông báo sẽ được gửi tới toàn bộ Admin Chat ID và nhân viên trực tuyến.'
                  : 'Toggle business event alerts delivered to authorized Chat IDs and active staff'}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Event 1: Đơn mới */}
              <div className="p-4 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/40 dark:bg-zinc-800/30 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h4 className="font-bold text-sm text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
                      🛍️ {isVi ? 'Đơn Hàng Mới Phát Sinh' : 'New Orders Alert'}
                    </h4>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                      {isVi
                        ? 'Bắn thông báo kèm nút [Duyệt Đơn Nhanh] ngay khi khách đặt hàng thành công'
                        : 'Alert on new order placement with quick confirmation buttons'}
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={config.notifications.newOrder}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        notifications: { ...config.notifications, newOrder: e.target.checked },
                      })
                    }
                    className="w-4 h-4 accent-blue-600 rounded cursor-pointer mt-1"
                  />
                </div>
                {config.notifications.newOrder && (
                  <div className="pt-2 border-t border-zinc-200/60 dark:border-zinc-700/60 flex items-center justify-between text-xs">
                    <span className="text-zinc-500">
                      {isVi ? 'Chỉ báo khi đơn tối thiểu từ:' : 'Minimum order value threshold:'}
                    </span>
                    <div className="flex items-center gap-1 font-mono font-bold text-xs">
                      <input
                        type="number"
                        min="0"
                        step="50000"
                        value={config.notifications.minOrderValueAlert}
                        onChange={(e) =>
                          setConfig({
                            ...config,
                            notifications: {
                              ...config.notifications,
                              minOrderValueAlert: Number(e.target.value) || 0,
                            },
                          })
                        }
                        className="w-24 px-2 py-1 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg text-right font-mono"
                      />
                      <span>₫</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Event 2: Thanh toán thành công */}
              <div className="p-4 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/40 dark:bg-zinc-800/30 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h4 className="font-bold text-sm text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
                      💰 {isVi ? 'Ting Ting! Tiền Về Tài Khoản' : 'Payment Received'}
                    </h4>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                      {isVi
                        ? 'Báo động ngay lập tức khi SePay, VNPAY hoặc MoMo ghi nhận thanh toán'
                        : 'Alert on successful payment gateway webhook (VietQR, VNPAY, MoMo)'}
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={config.notifications.paymentReceived}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        notifications: {
                          ...config.notifications,
                          paymentReceived: e.target.checked,
                        },
                      })
                    }
                    className="w-4 h-4 accent-blue-600 rounded cursor-pointer mt-1"
                  />
                </div>
              </div>

              {/* Event 3: Cảnh báo sắp hết hàng */}
              <div className="p-4 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/40 dark:bg-zinc-800/30 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h4 className="font-bold text-sm text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
                      📦 {isVi ? 'Cảnh Báo Hết Hàng Trong Kho' : 'Low Stock Warning'}
                    </h4>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                      {isVi
                        ? 'Gửi thông báo khi số lượng tồn của mẫu giày/size chạm ngưỡng tối thiểu'
                        : 'Notify when stock falls below defined threshold'}
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={config.notifications.lowStock}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        notifications: { ...config.notifications, lowStock: e.target.checked },
                      })
                    }
                    className="w-4 h-4 accent-blue-600 rounded cursor-pointer mt-1"
                  />
                </div>
                {config.notifications.lowStock && (
                  <div className="pt-2 border-t border-zinc-200/60 dark:border-zinc-700/60 flex items-center justify-between text-xs">
                    <span className="text-zinc-500">
                      {isVi ? 'Ngưỡng tồn báo động (đôi):' : 'Threshold (pairs):'}
                    </span>
                    <input
                      type="number"
                      min="1"
                      max="50"
                      value={config.notifications.lowStockThreshold}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          notifications: {
                            ...config.notifications,
                            lowStockThreshold: Number(e.target.value) || 5,
                          },
                        })
                      }
                      className="w-16 px-2 py-1 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg text-center font-mono font-bold"
                    />
                  </div>
                )}
              </div>

              {/* Event 4: Yêu cầu đổi trả RMA */}
              <div className="p-4 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/40 dark:bg-zinc-800/30 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h4 className="font-bold text-sm text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
                      🔄 {isVi ? 'Yêu Cầu Đổi Trả / RMA Mới' : 'Return & Warranty (RMA)'}
                    </h4>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                      {isVi
                        ? 'Cảnh báo khi khách gửi yêu cầu hoàn tiền, đổi size hoặc đổi hàng lỗi'
                        : 'Alert when customer submits return or warranty request'}
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={config.notifications.returnExchange}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        notifications: {
                          ...config.notifications,
                          returnExchange: e.target.checked,
                        },
                      })
                    }
                    className="w-4 h-4 accent-blue-600 rounded cursor-pointer mt-1"
                  />
                </div>
              </div>

              {/* Event 5: Đánh giá tiêu cực */}
              <div className="p-4 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/40 dark:bg-zinc-800/30 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h4 className="font-bold text-sm text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
                      ⭐ {isVi ? 'Đánh Giá Tiêu Cực (1 - 3 Sao)' : 'Negative Customer Reviews'}
                    </h4>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                      {isVi
                        ? 'Báo động khẩn để bộ phận Chăm Sóc Khách Hàng liên hệ xử lý ngay'
                        : 'Immediate notification for support to resolve customer issues'}
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={config.notifications.negativeReview}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        notifications: {
                          ...config.notifications,
                          negativeReview: e.target.checked,
                        },
                      })
                    }
                    className="w-4 h-4 accent-blue-600 rounded cursor-pointer mt-1"
                  />
                </div>
              </div>

              {/* Event 6: Cảnh báo bảo mật */}
              <div className="p-4 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/40 dark:bg-zinc-800/30 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h4 className="font-bold text-sm text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
                      🛡️{' '}
                      {isVi
                        ? 'Cảnh Báo Bảo Mật & Thao Tác Nhạy Cảm'
                        : 'Security & Sensitive Actions'}
                    </h4>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                      {isVi
                        ? 'Báo khi có đăng nhập admin từ IP lạ, xóa sản phẩm, hoặc đổi quyền hệ thống'
                        : 'Alert on unusual admin logins, deletion of records or permission changes'}
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={config.notifications.securityAlert}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        notifications: {
                          ...config.notifications,
                          securityAlert: e.target.checked,
                        },
                      })
                    }
                    className="w-4 h-4 accent-blue-600 rounded cursor-pointer mt-1"
                  />
                </div>
              </div>

              {/* Event 7: Báo cáo ngày tự động */}
              <div className="p-4 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/40 dark:bg-zinc-800/30 space-y-3 md:col-span-2">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h4 className="font-bold text-sm text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
                      📊{' '}
                      {isVi
                        ? 'Báo Cáo Tổng Kết Doanh Thu Tự Động Mỗi Tối'
                        : 'Daily Evening Financial Recap'}
                    </h4>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                      {isVi
                        ? 'Tự động tính toán doanh thu, số đơn, mẫu giày bán chạy nhất và bắn báo cáo vào giờ cố định'
                        : 'Auto dispatch daily revenue and order recap at specified evening time'}
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={config.notifications.dailyReport}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        notifications: {
                          ...config.notifications,
                          dailyReport: e.target.checked,
                        },
                      })
                    }
                    className="w-4 h-4 accent-blue-600 rounded cursor-pointer mt-1"
                  />
                </div>
                {config.notifications.dailyReport && (
                  <div className="pt-2 border-t border-zinc-200/60 dark:border-zinc-700/60 flex items-center justify-between text-xs">
                    <span className="text-zinc-500">
                      {isVi ? 'Giờ gửi báo cáo mỗi tối:' : 'Dispatch time:'}
                    </span>
                    <input
                      type="time"
                      value={config.notifications.dailyReportTime}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          notifications: {
                            ...config.notifications,
                            dailyReportTime: e.target.value,
                          },
                        })
                      }
                      className="px-3 py-1 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg font-mono font-bold text-xs"
                    />
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: TÙY BIẾN BÀN PHÍM ĐIỆN THOẠI (THÊM, SỬA, XÓA, BẬT/TẮT) */}
        {activeTab === 'keyboard' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white dark:bg-zinc-900 p-6 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
                    {isVi ? 'Quản Lý Bàn Phím Nhanh Telegram' : 'Manage Mobile Quick Buttons'}
                  </h2>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                    {isVi
                      ? 'Thêm, sửa, xóa hoặc bật/tắt các phím tắt xuất hiện trực tiếp dưới màn hình điện thoại'
                      : 'Add, edit, delete or toggle quick buttons displayed on Telegram app'}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleResetButtons}
                    className="px-3 py-1.5 rounded-xl border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 text-xs font-semibold hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center gap-1.5 transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    {isVi ? 'Mặc định' : 'Reset'}
                  </button>
                  <button
                    type="button"
                    onClick={handleOpenAddButton}
                    className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    {isVi ? 'Thêm Phím Mới' : 'Add Button'}
                  </button>
                </div>
              </div>

              {/* Danh sách các nút */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                {config.quickButtons.map((btn) => (
                  <div
                    key={btn.id}
                    className={`p-3.5 rounded-xl border transition-all flex items-center justify-between group ${
                      btn.enabled
                        ? 'bg-blue-50/50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-900/40 text-blue-950 dark:text-blue-100'
                        : 'bg-zinc-50/60 dark:bg-zinc-800/30 border-zinc-200/80 dark:border-zinc-800 text-zinc-500 opacity-60'
                    }`}
                  >
                    <div
                      className="cursor-pointer flex-1"
                      onClick={() => toggleQuickButton(btn.id)}
                    >
                      <span className="font-bold text-xs block">{btn.label}</span>
                      <span className="text-[11px] font-mono text-zinc-400 dark:text-zinc-500">
                        {btn.command}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 ml-2">
                      <button
                        type="button"
                        onClick={() => handleOpenEditButton(btn)}
                        className="p-1 text-zinc-400 hover:text-blue-600 dark:hover:text-blue-400 rounded-md hover:bg-white/60 dark:hover:bg-zinc-800 transition-colors"
                        title={isVi ? 'Chỉnh sửa' : 'Edit'}
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteButton(btn.id)}
                        className="p-1 text-zinc-400 hover:text-red-600 rounded-md hover:bg-white/60 dark:hover:bg-zinc-800 transition-colors"
                        title={isVi ? 'Xóa nút' : 'Delete'}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                      <div
                        onClick={() => toggleQuickButton(btn.id)}
                        className={`w-5 h-5 rounded-md flex items-center justify-center border cursor-pointer ml-1 ${
                          btn.enabled
                            ? 'bg-blue-600 border-blue-600 text-white'
                            : 'border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900'
                        }`}
                      >
                        {btn.enabled && <Check className="w-3.5 h-3.5" />}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Mobile Keyboard Mockup Live Preview */}
            <div className="lg:col-span-5 bg-gradient-to-b from-zinc-900 to-black p-6 rounded-2xl text-white shadow-xl flex flex-col justify-between border border-zinc-800">
              <div>
                <div className="flex items-center justify-between pb-4 border-b border-zinc-800">
                  <div className="flex items-center gap-2">
                    <Smartphone className="w-4 h-4 text-blue-400" />
                    <span className="font-bold text-xs">
                      {isVi ? 'Mô Phỏng Bàn Phím Telegram Thực Tế' : 'Live Phone Preview'}
                    </span>
                  </div>
                  <span className="text-[10px] font-mono text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded-full border border-emerald-800">
                    Online
                  </span>
                </div>

                {/* Khung chat mô phỏng */}
                <div className="space-y-3 py-6">
                  <div className="bg-zinc-800/80 rounded-xl p-3 text-xs border border-zinc-700/60 text-zinc-200">
                    <p className="font-bold text-blue-400 mb-1">🤖 @TOANSTORE_BOT</p>
                    <p>
                      Chào Sếp! Em là Trợ Lý Điều Hành TOAN STORE. Bấm các nút tắt bên dưới để tra
                      cứu tức thì:
                    </p>
                  </div>
                </div>
              </div>

              {/* Bàn phím động hiển thị các nút đang enabled */}
              <div className="bg-zinc-800/90 p-3 rounded-xl border border-zinc-700/80 space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  {config.quickButtons
                    .filter((b) => b.enabled)
                    .slice(0, 8)
                    .map((btn) => (
                      <div
                        key={btn.id}
                        className="py-2.5 px-3 bg-zinc-700/90 hover:bg-zinc-600 rounded-lg text-center text-xs font-semibold text-zinc-100 shadow-xs border border-zinc-600/50 truncate"
                      >
                        {btn.label}
                      </div>
                    ))}
                </div>
                <div className="text-[10px] text-zinc-400 text-center pt-1 font-mono">
                  {isVi
                    ? `Hiển thị ${config.quickButtons.filter((b) => b.enabled).length} phím trên màn hình`
                    : `Displaying ${config.quickButtons.filter((b) => b.enabled).length} buttons`}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: CHẨN ĐOÁN & KIỂM THỬ */}
        {activeTab === 'diagnostics' && (
          <div className="bg-white dark:bg-zinc-900 p-6 sm:p-8 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 shadow-xs space-y-6">
            <div>
              <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
                {isVi ? 'Công Cụ Chẩn Đoán & Kiểm Thử Trực Tiếp' : 'Diagnostics & Live Testing'}
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                {isVi
                  ? 'Kiểm tra đường truyền Telegram API, gửi tin nhắn mẫu tới điện thoại và đồng bộ bộ lệnh điều hành'
                  : 'Ping telegram server, send mock notifications and sync bot commands'}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Test 1: Ping */}
              <div className="p-5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/40 dark:bg-zinc-800/30 space-y-4 flex flex-col justify-between">
                <div>
                  <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-3">
                    <Zap className="w-5 h-5" />
                  </div>
                  <h4 className="font-bold text-sm text-zinc-900 dark:text-zinc-100">
                    {isVi ? '1. Kiểm Tra Kết Nối & Ping' : 'Ping & Handshake'}
                  </h4>
                  <p className="text-xs text-zinc-500 mt-1">
                    {isVi
                      ? 'Kiểm tra Bot Token hợp lệ và bắn tín hiệu Ping test trực tiếp về điện thoại Telegram'
                      : 'Verify token validity and dispatch live Ping alert to Telegram'}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={testing}
                  onClick={() => handleDiagnosticAction('ping')}
                  className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold transition-colors disabled:opacity-50"
                >
                  {testing
                    ? isVi
                      ? 'Đang kiểm tra & ping...'
                      : 'Testing...'
                    : isVi
                      ? 'Kiểm Tra & Bắn Ping'
                      : 'Ping Now'}
                </button>
              </div>

              {/* Test 2: Gửi Tin Test */}
              <div className="p-5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/40 dark:bg-zinc-800/30 space-y-4 flex flex-col justify-between">
                <div>
                  <div className="w-9 h-9 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center mb-3">
                    <Send className="w-5 h-5" />
                  </div>
                  <h4 className="font-bold text-sm text-zinc-900 dark:text-zinc-100">
                    {isVi ? '2. Gửi Tin Nhắn Mẫu' : 'Send Test Notification'}
                  </h4>
                  <p className="text-xs text-zinc-500 mt-1">
                    {isVi
                      ? 'Bắn tin nhắn mẫu kiểm thử tới toàn bộ Chat ID quản trị viên & nhân viên'
                      : 'Dispatch mock alert to all authorized Chat IDs'}
                  </p>
                  <div
                    className="mt-2 text-[11px] font-mono px-2 py-1 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 truncate"
                    title={config.authorizedChatIds.join(', ')}
                  >
                    🎯 {isVi ? 'ID nhận:' : 'Target:'}{' '}
                    {config.authorizedChatIds.length > 0
                      ? config.authorizedChatIds.join(', ')
                      : isVi
                        ? 'Nhân viên đang đăng nhập'
                        : 'Active staff'}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={testing}
                  onClick={() => handleDiagnosticAction('send_test')}
                  className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold transition-colors disabled:opacity-50"
                >
                  {testing
                    ? isVi
                      ? 'Đang gửi...'
                      : 'Sending...'
                    : isVi
                      ? 'Gửi Tin Test'
                      : 'Send Test Message'}
                </button>
              </div>

              {/* Test 3: Đồng bộ Menu */}
              <div className="p-5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/40 dark:bg-zinc-800/30 space-y-4 flex flex-col justify-between">
                <div>
                  <div className="w-9 h-9 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center mb-3">
                    <Layers className="w-5 h-5" />
                  </div>
                  <h4 className="font-bold text-sm text-zinc-900 dark:text-zinc-100">
                    {isVi ? '3. Đồng Bộ Nút [Menu] Lệnh' : 'Sync Commands to Telegram'}
                  </h4>
                  <p className="text-xs text-zinc-500 mt-1">
                    {isVi
                      ? 'Cập nhật 10 lệnh điều hành chính thức lên nút [Menu] của Telegram'
                      : 'Register 10 commands via setMyCommands'}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={testing}
                  onClick={() => handleDiagnosticAction('sync_commands')}
                  className="w-full py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-semibold transition-colors disabled:opacity-50"
                >
                  {testing
                    ? isVi
                      ? 'Đang đồng bộ...'
                      : 'Syncing...'
                    : isVi
                      ? 'Đồng Bộ Lệnh'
                      : 'Sync Commands'}
                </button>
              </div>
            </div>

            {/* Hộp kiểm tra nhanh gửi tin trực tiếp tới 1 Chat ID */}
            <div className="p-4 rounded-xl border border-blue-200/80 dark:border-blue-900/50 bg-blue-50/40 dark:bg-blue-950/20 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center flex-shrink-0">
                  <Send className="w-4 h-4" />
                </div>
                <div>
                  <h5 className="font-bold text-xs text-zinc-900 dark:text-zinc-100">
                    {isVi
                      ? '⚡ Bắn Tin Nhắn Thử Nghiệm Tới 1 Chat ID Bất Kỳ'
                      : '⚡ Quick Test to Specific Chat ID'}
                  </h5>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    {isVi
                      ? 'Nhập ID cá nhân để nhận tin nhắn kiểm tra tức thì về điện thoại mà không cần lưu cấu hình'
                      : 'Test single ID instantly without saving'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  placeholder="VD: 1360461317"
                  value={quickDiagChatId}
                  onChange={(e) => setQuickDiagChatId(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && quickDiagChatId.trim()) {
                      e.preventDefault();
                      handleTestSingleChatId(quickDiagChatId.trim());
                    }
                  }}
                  className="w-44 px-3 py-1.5 text-xs font-mono rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
                <button
                  type="button"
                  disabled={!quickDiagChatId.trim() || testingChatId === quickDiagChatId.trim()}
                  onClick={() => handleTestSingleChatId(quickDiagChatId.trim())}
                  className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold whitespace-nowrap transition-colors disabled:opacity-50"
                >
                  {testingChatId === quickDiagChatId.trim()
                    ? isVi
                      ? 'Đang bắn...'
                      : 'Sending...'
                    : isVi
                      ? 'Bắn Thử Ngay'
                      : 'Test Now'}
                </button>
              </div>
            </div>

            {/* Profile Bot sau khi Ping */}
            {botStatus && (
              <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/50 text-emerald-800 dark:text-emerald-200 text-xs font-mono">
                <b>Bot Profile:</b> @{botStatus.username} | Name: {botStatus.first_name} | ID:{' '}
                {botStatus.id} | Can Join Groups: {String(botStatus.can_join_groups)}
              </div>
            )}

            {/* Bảng Log Phản Hồi Thời Gian Thực */}
            {diagHistory.length > 0 && (
              <div className="space-y-2 pt-2">
                <h4 className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                  {isVi ? 'Lịch Sử Kết Quả Kiểm Thử Vừa Thực Hiện:' : 'Live Test Execution Log:'}
                </h4>
                <div className="max-h-56 overflow-y-auto space-y-1.5 p-3 rounded-xl bg-zinc-900 text-zinc-200 font-mono text-xs border border-zinc-800">
                  {diagHistory.map((item) => (
                    <div key={item.id} className="flex items-start gap-2 leading-relaxed">
                      <span className="text-zinc-500 text-[11px] flex-shrink-0">[{item.time}]</span>
                      <span
                        className={`px-1.5 py-0.2 rounded text-[10px] font-bold uppercase ${
                          item.status === 'success'
                            ? 'bg-emerald-500/20 text-emerald-400'
                            : 'bg-red-500/20 text-red-400'
                        }`}
                      >
                        {item.status}
                      </span>
                      <span className="font-semibold text-zinc-300">{item.action}:</span>
                      <span className="text-zinc-400">{item.message}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 5: NHẬT KÝ THAO TÁC (AUDIT LOGS) */}
        {activeTab === 'logs' && (
          <div className="bg-white dark:bg-zinc-900 p-6 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                  <Activity className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  {isVi ? 'Nhật Ký Thao Tác Cấu Hình Telegram' : 'Telegram Action Audit Logs'}
                </h2>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                  {isVi
                    ? 'Lịch sử ghi vết toàn bộ hành vi thay đổi Token, Chat ID, công tắc thông báo của quản trị viên'
                    : 'History of all administrative changes made to Telegram configuration'}
                </p>
              </div>
              <button
                type="button"
                onClick={fetchAuditLogs}
                disabled={loadingLogs}
                className="px-3.5 py-1.5 rounded-xl border border-zinc-200 dark:border-zinc-700 text-xs font-semibold hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center gap-1.5 transition-colors"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingLogs ? 'animate-spin' : ''}`} />
                {isVi ? 'Làm mới' : 'Refresh'}
              </button>
            </div>

            {loadingLogs ? (
              <div className="p-8 text-center text-xs text-zinc-400 flex items-center justify-center gap-2">
                <RefreshCw className="w-4 h-4 animate-spin text-blue-600" />
                {isVi ? 'Đang tải nhật ký thao tác...' : 'Loading audit logs...'}
              </div>
            ) : auditLogs.length === 0 ? (
              <div className="p-8 text-center text-xs text-zinc-400 border border-dashed border-zinc-200 dark:border-zinc-800 rounded-xl">
                {isVi
                  ? 'Chưa có nhật ký thao tác nào được ghi nhận.'
                  : 'No audit logs recorded yet.'}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead>
                    <tr className="border-b border-zinc-200 dark:border-zinc-800 text-zinc-400 font-semibold">
                      <th className="py-2.5 px-3">{isVi ? 'Thời Gian' : 'Timestamp'}</th>
                      <th className="py-2.5 px-3">{isVi ? 'Quản Trị Viên' : 'Admin'}</th>
                      <th className="py-2.5 px-3">{isVi ? 'Hành Động' : 'Action'}</th>
                      <th className="py-2.5 px-3">{isVi ? 'Địa Chỉ IP' : 'IP Address'}</th>
                      <th className="py-2.5 px-3">{isVi ? 'Chi Tiết Cấu Hình' : 'Details'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/60 font-mono">
                    {auditLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-zinc-50/60 dark:hover:bg-zinc-800/30">
                        <td className="py-2.5 px-3 whitespace-nowrap text-zinc-500 font-sans">
                          {new Date(log.createdAt).toLocaleString('vi-VN')}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap font-sans font-medium text-zinc-800 dark:text-zinc-200">
                          {log.adminFullName || log.adminEmail || 'Admin User'}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400">
                            {log.action}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap text-zinc-500">
                          {log.ipAddress || '127.0.0.1'}
                        </td>
                        <td className="py-2.5 px-3 text-[11px] text-zinc-600 dark:text-zinc-400 max-w-xs truncate">
                          {typeof log.newValues === 'object'
                            ? JSON.stringify(log.newValues)
                            : String(log.newValues || '-')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* MODAL THÊM / SỬA NÚT BÀN PHÍM */}
        {isButtonModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
            <div className="bg-white dark:bg-zinc-900 max-w-md w-full rounded-2xl border border-zinc-200 dark:border-zinc-800 p-6 shadow-2xl space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-zinc-100 dark:border-zinc-800">
                <h3 className="font-bold text-base text-zinc-900 dark:text-zinc-100">
                  {editingButton
                    ? isVi
                      ? 'Chỉnh Sửa Nút Bàn Phím'
                      : 'Edit Button'
                    : isVi
                      ? 'Thêm Nút Bàn Phím Mới'
                      : 'Add New Button'}
                </h3>
                <button
                  type="button"
                  onClick={() => setIsButtonModalOpen(false)}
                  className="p-1 rounded-lg text-zinc-400 hover:text-zinc-600 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                >
                  <XCircle className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300 block mb-1">
                    {isVi ? 'Tên hiển thị trên nút (kèm Emoji):' : 'Button Label:'}
                  </label>
                  <input
                    type="text"
                    placeholder="VD: 💰 Doanh Thu Hôm Nay"
                    value={btnLabel}
                    onChange={(e) => setBtnLabel(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-medium focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300 block mb-1">
                    {isVi ? 'Câu lệnh Telegram thực thi:' : 'Telegram Command:'}
                  </label>
                  <input
                    type="text"
                    placeholder="VD: /baocao hoặc /kho"
                    value={btnCommand}
                    onChange={(e) => setBtnCommand(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-mono focus:ring-2 focus:ring-blue-500/20"
                  />
                  <p className="text-[11px] text-zinc-400 mt-1">
                    {isVi
                      ? 'Khi người dùng bấm vào nút này trên điện thoại, Telegram sẽ tự động gửi lệnh tương ứng.'
                      : 'This command will be sent automatically when button is tapped.'}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-zinc-100 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => setIsButtonModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 text-xs font-semibold hover:bg-zinc-100 dark:hover:bg-zinc-800"
                >
                  {isVi ? 'Hủy' : 'Cancel'}
                </button>
                <button
                  type="button"
                  onClick={handleSaveButtonModal}
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-sm"
                >
                  {editingButton ? (isVi ? 'Cập Nhật' : 'Update') : isVi ? 'Thêm Nút' : 'Add'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
