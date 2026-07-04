'use client';

import { useState, useEffect } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import { Shield, User, Lock, Smartphone, Check, Copy, X } from 'lucide-react';
import Image from 'next/image';
import { toast } from 'react-hot-toast';
import { useRouter } from 'next/navigation';

export default function AdminProfilePage() {
  const router = useRouter();
  const [admin, setAdmin] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [fullName, setFullName] = useState('');
  const [passwords, setPasswords] = useState({
    current: '',
    new: '',
    confirm: '',
  });

  // 2FA State
  const [is2FASettingUp, setIs2FASettingUp] = useState(false);
  const [setupData, setSetupData] = useState<{ secret: string; qrCode: string } | null>(null);
  const [otp, setOtp] = useState('');

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const res = await fetch('/api/admin/profile');
      const data = await res.json();
      if (data.success) {
        setAdmin(data.data);
        setFullName(data.data.fullName);
      }
    } catch (error) {
      console.error('Failed to fetch profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/admin/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fullName }),
      });
      if (res.ok) {
        toast.success('Cập nhật họ tên thành công');
        fetchProfile();
      } else {
        const error = await res.json();
        toast.error(error.error || error.message || 'Lỗi cập nhật');
      }
    } catch (error) {
      toast.error('Lỗi hệ thống');
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (passwords.new !== passwords.confirm) {
      toast.error('Mật khẩu mới không khớp');
      return;
    }

    try {
      const res = await fetch('/api/admin/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentPassword: passwords.current,
          password: passwords.new,
        }),
      });
      if (res.ok) {
        toast.success('Đổi mật khẩu thành công');
        setPasswords({ current: '', new: '', confirm: '' });
      } else {
        const error = await res.json();
        toast.error(error.error || error.message || 'Lỗi đổi mật khẩu');
      }
    } catch (error) {
      toast.error('Lỗi hệ thống');
    }
  };

  const start2FASetup = async () => {
    try {
      const res = await fetch('/api/admin/auth/2fa/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'generate' }),
      });
      const data = await res.json();
      if (data.success) {
        setSetupData(data.data);
        setIs2FASettingUp(true);
      } else {
        toast.error(data.error || data.message || 'Không thể bắt đầu thiết lập 2FA');
      }
    } catch (error) {
      toast.error('Không thể bắt đầu thiết lập 2FA');
    }
  };

  const handleEnable2FA = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/admin/auth/2fa/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'enable',
          otp,
          secret: setupData?.secret,
        }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success('Kích hoạt 2FA thành công. Vui lòng đăng nhập lại.');
        setIs2FASettingUp(false);
        setSetupData(null);
        setOtp('');
        router.push('/admin/login');
      } else {
        toast.error(data.error || data.message || 'Xác thực thất bại');
      }
    } catch (error) {
      toast.error('Lỗi xác thực');
    }
  };

  const handleDisable2FA = async () => {
    if (!confirm('Bạn có chắc chắn muốn tắt bảo mật 2 lớp? Bảo mật tài khoản sẽ giảm xuống.'))
      return;
    const disableOtp = prompt('Nhập mã OTP 6 chữ số từ ứng dụng Authenticator để tắt 2FA');
    const normalizedOtp = disableOtp?.trim() || '';
    if (!/^\d{6}$/.test(normalizedOtp)) {
      toast.error('Vui lòng nhập đúng mã OTP 6 chữ số');
      return;
    }

    try {
      const res = await fetch('/api/admin/auth/2fa/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'disable', otp: normalizedOtp }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success('Đã tắt 2FA. Vui lòng đăng nhập lại.');
        router.push('/admin/login');
      } else {
        toast.error(data.error || data.message || 'Không thể tắt 2FA');
      }
    } catch (error) {
      toast.error('Lỗi khi tắt 2FA');
    }
  };

  if (loading)
    return (
      <AdminLayout>
        <div className="p-10 text-center">Loading profile...</div>
      </AdminLayout>
    );

  return (
    <AdminLayout>
      <div className="max-w-5xl mx-auto space-y-8 pb-20">
        <div>
          <h1 className="text-3xl font-extrabold text-zinc-900 tracking-tight">
            Tài khoản cá nhân
          </h1>
          <p className="text-zinc-500 mt-1">Quản lý thông tin hồ sơ và bảo mật của bạn.</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Cột trái: Thông tin cơ bản */}
          <div className="lg:col-span-2 space-y-8">
            {/* Card Profile */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="p-8">
                <div className="flex items-center gap-4 mb-8">
                  <div className="p-3 bg-zinc-100 rounded-xl">
                    <User className="w-6 h-6" />
                  </div>
                  <h3 className="text-xl font-bold">Thông tin cá nhân</h3>
                </div>

                <form onSubmit={handleUpdateProfile} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-zinc-700 mb-2">
                        Username
                      </label>
                      <input
                        type="text"
                        disabled
                        value={admin?.username || ''}
                        className="w-full px-4 py-3 bg-gray-50 border border-zinc-200 rounded-xl text-zinc-500 cursor-not-allowed"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-zinc-700 mb-2">Email</label>
                      <input
                        type="text"
                        disabled
                        value={admin?.email || ''}
                        className="w-full px-4 py-3 bg-gray-50 border border-zinc-200 rounded-xl text-zinc-500 cursor-not-allowed"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-2">
                      Họ và tên
                    </label>
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Nhập họ tên của bạn"
                      className="w-full px-4 py-3 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-black focus:border-transparent outline-none transition-all"
                    />
                  </div>
                  <div className="pt-2">
                    <button
                      type="submit"
                      className="px-6 py-3 bg-black text-white rounded-xl hover:bg-zinc-800 transition-colors font-bold shadow-lg shadow-zinc-200"
                    >
                      Lưu thay đổi
                    </button>
                  </div>
                </form>
              </div>
            </div>

            {/* Card Password */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="p-8">
                <div className="flex items-center gap-4 mb-8">
                  <div className="p-3 bg-zinc-100 rounded-xl">
                    <Lock className="w-6 h-6" />
                  </div>
                  <h3 className="text-xl font-bold">Đổi mật khẩu</h3>
                </div>

                <form onSubmit={handleChangePassword} className="space-y-6">
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-2">
                      Mật khẩu hiện tại
                    </label>
                    <input
                      type="password"
                      value={passwords.current}
                      onChange={(e) => setPasswords({ ...passwords, current: e.target.value })}
                      placeholder="••••••••"
                      required
                      className="w-full px-4 py-3 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-black outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-zinc-700 mb-2">
                        Mật khẩu mới
                      </label>
                      <input
                        type="password"
                        value={passwords.new}
                        onChange={(e) => setPasswords({ ...passwords, new: e.target.value })}
                        placeholder="••••••••"
                        required
                        className="w-full px-4 py-3 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-black outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-zinc-700 mb-2">
                        Xác nhận mật khẩu mới
                      </label>
                      <input
                        type="password"
                        value={passwords.confirm}
                        onChange={(e) => setPasswords({ ...passwords, confirm: e.target.value })}
                        placeholder="••••••••"
                        required
                        className="w-full px-4 py-3 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-black outline-none"
                      />
                    </div>
                  </div>
                  <div className="pt-2">
                    <button
                      type="submit"
                      className="px-6 py-3 bg-black text-white rounded-xl hover:bg-zinc-800 transition-colors font-bold shadow-lg shadow-zinc-200"
                    >
                      Cập nhật mật khẩu
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>

          {/* Cột phải: 2FA */}
          <div className="lg:col-span-1 space-y-8">
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 sticky top-6">
              <div className="flex items-center gap-4 mb-6">
                <div className="p-3 bg-zinc-100 rounded-xl">
                  <Shield className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-bold">Bảo mật (2FA)</h3>
              </div>

              {admin?.twoFactorEnabled ? (
                <div className="space-y-6">
                  <div className="bg-zinc-50 border border-zinc-200 p-4 rounded-2xl flex items-start gap-3">
                    <div className="p-1 bg-zinc-900 rounded-full mt-0.5">
                      <Check className="w-4 h-4 text-white" />
                    </div>
                    <div>
                      <p className="text-zinc-900 font-bold text-sm">Đang bảo vệ</p>
                      <p className="text-zinc-600 text-xs mt-0.5">
                        Tài khoản của bạn đã được bật xác thực 2 bước.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 text-sm text-gray-600">
                    <Smartphone className="w-5 h-5" />
                    <span>Xác thực qua mã App (TOTP)</span>
                  </div>

                  <button
                    onClick={handleDisable2FA}
                    className="w-full py-3 border border-zinc-300 text-zinc-900 rounded-xl hover:bg-zinc-100 transition-colors font-bold text-sm"
                  >
                    Tắt bảo mật 2 lớp
                  </button>
                </div>
              ) : (
                <div className="space-y-6">
                  <div className="bg-gray-50 border border-gray-100 p-4 rounded-2xl">
                    <p className="text-zinc-500 text-xs leading-relaxed">
                      Kích hoạt xác thực 2 yếu tố để thêm một lớp bảo mật cho tài khoản của bạn mỗi
                      khi đăng nhập.
                    </p>
                  </div>
                  <button
                    onClick={start2FASetup}
                    className="w-full py-3 bg-zinc-900 text-white rounded-xl hover:bg-black transition-colors font-bold text-sm shadow-xl shadow-zinc-200"
                  >
                    Kích hoạt ngay
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Modal Setup 2FA */}
      {is2FASettingUp && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[999] flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full overflow-hidden">
            <div className="bg-zinc-50 p-6 border-b border-gray-100 flex items-center justify-between">
              <h3 className="text-xl font-bold">Kích hoạt 2FA</h3>
              <button
                onClick={() => setIs2FASettingUp(false)}
                className="p-2 hover:bg-gray-200 rounded-full transition-colors"
                title="Đóng"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-8 space-y-8 max-h-[80vh] overflow-y-auto">
              {/* Bước 1 */}
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <span className="w-8 h-8 rounded-full bg-black text-white flex items-center justify-center font-bold text-sm">
                    1
                  </span>
                  <p className="font-bold">Quét mã QR</p>
                </div>
                <p className="text-sm text-zinc-500 ml-11">
                  Sử dụng Google Authenticator hoặc Microsoft Authenticator để quét mã bên dưới:
                </p>
                <div className="flex justify-center p-4 bg-zinc-50 rounded-2xl border-2 border-dashed border-zinc-200">
                  {setupData?.qrCode && (
                    <Image
                      src={setupData.qrCode}
                      alt="QR Code"
                      width={200}
                      height={200}
                      className="rounded-lg shadow-sm"
                    />
                  )}
                </div>
              </div>

              {/* Bước 2 */}
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <span className="w-8 h-8 rounded-full bg-black text-white flex items-center justify-center font-bold text-sm">
                    2
                  </span>
                  <p className="font-bold">Nhập mã xác thực</p>
                </div>
                <p className="text-sm text-zinc-500 ml-11">Nhập mã 6 số từ ứng dụng để xác nhận:</p>

                <form onSubmit={handleEnable2FA} className="ml-11 flex gap-4">
                  <input
                    type="text"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    placeholder="000 000"
                    maxLength={6}
                    required
                    className="flex-1 text-2xl font-bold text-center tracking-widest px-4 py-4 border border-zinc-200 rounded-2xl focus:ring-2 focus:ring-black outline-none transition-all"
                  />
                  <button
                    type="submit"
                    className="px-6 bg-black text-white rounded-2xl hover:bg-zinc-800 transition-colors font-bold shadow-lg shadow-zinc-200"
                  >
                    Xác nhận
                  </button>
                </form>
              </div>

              {/* Dự phòng */}
              <div className="mt-8 pt-8 border-t border-gray-100">
                <p className="text-[10px] text-gray-400 uppercase tracking-widest font-bold mb-2">
                  Mã Secret dự phòng
                </p>
                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-xl border border-gray-100 group">
                  <code className="text-xs font-mono text-zinc-600">{setupData?.secret}</code>
                  <button
                    onClick={() => {
                      if (setupData?.secret) {
                        navigator.clipboard.writeText(setupData.secret);
                        toast.success('Đã copy mã secret');
                      }
                    }}
                    className="p-1 hover:text-black text-gray-400"
                    title="Copy Secret"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
