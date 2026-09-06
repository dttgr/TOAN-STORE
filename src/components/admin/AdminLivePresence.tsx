'use client';

import { Users, UserCheck } from 'lucide-react';
import { useAdminAuth } from '@/contexts/AdminAuthContext';

import { useLanguage } from '@/contexts/LanguageContext';

export default function AdminLivePresence() {
  const { admin } = useAdminAuth();
  const { language } = useLanguage();
  const isEn = language === 'en';

  return (
    <div className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold shadow-2xs">
      <span className="relative flex h-2 w-2">
        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
        <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
      </span>
      <span>
        {isEn ? 'Admin Online' : 'Quản trị viên đang trực'}:{' '}
        {admin?.fullName === 'System Administrator'
          ? isEn
            ? 'System Administrator'
            : 'Quản trị viên Hệ thống'
          : admin?.fullName || admin?.username || (isEn ? 'You' : 'Bạn')}
      </span>
    </div>
  );
}
