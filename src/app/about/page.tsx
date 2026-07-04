'use client';

import React from 'react';
import { useLanguage } from '@/contexts/LanguageContext';

export default function AboutPage() {
  const { t } = useLanguage();

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="toan-container py-12">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-4xl font-bold mb-6">{t.about.title}</h1>

          <div className="bg-white rounded-lg p-8 shadow-sm space-y-6">
            <section>
              <h2 className="text-2xl font-helvetica-medium mb-4">{t.about.story_title}</h2>
              <p className="text-gray-700 leading-relaxed">{t.about.story_desc}</p>
            </section>

            <section>
              <h2 className="text-2xl font-helvetica-medium mb-4">{t.about.vision_title}</h2>
              <p className="text-gray-700 leading-relaxed">{t.about.vision_desc}</p>
            </section>

            <section>
              <h2 className="text-2xl font-helvetica-medium mb-4">{t.about.values_title}</h2>
              <ul className="space-y-3 text-gray-700">
                <li className="flex items-start">
                  <span className="font-bold mr-2">•</span>
                  <span>
                    <strong>{t.about.quality_title}:</strong> {t.about.quality_desc}
                  </span>
                </li>
                <li className="flex items-start">
                  <span className="font-bold mr-2">•</span>
                  <span>
                    <strong>{t.about.innovation_title}:</strong> {t.about.innovation_desc}
                  </span>
                </li>
                <li className="flex items-start">
                  <span className="font-bold mr-2">•</span>
                  <span>
                    <strong>{t.about.customer_title}:</strong> {t.about.customer_desc}
                  </span>
                </li>
                <li className="flex items-start">
                  <span className="font-bold mr-2">•</span>
                  <span>
                    <strong>{t.about.responsibility_title}:</strong> {t.about.responsibility_desc}
                  </span>
                </li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-helvetica-medium mb-4">{t.about.commitment_title}</h2>
              <p className="text-gray-700 leading-relaxed">{t.about.commitment_desc}</p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
