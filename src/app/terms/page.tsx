'use client';

import React from 'react';
import { useLanguage } from '@/contexts/LanguageContext';

export default function TermsPage() {
  const { t } = useLanguage();

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="toan-container py-12">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-4xl font-bold mb-6">{t.terms.title}</h1>

          <div className="bg-white rounded-lg p-8 shadow-sm space-y-6">
            <section>
              <h2 className="text-2xl font-helvetica-medium mb-4">{t.terms.sec_1_title}</h2>
              <p className="text-gray-700 leading-relaxed">{t.terms.sec_1_desc}</p>
            </section>

            <section>
              <h2 className="text-2xl font-helvetica-medium mb-4">{t.terms.sec_2_title}</h2>
              <ul className="space-y-2 text-gray-700">
                <li>• {t.terms.sec_2_item_1}</li>
                <li>• {t.terms.sec_2_item_2}</li>
                <li>• {t.terms.sec_2_item_3}</li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-helvetica-medium mb-4">{t.terms.sec_3_title}</h2>
              <p className="text-gray-700 leading-relaxed">{t.terms.sec_3_desc}</p>
            </section>

            <section>
              <h2 className="text-2xl font-helvetica-medium mb-4">{t.terms.sec_4_title}</h2>
              <p className="text-gray-700 leading-relaxed">
                {t.terms.sec_4_desc_prefix}
                <a href="/help/returns" className="text-black underline">
                  {t.terms.sec_4_link}
                </a>
                .
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-helvetica-medium mb-4">{t.terms.sec_5_title}</h2>
              <p className="text-gray-700 leading-relaxed">{t.terms.sec_5_desc}</p>
            </section>

            <section>
              <h2 className="text-2xl font-helvetica-medium mb-4">{t.terms.sec_6_title}</h2>
              <p className="text-gray-700">
                {t.terms.sec_6_desc_prefix}
                <a href="/help/contact" className="text-black underline">
                  {t.terms.sec_6_link}
                </a>
                .
              </p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
