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

export default function TelegramAdminPage() {
  const { language } = useLanguage();
  const isVi = language === 'vi';

  const [activeTab, setActiveTab] = useState<
    'connection' | 'notifications' | 'keyboard' | 'diagnostics'
  >('connection');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [showToken, setShowToken] = useState(false);
  const [newToken, setNewToken] = useState('');
  const [newChatId, setNewChatId] = useState('');
  const [botStatus, setBotStatus] = useState<any>(null);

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
    quickButtons: [],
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
        setConfig(data.data);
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
        setConfig(data.data);
        setNewToken('');
        toast.success(
          isVi ? 'Đã lưu cấu hình Telegram thành công!' : 'Saved Telegram settings successfully!'
        );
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

  const handleAddChatId = () => {
    const trimmed = newChatId.trim();
    if (!trimmed) return;
    if (config.authorizedChatIds.includes(trimmed)) {
      toast.error(isVi ? 'Chat ID này đã tồn tại trong danh sách' : 'Chat ID already exists');
      return;
    }
    setConfig({
      ...config,
      authorizedChatIds: [...config.authorizedChatIds, trimmed],
    });
    setNewChatId('');
    toast.success(
      isVi ? 'Đã thêm Chat ID. Nhớ bấm Lưu thay đổi.' : 'Chat ID added. Click Save to apply.'
    );
  };

  const handleRemoveChatId = (idToRemove: string) => {
    setConfig({
      ...config,
      authorizedChatIds: config.authorizedChatIds.filter((id) => id !== idToRemove),
    });
  };

  const toggleQuickButton = (buttonId: string) => {
    setConfig({
      ...config,
      quickButtons: config.quickButtons.map((b) =>
        b.id === buttonId ? { ...b, enabled: !b.enabled } : b
      ),
    });
  };

  const handleDiagnosticAction = async (action: 'ping' | 'send_test' | 'sync_commands') => {
    try {
      setTesting(true);
      const res = await fetch('/api/admin/telegram/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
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
        if (action === 'ping') {
          setBotStatus(data.data?.bot);
          toast.success(
            data.data?.message || data.message || (isVi ? 'Kết nối Bot thành công!' : 'Connected!')
          );
        } else {
          toast.success(
            data.data?.message ||
              data.message ||
              (isVi ? 'Thao tác thành công!' : 'Action completed!')
          );
        }
      } else {
        toast.error(
          data.message || data.error || (isVi ? 'Thao tác thất bại' : 'Operation failed')
        );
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
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-zinc-900 p-6 rounded-3xl border border-zinc-100 dark:border-zinc-800 shadow-xs">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-blue-500/10 text-blue-500 flex items-center justify-center">
              <Send className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-black text-zinc-900 dark:text-zinc-100 tracking-tight">
                  {isVi ? 'Quản Trị Telegram Bot' : 'Telegram Bot Hub'}
                </h1>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${config.enabled ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' : 'bg-zinc-500/10 text-zinc-500'}`}
                >
                  {config.enabled
                    ? isVi
                      ? 'Đang Hoạt Động'
                      : 'Active'
                    : isVi
                      ? 'Đang Tắt'
                      : 'Disabled'}
                </span>
              </div>
              <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
                {isVi
                  ? 'Trung tâm điều hành doanh nghiệp bỏ túi & Tùy biến thông báo 47+ phân hệ nghiệp vụ'
                  : 'Pocket operations command center & Event notifications manager'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={fetchConfig}
              disabled={loading || saving}
              className="px-4 py-2.5 rounded-2xl border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800/60 font-semibold text-sm transition-colors flex items-center gap-2"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              {isVi ? 'Tải lại' : 'Reload'}
            </button>
            <button
              onClick={handleSave}
              disabled={saving || loading}
              className="px-6 py-2.5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-md shadow-blue-500/20 hover:shadow-lg transition-all flex items-center gap-2"
            >
              <Save className="w-4 h-4" />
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

        {/* Navigation Tabs */}
        <div className="flex gap-2 overflow-x-auto pb-1">
          {[
            {
              id: 'connection',
              label: isVi ? 'Kết Nối & Phân Quyền' : 'Connection & Auth',
              icon: Key,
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
            },
            {
              id: 'diagnostics',
              label: isVi ? 'Chẩn Đoán & Kiểm Thử' : 'Diagnostics',
              icon: Radio,
            },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-2.5 px-5 py-3 rounded-2xl font-bold text-sm transition-all whitespace-nowrap ${
                  active
                    ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 shadow-sm'
                    : 'bg-white dark:bg-zinc-900/60 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 border border-zinc-100 dark:border-zinc-800/80'
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* TAB 1: KẾT NỐI & PHÂN QUYỀN */}
        {activeTab === 'connection' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              {/* Master Switch & Token */}
              <div className="bg-white dark:bg-zinc-900 p-6 rounded-3xl border border-zinc-100 dark:border-zinc-800 shadow-xs space-y-6">
                <div className="flex items-center justify-between pb-4 border-b border-zinc-100 dark:border-zinc-800">
                  <div>
                    <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
                      {isVi ? 'Trạng Thái Hoạt Động Bot' : 'Bot Engine Status'}
                    </h2>
                    <p className="text-sm text-zinc-500 dark:text-zinc-400">
                      {isVi
                        ? 'Bật hoặc tắt khả năng gửi thông báo và phản hồi của Bot'
                        : 'Master switch for telegram services'}
                    </p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={config.enabled}
                      onChange={(e) => setConfig({ ...config, enabled: e.target.checked })}
                      className="sr-only peer"
                    />
                    <div className="w-14 h-7 bg-zinc-200 peer-focus:outline-none rounded-full peer dark:bg-zinc-800 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[4px] after:bg-white after:border-zinc-300 after:border after:rounded-full after:h-6 after:w-6 after:transition-all dark:border-zinc-600 peer-checked:bg-blue-600"></div>
                  </label>
                </div>

                {/* Token Configuration */}
                <div className="space-y-2">
                  <label className="text-sm font-bold text-zinc-800 dark:text-zinc-200 flex items-center justify-between">
                    <span>{isVi ? 'Telegram Bot Token' : 'Bot Token'}</span>
                    <span className="text-xs font-normal text-zinc-400">
                      {config.hasToken
                        ? isVi
                          ? 'Đang sử dụng: ' + config.botTokenMasked
                          : 'Current: ' + config.botTokenMasked
                        : isVi
                          ? 'Chưa cấu hình'
                          : 'Not set'}
                    </span>
                  </label>
                  <div className="relative">
                    <input
                      type={showToken ? 'text' : 'password'}
                      placeholder={
                        config.hasToken
                          ? isVi
                            ? 'Nhập token mới nếu muốn đổi (bỏ trống để giữ cũ)'
                            : 'Enter new token to replace (leave blank to keep)'
                          : 'VD: 8751069753:AA...'
                      }
                      value={newToken}
                      onChange={(e) => setNewToken(e.target.value)}
                      className="w-full px-4 py-3 bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200 dark:border-zinc-700/60 rounded-2xl text-sm text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 pr-12 font-mono"
                    />
                    <button
                      type="button"
                      onClick={() => setShowToken(!showToken)}
                      className="absolute right-3.5 top-3 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200"
                    >
                      {showToken ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    {isVi
                      ? 'Lấy token từ @BotFather trên Telegram. Token được mã hóa an toàn trên hệ thống.'
                      : 'Obtain token from @BotFather. Securely stored in database.'}
                  </p>
                </div>

                {/* Authorized Chat IDs */}
                <div className="space-y-3 pt-4 border-t border-zinc-100 dark:border-zinc-800">
                  <label className="text-sm font-bold text-zinc-800 dark:text-zinc-200">
                    {isVi
                      ? 'Danh Sách Chat ID Được Ủy Quyền (Admin / Quản Lý)'
                      : 'Authorized Admin Chat IDs'}
                  </label>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    {isVi
                      ? 'Chỉ những Chat ID trong danh sách này mới có quyền tương tác với bot và nhận các cảnh báo khẩn cấp.'
                      : 'Only users with these Chat IDs can operate the bot and receive secure alerts.'}
                  </p>

                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder={isVi ? 'Nhập Chat ID mới (VD: 1360461317)' : 'Enter new Chat ID'}
                      value={newChatId}
                      onChange={(e) => setNewChatId(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleAddChatId()}
                      className="flex-1 px-4 py-2.5 bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200 dark:border-zinc-700/60 rounded-2xl text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    />
                    <button
                      type="button"
                      onClick={handleAddChatId}
                      className="px-5 py-2.5 bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-zinc-200 text-white dark:text-zinc-900 rounded-2xl font-bold text-sm flex items-center gap-1.5 transition-colors"
                    >
                      <Plus className="w-4 h-4" />
                      {isVi ? 'Thêm' : 'Add'}
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-2 pt-2">
                    {config.authorizedChatIds.map((id) => (
                      <span
                        key={id}
                        className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900/50 text-blue-700 dark:text-blue-300 rounded-xl text-xs font-mono font-bold"
                      >
                        <Shield className="w-3.5 h-3.5 text-blue-500" />
                        {id}
                        {config.authorizedChatIds.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveChatId(id)}
                            className="hover:text-red-500 ml-1 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Guide Card */}
            <div className="bg-gradient-to-br from-blue-50/50 to-indigo-50/30 dark:from-zinc-900 dark:to-zinc-900/60 p-6 rounded-3xl border border-blue-100/80 dark:border-zinc-800 space-y-4">
              <div className="w-10 h-10 rounded-2xl bg-blue-600 text-white flex items-center justify-center font-bold">
                <HelpCircle className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-zinc-900 dark:text-zinc-100">
                {isVi ? 'Cách lấy Chat ID Telegram' : 'How to find your Chat ID'}
              </h3>
              <ol className="text-xs text-zinc-600 dark:text-zinc-400 space-y-2.5 list-decimal pl-4 leading-relaxed">
                <li>
                  {isVi ? 'Mở Telegram và tìm kiếm bot: ' : 'Search for bot on Telegram: '}
                  <code className="font-mono bg-white dark:bg-zinc-800 px-1.5 py-0.5 rounded text-blue-600 font-bold">
                    @userinfobot
                  </code>
                </li>
                <li>
                  {isVi
                    ? 'Bấm Start, bot sẽ trả lời dãy số ID của bạn (VD: 1360461317).'
                    : 'Press Start, it will reply with your numeric ID.'}
                </li>
                <li>
                  {isVi
                    ? 'Dán mã số đó vào ô bên cạnh rồi bấm Thêm và Lưu Cấu Hình.'
                    : 'Paste the ID here and save changes.'}
                </li>
              </ol>
            </div>
          </div>
        )}

        {/* TAB 2: TRUNG TÂM CẢNH BÁO */}
        {activeTab === 'notifications' && (
          <div className="bg-white dark:bg-zinc-900 p-6 sm:p-8 rounded-3xl border border-zinc-100 dark:border-zinc-800 shadow-xs space-y-6">
            <div>
              <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
                {isVi ? 'Tùy Chỉnh Sự Kiện Bắn Thông Báo Tự Động' : 'Automated Event Notifications'}
              </h2>
              <p className="text-sm text-zinc-500 dark:text-zinc-400">
                {isVi
                  ? 'Bật hoặc tắt từng loại thông báo bạn muốn nhận trên điện thoại khi có sự kiện phát sinh'
                  : 'Toggle event notification streams dispatched to your phone'}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* 1. Đơn hàng mới */}
              <div className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-800/30 flex flex-col justify-between gap-4">
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="font-bold text-sm text-zinc-900 dark:text-zinc-100">
                      🛍️ {isVi ? 'Đơn Hàng Mới Phát Sinh' : 'New Order Placement'}
                    </h4>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                      {isVi
                        ? 'Báo ngay khi khách vừa đặt hàng thành công trên website'
                        : 'Alert on new customer checkout'}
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
                    className="w-5 h-5 accent-blue-600 rounded cursor-pointer"
                  />
                </div>
                {config.notifications.newOrder && (
                  <div className="pt-2 border-t border-zinc-200/60 dark:border-zinc-700/50 flex items-center justify-between text-xs">
                    <span className="text-zinc-500">
                      {isVi ? 'Chỉ báo đơn có giá trị từ:' : 'Min order value:'}
                    </span>
                    <div className="flex items-center gap-1 font-mono font-bold">
                      <input
                        type="number"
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
                        className="w-28 px-2 py-1 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg text-right text-xs"
                      />
                      <span>₫</span>
                    </div>
                  </div>
                )}
              </div>

              {/* 2. Tiền về tài khoản */}
              <div className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-800/30 flex items-start justify-between">
                <div>
                  <h4 className="font-bold text-sm text-zinc-900 dark:text-zinc-100">
                    💰 {isVi ? 'Ting Ting! Thanh Toán Thành Công' : 'Payment Received'}
                  </h4>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                    {isVi
                      ? 'Báo khi có chuyển khoản SePay / VNPay / MoMo thành công'
                      : 'Alert when payment is confirmed'}
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={config.notifications.paymentReceived}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      notifications: { ...config.notifications, paymentReceived: e.target.checked },
                    })
                  }
                  className="w-5 h-5 accent-blue-600 rounded cursor-pointer"
                />
              </div>

              {/* 3. Cảnh báo kho thấp */}
              <div className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-800/30 flex flex-col justify-between gap-4">
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="font-bold text-sm text-zinc-900 dark:text-zinc-100">
                      📦 {isVi ? 'Cảnh Báo Tồn Kho Thấp' : 'Low Stock Warning'}
                    </h4>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                      {isVi
                        ? 'Báo động khi số lượng tồn của một size giày giảm dưới ngưỡng'
                        : 'Alert when SKU stock falls below threshold'}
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
                    className="w-5 h-5 accent-blue-600 rounded cursor-pointer"
                  />
                </div>
                {config.notifications.lowStock && (
                  <div className="pt-2 border-t border-zinc-200/60 dark:border-zinc-700/50 flex items-center justify-between text-xs">
                    <span className="text-zinc-500">
                      {isVi ? 'Báo động khi tồn dưới:' : 'Trigger below:'}
                    </span>
                    <div className="flex items-center gap-1 font-mono font-bold">
                      <input
                        type="number"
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
                        className="w-16 px-2 py-1 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg text-center text-xs"
                      />
                      <span>{isVi ? 'đôi' : 'pairs'}</span>
                    </div>
                  </div>
                )}
              </div>

              {/* 4. Yêu cầu Đổi trả RMA */}
              <div className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-800/30 flex items-start justify-between">
                <div>
                  <h4 className="font-bold text-sm text-zinc-900 dark:text-zinc-100">
                    🔄 {isVi ? 'Yêu Cầu Đổi Trả / Hoàn Tiền' : 'Return & RMA Requests'}
                  </h4>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                    {isVi
                      ? 'Báo ngay khi khách gửi yêu cầu đổi size hoặc trả hàng'
                      : 'Alert when customer submits RMA ticket'}
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={config.notifications.returnExchange}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      notifications: { ...config.notifications, returnExchange: e.target.checked },
                    })
                  }
                  className="w-5 h-5 accent-blue-600 rounded cursor-pointer"
                />
              </div>

              {/* 5. Đánh giá xấu */}
              <div className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-800/30 flex items-start justify-between">
                <div>
                  <h4 className="font-bold text-sm text-zinc-900 dark:text-zinc-100">
                    ⭐ {isVi ? 'Đánh Giá Tiêu Cực (1-3 Sao)' : 'Low Rating Alert'}
                  </h4>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                    {isVi
                      ? 'Báo khẩn để đội CSKH gọi điện hỗ trợ xử lý ngay'
                      : 'Notify support team for damage control'}
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={config.notifications.negativeReview}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      notifications: { ...config.notifications, negativeReview: e.target.checked },
                    })
                  }
                  className="w-5 h-5 accent-blue-600 rounded cursor-pointer"
                />
              </div>

              {/* 6. Cảnh báo bảo mật */}
              <div className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-800/30 flex items-start justify-between">
                <div>
                  <h4 className="font-bold text-sm text-zinc-900 dark:text-zinc-100">
                    🛡️ {isVi ? 'Cảnh Báo Bảo Mật & Đăng Nhập' : 'Security Audit Alerts'}
                  </h4>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                    {isVi
                      ? 'Báo khi đăng nhập sai nhiều lần hoặc thao tác xóa dữ liệu'
                      : 'Alert on sensitive admin actions & login anomalies'}
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={config.notifications.securityAlert}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      notifications: { ...config.notifications, securityAlert: e.target.checked },
                    })
                  }
                  className="w-5 h-5 accent-blue-600 rounded cursor-pointer"
                />
              </div>

              {/* 7. Báo cáo doanh thu ngày */}
              <div className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-800/30 flex flex-col justify-between gap-4 md:col-span-2">
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="font-bold text-sm text-zinc-900 dark:text-zinc-100">
                      📊{' '}
                      {isVi
                        ? 'Báo Cáo Tổng Kết Doanh Thu Tự Động Mỗi Tối'
                        : 'Daily Evening Financial Recap'}
                    </h4>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                      {isVi
                        ? 'Tự động tính toán doanh thu, số đơn, lợi nhuận và gửi tổng kết vào giờ cố định'
                        : 'Auto compile and send daily revenue summary'}
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={config.notifications.dailyReport}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        notifications: { ...config.notifications, dailyReport: e.target.checked },
                      })
                    }
                    className="w-5 h-5 accent-blue-600 rounded cursor-pointer"
                  />
                </div>
                {config.notifications.dailyReport && (
                  <div className="pt-2 border-t border-zinc-200/60 dark:border-zinc-700/50 flex items-center justify-between text-xs">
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

        {/* TAB 3: TÙY BIẾN BÀN PHÍM ĐIỆN THOẠI */}
        {activeTab === 'keyboard' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Pickers */}
            <div className="lg:col-span-7 bg-white dark:bg-zinc-900 p-6 rounded-3xl border border-zinc-100 dark:border-zinc-800 shadow-xs space-y-4">
              <div>
                <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
                  {isVi
                    ? 'Chọn Phím Tắt Xuất Hiện Dưới Bàn Phím ĐT'
                    : 'Select Mobile Quick Buttons'}
                </h2>
                <p className="text-sm text-zinc-500 dark:text-zinc-400">
                  {isVi
                    ? 'Tick chọn các nút bạn thường dùng nhất (khuyến nghị chọn 6 đến 8 nút để vừa vặn màn hình)'
                    : 'Choose which buttons show up on the phone screen (recommend 6-8 buttons)'}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                {config.quickButtons.map((btn) => (
                  <div
                    key={btn.id}
                    onClick={() => toggleQuickButton(btn.id)}
                    className={`p-4 rounded-2xl border transition-all cursor-pointer flex items-center justify-between ${
                      btn.enabled
                        ? 'bg-blue-50/60 dark:bg-blue-950/20 border-blue-200 dark:border-blue-900/50 text-blue-900 dark:text-blue-100'
                        : 'bg-zinc-50/50 dark:bg-zinc-800/30 border-zinc-200/80 dark:border-zinc-800 text-zinc-500 opacity-60'
                    }`}
                  >
                    <div>
                      <span className="font-bold text-sm block">{btn.label}</span>
                      <span className="text-xs font-mono text-zinc-400">{btn.command}</span>
                    </div>
                    <div
                      className={`w-6 h-6 rounded-lg flex items-center justify-center border ${btn.enabled ? 'bg-blue-600 border-blue-600 text-white' : 'border-zinc-300 dark:border-zinc-700'}`}
                    >
                      {btn.enabled && <Check className="w-4 h-4" />}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Mobile Keyboard Mockup Preview */}
            <div className="lg:col-span-5 bg-gradient-to-b from-zinc-900 to-black p-6 rounded-3xl text-white shadow-xl flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between pb-4 border-b border-zinc-800">
                  <div className="flex items-center gap-2">
                    <Smartphone className="w-5 h-5 text-blue-400" />
                    <span className="font-bold text-sm">
                      {isVi ? 'Mô Phỏng Màn Hình Telegram' : 'Live Phone Preview'}
                    </span>
                  </div>
                  <span className="text-xs bg-blue-500/20 text-blue-300 px-2 py-0.5 rounded-full font-bold">
                    {config.quickButtons.filter((b) => b.enabled).length}{' '}
                    {isVi ? 'nút bật' : 'active'}
                  </span>
                </div>

                <div className="mt-6 bg-zinc-800/60 p-4 rounded-2xl border border-zinc-700/60 space-y-2">
                  <div className="text-xs text-zinc-400 font-medium">@TOANSTORE_BOT:</div>
                  <div className="text-xs text-zinc-200 bg-zinc-700/40 p-3 rounded-xl">
                    👋 Xin chào Đặng Thanh Toàn! Bàn phím điều hành chạm gửi tức thì đã sẵn sàng:
                  </div>
                </div>
              </div>

              {/* Dynamic Keyboard Buttons Mockup */}
              <div className="mt-8 space-y-2 bg-zinc-800/80 p-3 rounded-2xl border border-zinc-700/80">
                <div className="text-[10px] text-zinc-400 uppercase tracking-wider text-center font-bold mb-1">
                  [ {isVi ? 'Bàn Phím Nút Bấm Chạm Gửi Nhanh' : 'Reply Keyboard Mockup'} ]
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {config.quickButtons
                    .filter((b) => b.enabled)
                    .map((btn) => (
                      <div
                        key={btn.id}
                        className="bg-zinc-700/80 hover:bg-zinc-600 text-zinc-100 text-xs font-bold py-2.5 px-3 rounded-xl text-center shadow-xs truncate cursor-pointer transition-colors"
                      >
                        {btn.label}
                      </div>
                    ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: CHẨN ĐOÁN & KIỂM THỬ */}
        {activeTab === 'diagnostics' && (
          <div className="bg-white dark:bg-zinc-900 p-6 sm:p-8 rounded-3xl border border-zinc-100 dark:border-zinc-800 shadow-xs space-y-6">
            <div>
              <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
                {isVi ? 'Công Cụ Chẩn Đoán & Kiểm Thử Trực Tiếp' : 'Diagnostics & Live Testing'}
              </h2>
              <p className="text-sm text-zinc-500 dark:text-zinc-400">
                {isVi
                  ? 'Kiểm tra đường truyền, bắn tin nhắn test tới điện thoại và đồng bộ bộ lệnh điều hành mới'
                  : 'Ping telegram server, send mock notifications and sync bot commands'}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Test 1: Ping */}
              <div className="p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-800/30 space-y-4 flex flex-col justify-between">
                <div>
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center mb-3">
                    <Zap className="w-5 h-5" />
                  </div>
                  <h4 className="font-bold text-zinc-900 dark:text-zinc-100">
                    {isVi ? '1. Kiểm Tra Kết Nối Bot' : 'Ping Telegram API'}
                  </h4>
                  <p className="text-xs text-zinc-500 mt-1">
                    {isVi
                      ? 'Kiểm tra xem Token có hợp lệ và bot có đang online không'
                      : 'Check token validity and getMe response'}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={testing}
                  onClick={() => handleDiagnosticAction('ping')}
                  className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-colors"
                >
                  {testing
                    ? isVi
                      ? 'Đang kiểm tra...'
                      : 'Testing...'
                    : isVi
                      ? 'Kiểm Tra Ngay'
                      : 'Run Ping'}
                </button>
              </div>

              {/* Test 2: Send Test Message */}
              <div className="p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-800/30 space-y-4 flex flex-col justify-between">
                <div>
                  <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center mb-3">
                    <Send className="w-5 h-5" />
                  </div>
                  <h4 className="font-bold text-zinc-900 dark:text-zinc-100">
                    {isVi ? '2. Gửi Tin Nhắn Mẫu' : 'Send Test Notification'}
                  </h4>
                  <p className="text-xs text-zinc-500 mt-1">
                    {isVi
                      ? 'Bắn 1 tin nhắn test đến toàn bộ Chat ID admin đã cấu hình'
                      : 'Dispatch mock alert to all authorized Chat IDs'}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={testing}
                  onClick={() => handleDiagnosticAction('send_test')}
                  className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-colors"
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

              {/* Test 3: Sync Commands */}
              <div className="p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-800/30 space-y-4 flex flex-col justify-between">
                <div>
                  <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-500 flex items-center justify-center mb-3">
                    <Layers className="w-5 h-5" />
                  </div>
                  <h4 className="font-bold text-zinc-900 dark:text-zinc-100">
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
                  className="w-full py-2.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold transition-colors"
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

            {botStatus && (
              <div className="mt-6 p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/50 text-emerald-800 dark:text-emerald-200 text-xs font-mono">
                <b>Bot Profile:</b> @{botStatus.username} | Name: {botStatus.first_name} | ID:{' '}
                {botStatus.id} | Can Join Groups: {String(botStatus.can_join_groups)}
              </div>
            )}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
