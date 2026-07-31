'use client';

import { useState, useEffect } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import { Shield, User, Lock, Smartphone, Check, Copy, X, RefreshCw } from 'lucide-react';
import Image from 'next/image';
import { toast } from 'react-hot-toast';
import { useRouter } from 'next/navigation';
import { useLanguage } from '@/contexts/LanguageContext';

export default function AdminProfilePage() {
  const router = useRouter();
  const { t: globalT } = useLanguage();
  const t = globalT.admin.profile;

  const [admin, setAdmin] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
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
    setRefreshing(true);
    try {
      const res = await fetch('/api/admin/profile', { cache: 'no-store' });
      const data = await res.json();
      if (data.success) {
        setAdmin(data.data);
        setFullName(data.data.fullName);
      }
    } catch (error) {
      console.error('Failed to fetch profile:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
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
        toast.success(t.toastUpdateProfileSuccess);
        fetchProfile();
      } else {
        const error = await res.json();
        toast.error(error.error || error.message || t.toastUpdateProfileFail);
      }
    } catch (error) {
      toast.error(t.toastSystemError);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (passwords.new !== passwords.confirm) {
      toast.error(t.toastPasswordMismatch);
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
        toast.success(t.toastPasswordSuccess);
        setPasswords({ current: '', new: '', confirm: '' });
      } else {
        const error = await res.json();
        toast.error(error.error || error.message || t.toastPasswordFail);
      }
    } catch (error) {
      toast.error(t.toastSystemError);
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
        toast.error(data.error || data.message || t.toast2FASetupFail);
      }
    } catch (error) {
      toast.error(t.toast2FASetupFail);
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
        toast.success(t.toast2FAEnableSuccess);
        setIs2FASettingUp(false);
        setSetupData(null);
        setOtp('');
        router.push('/admin/login');
      } else {
        toast.error(data.error || data.message || t.toast2FAEnableFail);
      }
    } catch (error) {
      toast.error(t.toast2FAEnableErr);
    }
  };

  const handleDisable2FA = async () => {
    if (!confirm(t.confirmDisable2FA)) return;
    const disableOtp = prompt(t.promptDisableOTP);
    const normalizedOtp = disableOtp?.trim() || '';
    if (!/^\d{6}$/.test(normalizedOtp)) {
      toast.error(t.toastOTPInvalid);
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
        toast.success(t.toastDisableSuccess);
        router.push('/admin/login');
      } else {
        toast.error(data.error || data.message || t.toastDisableFail);
      }
    } catch (error) {
      toast.error(t.toastDisableErr);
    }
  };

  if (loading)
    return (
      <AdminLayout>
        <div className="p-10 text-center">{t.loadingProfile}</div>
      </AdminLayout>
    );

  return (
    <AdminLayout>
      <div className="max-w-5xl mx-auto space-y-8 pb-20">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-extrabold text-zinc-900 tracking-tight">{t.title}</h1>
            <p className="text-zinc-500 mt-1">{t.subtitle}</p>
          </div>
          <button
            onClick={() => fetchProfile()}
            disabled={refreshing}
            className="flex items-center gap-2 px-4 py-2 bg-zinc-900 hover:bg-zinc-700 text-white rounded-xl transition-all font-semibold text-sm disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            Làm mới
          </button>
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
                  <h3 className="text-xl font-bold">{t.personalInfo}</h3>
                </div>

                <form onSubmit={handleUpdateProfile} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-zinc-700 mb-2">
                        {t.username}
                      </label>
                      <input
                        type="text"
                        disabled
                        value={admin?.username || ''}
                        className="w-full px-4 py-3 bg-gray-50 border border-zinc-200 rounded-xl text-zinc-500 cursor-not-allowed"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-zinc-700 mb-2">
                        {t.email}
                      </label>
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
                      {t.fullName}
                    </label>
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder={t.fullNamePlaceholder}
                      className="w-full px-4 py-3 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-black focus:border-transparent outline-none transition-all"
                    />
                  </div>
                  <div className="pt-2">
                    <button
                      type="submit"
                      className="px-6 py-3 bg-black text-white rounded-xl hover:bg-zinc-800 transition-colors font-bold shadow-lg shadow-zinc-200"
                    >
                      {t.saveChanges}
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
                  <h3 className="text-xl font-bold">{t.changePassword}</h3>
                </div>

                <form onSubmit={handleChangePassword} className="space-y-6">
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-2">
                      {t.currentPassword}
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
                        {t.newPassword}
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
                        {t.confirmPassword}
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
                      {t.updatePassword}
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
                <h3 className="text-xl font-bold">{t.security2FA}</h3>
              </div>

              {admin?.twoFactorEnabled ? (
                <div className="space-y-6">
                  <div className="bg-zinc-50 border border-zinc-200 p-4 rounded-2xl flex items-start gap-3">
                    <div className="p-1 bg-zinc-900 rounded-full mt-0.5">
                      <Check className="w-4 h-4 text-white" />
                    </div>
                    <div>
                      <p className="text-zinc-900 font-bold text-sm">{t.protecting}</p>
                      <p className="text-zinc-600 text-xs mt-0.5">{t.protectingDesc}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 text-sm text-gray-600">
                    <Smartphone className="w-5 h-5" />
                    <span>{t.totpAuth}</span>
                  </div>

                  <button
                    onClick={handleDisable2FA}
                    className="w-full py-3 border border-zinc-300 text-zinc-900 rounded-xl hover:bg-zinc-100 transition-colors font-bold text-sm"
                  >
                    {t.disable2FA}
                  </button>
                </div>
              ) : (
                <div className="space-y-6">
                  <div className="bg-gray-50 border border-gray-100 p-4 rounded-2xl">
                    <p className="text-zinc-500 text-xs leading-relaxed">{t.enable2FADesc}</p>
                  </div>
                  <button
                    onClick={start2FASetup}
                    className="w-full py-3 bg-zinc-900 text-white rounded-xl hover:bg-black transition-colors font-bold text-sm shadow-xl shadow-zinc-200"
                  >
                    {t.enable2FABtn}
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
              <h3 className="text-xl font-bold">{t.modalTitle}</h3>
              <button
                onClick={() => setIs2FASettingUp(false)}
                className="p-2 hover:bg-gray-200 rounded-full transition-colors"
                title={t.closeBtn}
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
                  <p className="font-bold">{t.modalStep1}</p>
                </div>
                <p className="text-sm text-zinc-500 ml-11">{t.modalStep1Desc}</p>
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
                  <p className="font-bold">{t.modalStep2}</p>
                </div>
                <p className="text-sm text-zinc-500 ml-11">{t.modalStep2Desc}</p>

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
                    {t.modalConfirm}
                  </button>
                </form>
              </div>

              {/* Dự phòng */}
              <div className="mt-8 pt-8 border-t border-gray-100">
                <p className="text-[10px] text-gray-400 uppercase tracking-widest font-bold mb-2">
                  {t.modalSecret}
                </p>
                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-xl border border-gray-100 group">
                  <code className="text-xs font-mono text-zinc-600">{setupData?.secret}</code>
                  <button
                    onClick={() => {
                      if (setupData?.secret) {
                        navigator.clipboard.writeText(setupData.secret);
                        toast.success(t.toastCopySecret);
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
