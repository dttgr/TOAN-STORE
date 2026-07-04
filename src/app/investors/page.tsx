'use client';

import React from 'react';
import { useLanguage } from '@/contexts/LanguageContext';

export default function InvestorsPage() {
  const { t } = useLanguage();

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="toan-container py-12">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-4xl font-bold mb-6">{t.investors.title}</h1>

          <div className="bg-white rounded-lg p-8 shadow-sm space-y-6">
            <section>
              <h2 className="text-2xl font-helvetica-medium mb-4">{t.investors.info_title}</h2>
              <p className="text-gray-700 leading-relaxed">{t.investors.info_desc}</p>
            </section>

            <section>
              <h2 className="text-2xl font-helvetica-medium mb-4">{t.investors.vision_title}</h2>
              <p className="text-gray-700 leading-relaxed">{t.investors.vision_desc}</p>
            </section>

            <section>
              <h2 className="text-2xl font-helvetica-medium mb-4">
                {t.investors.opportunity_title}
              </h2>
              <p className="text-gray-700 leading-relaxed mb-4">{t.investors.opportunity_desc_1}</p>
              <p className="text-gray-700">
                {t.investors.opportunity_desc_2}{' '}
                <a href="/help/contact" className="text-black underline">
                  {t.investors.contact_us}
                </a>
                .
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-helvetica-medium mb-4">{t.investors.report_title}</h2>
              <p className="text-gray-700">{t.investors.report_desc}</p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
