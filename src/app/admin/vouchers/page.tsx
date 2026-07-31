'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import AdminLayout from '@/components/admin/AdminLayout';
import {
  Tag,
  UserCheck,
  ArrowRight,
  Sparkles,
  Gift,
  Percent,
  ShieldCheck,
  RefreshCw,
  Zap,
} from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';

export default function VouchersPortalPage() {
  const { language, t: globalT } = useLanguage();
  const isEn = language === 'en';
  const t = globalT.admin.vouchersPortal;

  const [stats, setStats] = useState({
    promoCount: 0,
    personalCount: 0,
    activeCount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    setLoading(true);
    setRefreshing(true);
    try {
      const [res1, res2] = await Promise.all([
        fetch('/api/admin/promo-codes?limit=100', { cache: 'no-store' }),
        fetch('/api/admin/vouchers?limit=100', { cache: 'no-store' }),
      ]);
      const data1 = await res1.json();
      const data2 = await res2.json();

      const promoList = data1.success ? data1.data?.coupons || [] : [];
      const personalList = data2.success ? data2.data || [] : [];

      const activePromo = promoList.filter((c: any) => c.is_active === 1).length;
      const activePersonal = personalList.filter((v: any) => v.is_active === 1).length;

      setStats({
        promoCount: promoList.length,
        personalCount: personalList.length,
        activeCount: activePromo + activePersonal,
      });
    } catch (e) {
      console.error('Error fetching portal stats:', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const sections = [
    {
      title: t.promoTitle,
      description: t.promoDesc,
      href: '/admin/vouchers/promo-codes',
      icon: <Tag className="w-10 h-10 text-indigo-600" />,
      badge: isEn ? `${stats.promoCount} Codes` : `${stats.promoCount} Mã`,
      badgeColor: 'bg-indigo-50 text-indigo-700 border-indigo-100',
    },
    {
      title: t.personalTitle,
      description: t.personalDesc,
      href: '/admin/vouchers/personal-codes',
      icon: <UserCheck className="w-10 h-10 text-emerald-600" />,
      badge: isEn ? `${stats.personalCount} Issued` : `${stats.personalCount} Mã đã cấp`,
      badgeColor: 'bg-emerald-50 text-emerald-700 border-emerald-100',
    },
  ];

  return (
    <AdminLayout>
      <div className="space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold text-zinc-900 flex items-center gap-2">
              <Gift className="w-8 h-8 text-rose-500" />
              {t.title}
            </h1>
            <p className="mt-1 text-sm text-zinc-500">{t.subtitle}</p>
          </div>
          <button
            onClick={fetchStats}
            disabled={refreshing}
            className="px-4 py-2.5 bg-white text-zinc-700 border border-zinc-200 rounded-xl hover:bg-zinc-50 transition-all font-semibold text-sm flex items-center gap-2 shadow-sm disabled:opacity-50"
            title={isEn ? 'Refresh Live Data' : 'Làm mới dữ liệu'}
          >
            <RefreshCw className={`w-4 h-4 text-zinc-500 ${refreshing ? 'animate-spin' : ''}`} />
            {isEn ? 'Refresh' : 'Làm mới'}
          </button>
        </div>

        {/* Quick KPI Header */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white p-5 rounded-2xl border border-zinc-100 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">
                {isEn ? 'Public Promo Codes' : 'Mã khuyến mãi dùng chung'}
              </p>
              <p className="text-2xl font-bold text-zinc-900 mt-1">{stats.promoCount}</p>
            </div>
            <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl">
              <Percent size={20} />
            </div>
          </div>
          <div className="bg-white p-5 rounded-2xl border border-zinc-100 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">
                {isEn ? 'Personal User Vouchers' : 'Mã ưu đãi cá nhân'}
              </p>
              <p className="text-2xl font-bold text-zinc-900 mt-1">{stats.personalCount}</p>
            </div>
            <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
              <UserCheck size={20} />
            </div>
          </div>
          <div className="bg-white p-5 rounded-2xl border border-zinc-100 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-emerald-600 uppercase tracking-wider">
                {isEn ? 'Total Active Vouchers' : 'Tổng số mã đang có hiệu lực'}
              </p>
              <p className="text-2xl font-bold text-emerald-600 mt-1">{stats.activeCount}</p>
            </div>
            <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
              <Zap size={20} />
            </div>
          </div>
        </div>

        {/* Main Gateway Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {sections.map((section) => (
            <Link
              key={section.title}
              href={section.href}
              className="group p-8 rounded-2xl bg-white border border-zinc-100 hover:border-black shadow-sm hover:shadow-xl transition-all flex flex-col justify-between relative overflow-hidden"
            >
              <div className="flex justify-between items-start mb-6">
                <div className="p-4 bg-zinc-50 rounded-2xl group-hover:scale-110 transition-transform">
                  {section.icon}
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-bold border ${section.badgeColor}`}
                >
                  {section.badge}
                </span>
              </div>

              <div>
                <h2 className="text-2xl font-bold text-zinc-900 mb-2">{section.title}</h2>
                <p className="text-zinc-500 text-sm leading-relaxed mb-6">{section.description}</p>
              </div>

              <div className="pt-4 border-t border-zinc-100 flex items-center justify-between font-bold text-sm text-black">
                <span>{t.btnManage}</span>
                <ArrowRight className="w-5 h-5 transition-transform group-hover:translate-x-1 text-black" />
              </div>
            </Link>
          ))}
        </div>

        {/* Info Note */}
        <div className="bg-zinc-900 text-white rounded-2xl p-5 flex items-start gap-3 shadow-md">
          <ShieldCheck className="w-6 h-6 text-emerald-400 shrink-0 mt-0.5" />
          <div className="text-sm leading-relaxed">
            <strong className="font-bold">{t.noteStrong}</strong> {t.noteText}
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
