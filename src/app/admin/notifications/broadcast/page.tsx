'use client';

import { useState, useEffect } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import {
  Bell,
  SendHorizontal,
  RefreshCw,
  CheckCircle2,
  Smartphone,
  Globe,
  Trash2,
  Users,
  Radio,
  Apple,
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useLanguage } from '@/contexts/LanguageContext';

interface PushTokenItem {
  id: number;
  userId: number;
  deviceToken: string;
  platform: 'ios' | 'android' | 'web';
  deviceName: string | null;
  isActive: number;
  lastUsedAt: string | null;
  createdAt: string;
  userEmail?: string;
  userName?: string;
}

export default function PushBroadcastPage() {
  const { language } = useLanguage();
  const isEn = language === 'en';

  const [activeTab, setActiveTab] = useState<'broadcast' | 'devices'>('broadcast');

  // Form State
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [targetUrl, setTargetUrl] = useState('/');
  const [sending, setSending] = useState(false);

  // Tokens & Stats State
  const [tokens, setTokens] = useState<PushTokenItem[]>([]);
  const [loadingTokens, setLoadingTokens] = useState(false);
  const [stats, setStats] = useState({
    total: 0,
    ios: 0,
    android: 0,
    web: 0,
  });

  useEffect(() => {
    fetchTokens();
  }, []);

  const fetchTokens = async () => {
    setLoadingTokens(true);
    try {
      const res = await fetch('/api/admin/notifications/push-tokens', { cache: 'no-store' });
      const data = await res.json();
      if (data.success) {
        setTokens(data.data.data || []);
        if (data.data.stats) setStats(data.data.stats);
      }
    } catch {
      console.error('Failed to load push tokens');
    } finally {
      setLoadingTokens(false);
    }
  };

  const handleSendBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) {
      toast.error(
        isEn ? 'Please provide both title and content' : 'Vui lòng nhập đầy đủ tiêu đề và nội dung'
      );
      return;
    }

    setSending(true);
    try {
      const res = await fetch('/api/admin/notifications/broadcast', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, message, url: targetUrl }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toast.success(
          data.message ||
            (isEn ? 'Notification broadcasted successfully!' : 'Đã phát sóng thông báo thành công!')
        );
        setTitle('');
        setMessage('');
      } else {
        toast.error(data.message || (isEn ? 'Broadcast failed' : 'Gửi thông báo thất bại'));
      }
    } catch {
      toast.error(isEn ? 'Server connection error' : 'Lỗi kết nối máy chủ');
    } finally {
      setSending(false);
    }
  };

  const handleDeleteToken = async (id: number) => {
    if (!confirm(isEn ? 'Remove this registered device token?' : 'Xóa token thiết bị này?')) return;
    try {
      const res = await fetch(`/api/admin/notifications/push-tokens?id=${id}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toast.success(isEn ? 'Device token removed' : 'Đã xóa token thiết bị');
        fetchTokens();
      } else {
        toast.error(data.message || (isEn ? 'Failed to delete' : 'Xóa thất bại'));
      }
    } catch {
      toast.error(isEn ? 'Server error' : 'Lỗi máy chủ');
    }
  };

  const getPlatformIcon = (platform: string) => {
    switch (platform) {
      case 'ios':
        return (
          <span className="inline-flex items-center gap-1 text-zinc-900 font-bold">
            <Apple className="w-3.5 h-3.5" /> iOS
          </span>
        );
      case 'android':
        return (
          <span className="inline-flex items-center gap-1 text-emerald-600 font-bold">
            <Smartphone className="w-3.5 h-3.5" /> Android
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 text-blue-600 font-bold">
            <Globe className="w-3.5 h-3.5" /> Web Push
          </span>
        );
    }
  };

  return (
    <AdminLayout>
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-zinc-100 shadow-xs">
          <div className="flex items-center gap-4">
            <div className="p-3.5 bg-black text-white rounded-2xl shadow-md shadow-black/10">
              <Bell className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-black text-zinc-900">
                {isEn
                  ? 'Push Notification & Broadcast Center'
                  : 'Trung tâm Thông báo Đẩy & Phát sóng (Push Notification)'}
              </h1>
              <p className="text-xs text-zinc-500 font-medium mt-0.5">
                {isEn
                  ? 'Send instant push broadcasts to iOS, Android and Web devices'
                  : 'Soạn thảo và phát sóng thông báo đẩy tức thì tới thiết bị ứng dụng di động & trình duyệt'}
              </p>
            </div>
          </div>

          <button
            onClick={fetchTokens}
            className="flex items-center gap-2 px-4 py-2 bg-zinc-100 hover:bg-zinc-200 text-zinc-800 rounded-xl transition-all font-bold text-xs"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingTokens ? 'animate-spin' : ''}`} />
            {isEn ? 'Refresh Stats' : 'Làm mới'}
          </button>
        </div>

        {/* Platform Breakdown Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="bg-white p-4 rounded-2xl border border-zinc-100 shadow-xs flex items-center gap-3">
            <div className="p-2.5 bg-zinc-100 text-zinc-800 rounded-xl">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[10px] text-zinc-400 font-bold uppercase">
                {isEn ? 'Total Devices' : 'Tổng thiết bị'}
              </p>
              <h3 className="text-lg font-black text-zinc-900 mt-0.5">{stats.total}</h3>
            </div>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-zinc-100 shadow-xs flex items-center gap-3">
            <div className="p-2.5 bg-zinc-900 text-white rounded-xl">
              <Apple className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[10px] text-zinc-400 font-bold uppercase">Apple iOS</p>
              <h3 className="text-lg font-black text-zinc-900 mt-0.5">{stats.ios}</h3>
            </div>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-zinc-100 shadow-xs flex items-center gap-3">
            <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-xl">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[10px] text-zinc-400 font-bold uppercase">Android (FCM)</p>
              <h3 className="text-lg font-black text-emerald-600 mt-0.5">{stats.android}</h3>
            </div>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-zinc-100 shadow-xs flex items-center gap-3">
            <div className="p-2.5 bg-blue-50 text-blue-600 rounded-xl">
              <Globe className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[10px] text-zinc-400 font-bold uppercase">Web Push</p>
              <h3 className="text-lg font-black text-blue-600 mt-0.5">{stats.web}</h3>
            </div>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-zinc-200 gap-2">
          <button
            onClick={() => setActiveTab('broadcast')}
            className={`flex items-center gap-2 px-5 py-3 text-sm font-bold transition-all border-b-2 -mb-px ${
              activeTab === 'broadcast'
                ? 'border-black text-black'
                : 'border-transparent text-zinc-500 hover:text-zinc-800'
            }`}
          >
            <Radio className="w-4 h-4" />
            {isEn ? 'Send Broadcast' : 'Soạn thảo & Phát sóng'}
          </button>
          <button
            onClick={() => setActiveTab('devices')}
            className={`flex items-center gap-2 px-5 py-3 text-sm font-bold transition-all border-b-2 -mb-px ${
              activeTab === 'devices'
                ? 'border-black text-black'
                : 'border-transparent text-zinc-500 hover:text-zinc-800'
            }`}
          >
            <Smartphone className="w-4 h-4" />
            {isEn ? 'Registered Devices (Tokens)' : 'Danh sách Thiết bị Đăng ký (Tokens)'}
          </button>
        </div>

        {/* TAB 1: BROADCAST SENDER */}
        {activeTab === 'broadcast' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Form */}
            <div className="md:col-span-2 bg-white p-6 rounded-3xl border border-zinc-100 shadow-xs">
              <form onSubmit={handleSendBroadcast} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-zinc-700 uppercase mb-1">
                    {isEn ? 'Broadcast Title *' : 'Tiêu đề Thông báo *'}
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder={
                      isEn
                        ? 'e.g. 🔥 FLASH SALE 50% - TODAY ONLY!'
                        : 'Ví dụ: 🔥 FLASH SALE 50% - DUY NHẤT HÔM NAY!'
                    }
                    required
                    className="w-full px-4 py-2.5 border border-zinc-200 rounded-xl font-bold text-sm focus:ring-2 focus:ring-black outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-zinc-700 uppercase mb-1">
                    {isEn ? 'Message Body *' : 'Nội dung chi tiết *'}
                  </label>
                  <textarea
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    rows={4}
                    placeholder={
                      isEn
                        ? 'Enter compelling text to encourage customers to open the app...'
                        : 'Nhập nội dung ngắn gọn hấp dẫn thu hút khách hàng mở ứng dụng...'
                    }
                    required
                    className="w-full px-4 py-2.5 border border-zinc-200 rounded-xl text-sm focus:ring-2 focus:ring-black outline-none resize-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-zinc-700 uppercase mb-1">
                    {isEn ? 'Target URL Redirect' : 'Đường dẫn chuyển hướng (Target URL)'}
                  </label>
                  <input
                    type="text"
                    value={targetUrl}
                    onChange={(e) => setTargetUrl(e.target.value)}
                    placeholder="/flash-sales or /products/nike-air-max"
                    className="w-full px-4 py-2.5 border border-zinc-200 rounded-xl text-sm focus:ring-2 focus:ring-black outline-none font-mono"
                  />
                </div>

                <button
                  type="submit"
                  disabled={sending}
                  className="w-full flex items-center justify-center gap-2 px-6 py-3.5 bg-black hover:bg-zinc-800 text-white font-bold rounded-2xl text-xs uppercase tracking-widest transition-all disabled:opacity-50 shadow-md"
                >
                  {sending ? (
                    <RefreshCw size={16} className="animate-spin" />
                  ) : (
                    <SendHorizontal size={16} />
                  )}
                  <span>
                    {sending
                      ? isEn
                        ? 'Broadcasting...'
                        : 'Đang phát sóng...'
                      : isEn
                        ? 'Broadcast Push Now'
                        : 'Phát sóng Thông báo Ngay'}
                  </span>
                </button>
              </form>
            </div>

            {/* Live Preview Device Card */}
            <div className="bg-zinc-950 text-white p-6 rounded-3xl border border-zinc-800 flex flex-col justify-between shadow-xl">
              <div>
                <div className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-4">
                  {isEn ? 'Device Live Preview' : 'Xem trước trên Thiết bị (Live Preview)'}
                </div>

                <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-2xl shadow-lg space-y-2">
                  <div className="flex items-center gap-2">
                    <div className="w-5 h-5 bg-white text-black rounded-md flex items-center justify-center font-black text-[10px]">
                      T
                    </div>
                    <span className="text-xs font-bold text-zinc-300">
                      TOAN STORE • {isEn ? 'Just now' : 'Vừa xong'}
                    </span>
                  </div>
                  <div className="font-bold text-sm text-white">
                    {title || (isEn ? 'Notification Title Sample' : 'Tiêu đề thông báo mẫu')}
                  </div>
                  <div className="text-xs text-zinc-400 leading-relaxed">
                    {message ||
                      (isEn
                        ? 'Notification message preview will appear here as you type...'
                        : 'Nội dung thông báo sẽ xuất hiện ở đây khi bạn bắt đầu nhập dữ liệu...')}
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-zinc-800 text-xs text-zinc-400">
                <span className="inline-flex items-center gap-1.5 text-emerald-400 font-bold">
                  <CheckCircle2 size={14} />{' '}
                  {isEn ? 'FCM & Web Push Engine Ready' : 'Hệ thống Push Sẵn sàng'}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: REGISTERED DEVICE TOKENS */}
        {activeTab === 'devices' && (
          <div className="bg-white rounded-3xl border border-zinc-100 shadow-xs overflow-hidden">
            {loadingTokens ? (
              <div className="flex justify-center items-center h-48">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-black" />
              </div>
            ) : tokens.length === 0 ? (
              <div className="text-center py-16 text-zinc-400 italic text-xs">
                {isEn
                  ? 'No device tokens registered yet'
                  : 'Chưa có thiết bị nào đăng ký nhận thông báo'}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-zinc-50 border-b border-zinc-100 font-bold text-zinc-500 uppercase tracking-wider">
                    <tr>
                      <th className="p-4">{isEn ? 'User / Owner' : 'Khách hàng sở hữu'}</th>
                      <th className="p-4">{isEn ? 'Platform' : 'Nền tảng'}</th>
                      <th className="p-4">{isEn ? 'Device Name' : 'Tên thiết bị'}</th>
                      <th className="p-4">{isEn ? 'Device Token' : 'Mã Token'}</th>
                      <th className="p-4">{isEn ? 'Registered' : 'Ngày đăng ký'}</th>
                      <th className="p-4 text-right">{isEn ? 'Actions' : 'Thao tác'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100">
                    {tokens.map((token) => (
                      <tr key={token.id} className="hover:bg-zinc-50/60 transition-colors">
                        <td className="p-4">
                          <p className="font-bold text-zinc-900">
                            {token.userName || `User #${token.userId}`}
                          </p>
                          <p className="text-[11px] text-zinc-400 font-mono">
                            {token.userEmail || '—'}
                          </p>
                        </td>
                        <td className="p-4">{getPlatformIcon(token.platform)}</td>
                        <td className="p-4 font-medium text-zinc-700">
                          {token.deviceName || 'Standard Browser / Mobile'}
                        </td>
                        <td className="p-4">
                          <span
                            className="font-mono text-[11px] text-zinc-500 bg-zinc-100 px-2 py-0.5 rounded max-w-[180px] truncate block"
                            title={token.deviceToken}
                          >
                            {token.deviceToken}
                          </span>
                        </td>
                        <td className="p-4 text-zinc-500 font-mono text-[11px]">
                          {new Date(token.createdAt).toLocaleString(isEn ? 'en-US' : 'vi-VN')}
                        </td>
                        <td className="p-4 text-right">
                          <button
                            onClick={() => handleDeleteToken(token.id)}
                            className="p-2 text-zinc-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-all"
                            title={isEn ? 'Delete Token' : 'Xóa token'}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
