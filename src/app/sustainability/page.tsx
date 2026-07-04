'use client';

import React from 'react';
import { Target, Lightbulb, Recycle, Sun, RefreshCcw, Package, Flag, Check } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';

export default function SustainabilityPage() {
  const { t } = useLanguage();

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="toan-container py-12">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-4xl font-bold mb-6">{t.sustainability.title}</h1>

          <div className="bg-white rounded-lg p-8 shadow-sm space-y-6">
            <section>
              <h2 className="text-2xl font-helvetica-medium mb-4 flex items-center gap-2">
                <Target className="w-6 h-6 text-black" />
                {t.sustainability.commitment_title}
              </h2>
              <p className="text-gray-700 leading-relaxed">{t.sustainability.commitment_desc}</p>
            </section>

            <section>
              <h2 className="text-2xl font-helvetica-medium mb-4 flex items-center gap-2">
                <Lightbulb className="w-6 h-6 text-zinc-500" />
                {t.sustainability.initiatives_title}
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-gray-50 p-4 rounded-lg">
                  <h3 className="font-helvetica-medium text-lg mb-2 flex items-center gap-2">
                    <Recycle className="w-5 h-5 text-zinc-600" />
                    {t.sustainability.materials_title}
                  </h3>
                  <p className="text-gray-700">{t.sustainability.materials_desc}</p>
                </div>
                <div className="bg-gray-50 p-4 rounded-lg">
                  <h3 className="font-helvetica-medium text-lg mb-2 flex items-center gap-2">
                    <Sun className="w-5 h-5 text-zinc-500" />
                    {t.sustainability.energy_title}
                  </h3>
                  <p className="text-gray-700">{t.sustainability.energy_desc}</p>
                </div>
                <div className="bg-gray-50 p-4 rounded-lg">
                  <h3 className="font-helvetica-medium text-lg mb-2 flex items-center gap-2">
                    <RefreshCcw className="w-5 h-5 text-zinc-500" />
                    {t.sustainability.program_title}
                  </h3>
                  <p className="text-gray-700">{t.sustainability.program_desc}</p>
                </div>
                <div className="bg-gray-50 p-4 rounded-lg">
                  <h3 className="font-helvetica-medium text-lg mb-2 flex items-center gap-2">
                    <Package className="w-5 h-5 text-brown-500" />
                    {t.sustainability.packaging_title}
                  </h3>
                  <p className="text-gray-700">{t.sustainability.packaging_desc}</p>
                </div>
              </div>
            </section>

            <section>
              <h2 className="text-2xl font-helvetica-medium mb-4 flex items-center gap-2">
                <Flag className="w-6 h-6 text-zinc-500" />
                {t.sustainability.goals_title}
              </h2>
              <ul className="space-y-3 text-gray-700">
                <li className="flex items-center gap-2">
                  <Check className="w-5 h-5 text-zinc-600" />
                  {t.sustainability.goal_1}
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-5 h-5 text-zinc-600" />
                  {t.sustainability.goal_2}
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-5 h-5 text-zinc-600" />
                  {t.sustainability.goal_3}
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-5 h-5 text-zinc-600" />
                  {t.sustainability.goal_4}
                </li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-helvetica-medium mb-4">{t.sustainability.join_title}</h2>
              <p className="text-gray-700">{t.sustainability.join_desc}</p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
