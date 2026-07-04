'use client';

import React from 'react';
import Link from 'next/link';
import { useLanguage } from '@/contexts/LanguageContext';

export default function TermsOfUsePage() {
  const { t } = useLanguage();

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="toan-container py-12">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-4xl font-bold mb-6">{t.terms_of_use.title}</h1>

          <div className="bg-white rounded-lg p-8 shadow-sm space-y-6">
            <section>
              <h2 className="text-2xl font-helvetica-medium mb-4">{t.terms_of_use.sec_1_title}</h2>
              <p className="text-gray-700 leading-relaxed">{t.terms_of_use.sec_1_desc}</p>
            </section>

            <section>
              <h2 className="text-2xl font-helvetica-medium mb-4">{t.terms_of_use.sec_2_title}</h2>
              <p className="text-gray-700 mb-4">{t.terms_of_use.sec_2_allow_title}</p>
              <ul className="space-y-2 text-gray-700 list-disc list-inside">
                <li>{t.terms_of_use.sec_2_allow_1}</li>
                <li>{t.terms_of_use.sec_2_allow_2}</li>
                <li>{t.terms_of_use.sec_2_allow_3}</li>
              </ul>
              <p className="text-gray-700 mt-4 mb-4">{t.terms_of_use.sec_2_deny_title}</p>
              <ul className="space-y-2 text-gray-700 list-disc list-inside">
                <li>{t.terms_of_use.sec_2_deny_1}</li>
                <li>{t.terms_of_use.sec_2_deny_2}</li>
                <li>{t.terms_of_use.sec_2_deny_3}</li>
                <li>{t.terms_of_use.sec_2_deny_4}</li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-helvetica-medium mb-4">{t.terms_of_use.sec_3_title}</h2>
              <p className="text-gray-700 leading-relaxed">{t.terms_of_use.sec_3_desc}</p>
            </section>

            <section>
              <h2 className="text-2xl font-helvetica-medium mb-4">{t.terms_of_use.sec_4_title}</h2>
              <p className="text-gray-700 leading-relaxed">{t.terms_of_use.sec_4_desc}</p>
            </section>

            <section>
              <h2 className="text-2xl font-helvetica-medium mb-4">{t.terms_of_use.sec_5_title}</h2>
              <p className="text-gray-700 leading-relaxed">{t.terms_of_use.sec_5_desc}</p>
            </section>

            <section>
              <h2 className="text-2xl font-helvetica-medium mb-4">{t.terms_of_use.sec_6_title}</h2>
              <p className="text-gray-700 leading-relaxed">{t.terms_of_use.sec_6_desc}</p>
            </section>

            <section>
              <h2 className="text-2xl font-helvetica-medium mb-4">{t.terms_of_use.sec_7_title}</h2>
              <p className="text-gray-700">
                {t.terms_of_use.sec_7_desc_prefix}
                <Link href="/help/contact" className="text-black underline">
                  {t.terms_of_use.sec_7_link}
                </Link>
                .
              </p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
