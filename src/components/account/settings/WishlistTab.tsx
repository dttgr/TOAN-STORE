'use client';

import React from 'react';
import Link from 'next/link';
import { useLanguage } from '@/contexts/LanguageContext';

export default function WishlistTab() {
  const { t } = useLanguage();

  return (
    <div>
      <h2 className="text-2xl font-semibold mb-6">{t.wishlist.title}</h2>
      <div className="space-y-4">
        <div className="p-4 border rounded-lg">
          <h3 className="font-medium mb-2">{t.wishlist.settings_title}</h3>
          <p className="text-sm text-gray-600 mb-3">{t.wishlist.settings_desc}</p>
          <Link href="/wishlist">
            <button className="px-6 py-2 border-2 border-black rounded-full font-medium hover:bg-black hover:text-white transition-colors">
              {t.wishlist.view_btn}
            </button>
          </Link>
        </div>
        <div className="p-4 border rounded-lg">
          <h3 className="font-medium mb-2">{t.wishlist.sharing_title}</h3>
          <p className="text-sm text-gray-600 mb-3">{t.wishlist.sharing_desc}</p>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" className="w-4 h-4" />
            <span className="text-sm">{t.wishlist.allow_public}</span>
          </label>
        </div>
      </div>
    </div>
  );
}
