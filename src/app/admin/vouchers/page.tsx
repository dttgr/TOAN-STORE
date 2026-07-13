'use client';

import React from 'react';
import Link from 'next/link';
import AdminLayout from '@/components/admin/AdminLayout';
import { Tag, UserCheck, ArrowRight } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';

export default function VouchersPortalPage() {
  const { t: globalT } = useLanguage();
  const t = globalT.admin.vouchersPortal;

  const sections = [
    {
      title: t.promoTitle,
      description: t.promoDesc,
      href: '/admin/vouchers/promo-codes',
      icon: <Tag className="w-12 h-12 text-zinc-500" />,
      color: 'bg-zinc-50',
    },
    {
      title: t.personalTitle,
      description: t.personalDesc,
      href: '/admin/vouchers/personal-codes',
      icon: <UserCheck className="w-12 h-12 text-zinc-500" />,
      color: 'bg-zinc-50',
    },
  ];

  return (
    <AdminLayout>
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-bold text-zinc-900">{t.title}</h1>
          <p className="mt-2 text-gray-600">{t.subtitle}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {sections.map((section) => (
            <Link
              key={section.title}
              href={section.href}
              className={`group p-8 rounded-xl border-2 border-transparent transition-all hover:border-black shadow-sm flex flex-col items-center text-center ${section.color}`}
            >
              <div className="mb-6 transform transition-transform group-hover:scale-110">
                {section.icon}
              </div>
              <h2 className="text-2xl font-bold text-zinc-900 mb-4">{section.title}</h2>
              <p className="text-gray-600 mb-8 max-w-xs">{section.description}</p>
              <div className="mt-auto flex items-center font-semibold text-black">
                {t.btnManage}{' '}
                <ArrowRight className="ml-2 w-5 h-5 transition-transform group-hover:translate-x-1" />
              </div>
            </Link>
          ))}
        </div>

        <div className="bg-zinc-50 border-l-4 border-zinc-400 p-4 mt-8">
          <div className="flex">
            <div className="ml-3">
              <p className="text-sm text-zinc-700">
                <strong>{t.noteStrong}</strong> {t.noteText}
              </p>
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
