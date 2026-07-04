'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useLanguage } from '@/contexts/LanguageContext';

interface FAQ {
  id: number;
  question: string;
  answer: string;
  helpfulCount: number;
  categoryId: number;
  categoryName: string;
  categorySlug: string;
}

interface FAQCategory {
  id: number;
  name: string;
  slug: string;
  description?: string;
  icon?: string;
  sectionLinks?: any; // JSON links [{ name: string, href: string }]
}

export default function HelpPage() {
  const { t } = useLanguage();
  const [allFaqs, setAllFaqs] = useState<FAQ[]>([]);
  const [categories, setCategories] = useState<FAQCategory[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/faqs');
      const data = await response.json();

      if (data.success) {
        setAllFaqs(data.data.faqs);
        setCategories(data.data.categories);
      }
    } catch (error) {
      console.error('Error fetching FAQs:', error);
    } finally {
      setLoading(false);
    }
  };

  // Filter categories that have valid section links for the top grid
  const helpSections = categories.filter(
    (cat) => cat.sectionLinks && Array.isArray(cat.sectionLinks) && cat.sectionLinks.length > 0
  );

  // Filter FAQs displayed based on selected category
  const displayedFaqs = selectedCategory
    ? allFaqs.filter((faq) => faq.categoryId === selectedCategory)
    : allFaqs;

  // Filter categories that actually have at least one FAQ associated with them
  const faqCategories = categories.filter((cat) =>
    allFaqs.some((faq) => faq.categoryId === cat.id)
  );

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="toan-container py-12">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-4xl font-bold mb-4">{t.help.title}</h1>
          <p className="text-gray-600 mb-8">{t.help.subtitle}</p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12">
            {helpSections.map((category) => (
              <div key={category.id} className="bg-white rounded-lg p-6 shadow-sm">
                <h2 className="text-xl font-helvetica-medium mb-4">{category.name}</h2>
                <ul className="space-y-2">
                  {(category.sectionLinks as any[]).map((link, idx) => (
                    <li key={idx}>
                      <Link
                        href={link.href}
                        className="text-gray-600 hover:text-black transition-colors"
                      >
                        {link.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div className="bg-white rounded-lg p-8 shadow-sm">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-helvetica-medium">{t.help.faq_title}</h2>
              {faqCategories.length > 0 && (
                <div className="flex gap-2 flex-wrap">
                  <button
                    onClick={() => setSelectedCategory(null)}
                    className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
                      selectedCategory === null
                        ? 'bg-black text-white shadow-sm'
                        : 'bg-white text-zinc-700 border border-zinc-200 hover:bg-zinc-50 hover:border-zinc-900 shadow-2xs'
                    }`}
                  >
                    {t.help.all_btn}
                  </button>
                  {faqCategories.map((cat) => (
                    <button
                      key={cat.id}
                      onClick={() => setSelectedCategory(cat.id)}
                      className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
                        selectedCategory === cat.id
                          ? 'bg-black text-white shadow-sm'
                          : 'bg-white text-zinc-700 border border-zinc-200 hover:bg-zinc-50 hover:border-zinc-900 shadow-2xs'
                      }`}
                    >
                      {cat.name}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {loading ? (
              <p className="text-center text-gray-500 py-8">{t.help.loading}</p>
            ) : displayedFaqs.length > 0 ? (
              <div className="space-y-6">
                {displayedFaqs.map((faq) => (
                  <div key={faq.id} className="border-b border-gray-200 pb-4 last:border-0">
                    <h3 className="font-helvetica-medium mb-2 text-lg">{faq.question}</h3>
                    <p className="text-gray-600 mb-2">{faq.answer.replace(/<[^>]*>/g, '')}</p>
                    <div className="flex items-center gap-4 text-sm text-gray-500">
                      <span className="px-3 py-1 bg-gray-100 rounded-full">{faq.categoryName}</span>
                      {faq.helpfulCount > 0 && (
                        <span>
                          {faq.helpfulCount} {t.help.helpful_suffix}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-center text-gray-500 py-8">{t.help.no_faqs}</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
