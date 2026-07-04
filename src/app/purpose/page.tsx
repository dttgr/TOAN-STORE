'use client';

import React from 'react';
import { Target, Heart, Zap, Scale, Leaf, Users, Activity } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';

export default function PurposePage() {
  const { t } = useLanguage();

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="toan-container py-12">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-4xl font-bold mb-6">{t.purpose.title}</h1>

          <div className="bg-white rounded-lg p-8 shadow-sm space-y-6">
            <section>
              <h2 className="text-2xl font-helvetica-medium mb-4 flex items-center gap-2">
                <Target className="w-6 h-6 text-black" />
                {t.purpose.mission_title}
              </h2>
              <p className="text-gray-700 leading-relaxed">{t.purpose.mission_desc}</p>
            </section>

            <section>
              <h2 className="text-2xl font-helvetica-medium mb-4 flex items-center gap-2">
                <Heart className="w-6 h-6 text-zinc-500" />
                {t.purpose.values_title}
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-gray-50 p-4 rounded-lg">
                  <h3 className="font-helvetica-medium text-lg mb-2 flex items-center gap-2">
                    <Zap className="w-5 h-5 text-zinc-500" />
                    {t.purpose.innovation_title}
                  </h3>
                  <p className="text-gray-700">{t.purpose.innovation_desc}</p>
                </div>
                <div className="bg-gray-50 p-4 rounded-lg">
                  <h3 className="font-helvetica-medium text-lg mb-2 flex items-center gap-2">
                    <Scale className="w-5 h-5 text-zinc-500" />
                    {t.purpose.equality_title}
                  </h3>
                  <p className="text-gray-700">{t.purpose.equality_desc}</p>
                </div>
                <div className="bg-gray-50 p-4 rounded-lg">
                  <h3 className="font-helvetica-medium text-lg mb-2 flex items-center gap-2">
                    <Leaf className="w-5 h-5 text-zinc-500" />
                    {t.purpose.sustainability_title}
                  </h3>
                  <p className="text-gray-700">{t.purpose.sustainability_desc}</p>
                </div>
                <div className="bg-gray-50 p-4 rounded-lg">
                  <h3 className="font-helvetica-medium text-lg mb-2 flex items-center gap-2">
                    <Users className="w-5 h-5 text-zinc-500" />
                    {t.purpose.community_title}
                  </h3>
                  <p className="text-gray-700">{t.purpose.community_desc}</p>
                </div>
              </div>
            </section>

            <section>
              <h2 className="text-2xl font-helvetica-medium mb-4 flex items-center gap-2">
                <Activity className="w-6 h-6 text-zinc-500" />
                {t.purpose.impact_title}
              </h2>
              <p className="text-gray-700 leading-relaxed">{t.purpose.impact_desc}</p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
