'use client';

import React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import Skeleton from '@/components/ui/Skeleton';
import { Switch } from '@/components/ui/Switch';
import { Shield, Lock, Smartphone, Monitor, Power } from 'lucide-react';

interface SecurityTabProps {
  user: any;
  loading: boolean;
  sessions: any[];
  loadingSessions: boolean;
  revokingSession: string | null;
  loadSessions: () => void;
  revokeSession: (sessionId: string) => void;
  setConfirmConfig: (config: any) => void;
  setIsConfirmModalOpen: (val: boolean) => void;
  setPendingAction: (action: 'export' | 'delete' | 'toggle2fa' | null) => void;
  setPasswordValue: (val: string) => void;
  setPasswordError: (val: string) => void;
  setIsPasswordModalOpen: (val: boolean) => void;
  setMessage: (msg: string) => void;
  setLoading: (val: boolean) => void;
  t: any;
}

export default function SecurityTab({
  user,
  loading,
  sessions,
  loadingSessions,
  revokingSession,
  loadSessions,
  revokeSession,
  setConfirmConfig,
  setIsConfirmModalOpen,
  setPendingAction,
  setPasswordValue,
  setPasswordError,
  setIsPasswordModalOpen,
  setMessage,
  setLoading,
  t,
}: SecurityTabProps) {
  const containerVariants = {
    hidden: { opacity: 0, y: 10 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.4,
        staggerChildren: 0.1,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, x: -10 },
    visible: { opacity: 1, x: 0 },
  };

  const isEn = t?.securityTab?.title === 'Security';

  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={containerVariants}
      className="max-w-2xl"
    >
      <h2 className="text-2xl font-bold mb-8">{t?.securityTab?.title || 'Bảo mật & Mật khẩu'}</h2>

      <div className="space-y-6">
        {/* 2FA Section */}
        <motion.div
          variants={itemVariants}
          className="group overflow-hidden bg-white border border-gray-100 rounded-3xl p-6 shadow-sm hover:shadow-md transition-shadow"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-gray-50 rounded-xl text-black group-hover:bg-black group-hover:text-white transition-colors">
                <Shield size={20} />
              </div>
              <h3 className="text-lg font-bold">
                {t?.securityTab?.twoFactor || 'Xác thực 2 yếu tố (2FA)'}
              </h3>
            </div>
            <Switch
              checked={!!user?.two_factor_enabled}
              onChange={() => {
                setPendingAction('toggle2fa');
                setPasswordValue('');
                setPasswordError('');
                setIsPasswordModalOpen(true);
              }}
              disabled={loading}
            />
          </div>
          <p className="text-sm text-gray-500 pr-12">
            {t?.securityTab?.twoFactorDesc || 'Tăng cường bảo mật bằng mã OTP.'}
          </p>
          <div className="mt-4 flex items-center gap-2">
            <span
              className={`w-2 h-2 rounded-full ${user?.two_factor_enabled ? 'bg-zinc-500' : 'bg-gray-300'}`}
            />
            <span className="text-sm font-medium text-gray-600">
              {user?.two_factor_enabled
                ? t?.securityTab?.active || 'Đang bật'
                : t?.securityTab?.inactive || 'Đang tắt'}
            </span>
          </div>
        </motion.div>

        {/* Password Change */}
        <motion.div
          variants={itemVariants}
          className="group overflow-hidden bg-white border border-gray-100 rounded-3xl p-6 shadow-sm hover:shadow-md transition-shadow"
        >
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2.5 bg-gray-50 rounded-xl text-black group-hover:bg-black group-hover:text-white transition-colors">
              <Lock size={20} />
            </div>
            <h3 className="text-lg font-bold">{t?.securityTab?.password || 'Mật khẩu'}</h3>
          </div>
          <p className="text-sm text-gray-500 mb-6">
            {t?.securityTab?.passwordDesc || 'Đổi mật khẩu định kỳ để bảo vệ tài khoản.'}
          </p>
          <Link href="/account/change-password">
            <button className="px-8 py-3 border-2 border-black rounded-full font-bold hover:bg-black hover:text-white transition-all active:scale-95">
              {t?.securityTab?.btnChangePassword || 'Đổi mật khẩu'}
            </button>
          </Link>
        </motion.div>

        {/* Active Sessions */}
        <motion.div
          variants={itemVariants}
          className="group overflow-hidden bg-white border border-gray-100 rounded-3xl p-6 shadow-sm hover:shadow-md transition-shadow"
        >
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-gray-50 rounded-xl text-black group-hover:bg-black group-hover:text-white transition-colors">
                <Monitor size={20} />
              </div>
              <h3 className="text-lg font-bold">
                {t?.securityTab?.activeDevices || 'Thiết bị đang hoạt động'}
              </h3>
            </div>
            <button
              onClick={loadSessions}
              className="text-sm font-bold text-gray-400 hover:text-black transition-colors underline decoration-2 underline-offset-4"
            >
              {t?.securityTab?.refresh || 'Làm mới'}
            </button>
          </div>

          {loadingSessions ? (
            <div className="space-y-4">
              {[1, 2].map((i) => (
                <Skeleton key={i} variant="rounded" height={80} className="rounded-2xl" />
              ))}
            </div>
          ) : sessions.length === 0 ? (
            <div className="text-center py-10 bg-gray-50 rounded-2xl border border-dashed border-gray-200">
              <p className="text-sm text-gray-400 italic font-medium">
                {t?.securityTab?.noOtherDevices || 'Không có thiết bị nào khác'}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {sessions.map((s: any) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between p-4 bg-gray-50 rounded-2xl border border-white hover:border-gray-200 transition-all group/session"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-white rounded-xl shadow-sm flex items-center justify-center text-gray-400 group-hover/session:text-black group-hover/session:scale-110 transition-all">
                      {s.device === 'Mobile' ? <Smartphone size={18} /> : <Monitor size={18} />}
                    </div>
                    <div>
                      <p className="font-bold text-gray-900">{s.os || 'Unknown OS'}</p>
                      <p className="text-xs text-gray-500 font-medium">
                        {s.browser} · IP: {s.ip}
                      </p>
                      <p className="text-[10px] text-gray-400 mt-0.5 uppercase tracking-wider">
                        {s.loginAt
                          ? new Date(s.loginAt).toLocaleString(isEn ? 'en-US' : 'vi-VN')
                          : '-'}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => revokeSession(s.id)}
                    disabled={revokingSession === s.id}
                    className="text-xs font-bold text-zinc-600 hover:bg-zinc-600 hover:text-white transition-all px-4 py-2 border border-zinc-100 rounded-full hover:shadow-md disabled:bg-gray-100 disabled:text-gray-400"
                  >
                    {revokingSession === s.id
                      ? t?.securityTab?.revoking || 'Đang thu hồi...'
                      : t?.securityTab?.revoke || 'Thu hồi'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </motion.div>

        {/* Force Logout All */}
        <motion.div
          variants={itemVariants}
          className="group overflow-hidden bg-zinc-50 border border-zinc-100 rounded-3xl p-6 shadow-sm hover:shadow-md transition-shadow"
        >
          <div className="flex items-center gap-3 mb-4 text-zinc-600">
            <div className="p-2.5 bg-white rounded-xl group-hover:bg-zinc-600 group-hover:text-white transition-colors shadow-sm">
              <Power size={20} />
            </div>
            <h3 className="text-lg font-bold">{t?.securityTab?.maxSafety || 'Bảo mật tối đa'}</h3>
          </div>
          <p className="text-sm text-zinc-700 mb-6 font-medium">
            {t?.securityTab?.maxSafetyDesc || 'Đăng xuất khỏi tất cả thiết bị.'}
          </p>
          <button
            onClick={async () => {
              setConfirmConfig({
                title: t?.securityTab?.logoutAllTitle || 'Đăng xuất tất cả',
                message: t?.securityTab?.logoutAllConfirm || 'Bạn có chắc muốn đăng xuất tất cả?',
                confirmText: t?.securityTab?.btnLogoutAllConfirm || 'Xác nhận',
                cancelText: t?.securityTab?.btnCancel || 'Hủy',
                danger: true,
                onConfirm: async () => {
                  setIsConfirmModalOpen(false);
                  try {
                    setLoading(true);
                    const res = await fetch('/api/auth/logout-all', { method: 'POST' });
                    const data = await res.json();
                    if (data.success) {
                      window.location.href = `/login?message=${encodeURIComponent(t?.securityTab?.logoutSuccess || 'Đã đăng xuất')}`;
                    } else {
                      setMessage(
                        data.message || t?.securityTab?.logoutFailed || 'Đăng xuất thất bại'
                      );
                    }
                  } catch (e) {
                    console.error(e);
                    setMessage(t?.securityTab?.logoutError || 'Lỗi kết nối máy chủ');
                  } finally {
                    setLoading(false);
                  }
                },
              });
              setIsConfirmModalOpen(true);
            }}
            disabled={loading}
            className="w-full sm:w-auto px-6 py-4 bg-red-600 text-white rounded-full font-bold hover:bg-red-700 transition-all active:scale-95 shadow-lg shadow-red-200 flex items-center justify-center gap-2"
          >
            <span>{t?.securityTab?.btnLogoutAll || 'Đăng xuất khỏi tất cả thiết bị'}</span>
          </button>
        </motion.div>
      </div>
    </motion.div>
  );
}
