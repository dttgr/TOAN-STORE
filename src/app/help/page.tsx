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

const EN_TRANSLATIONS = {
  categories: {
    order: 'Ordering',
    shipping: 'Shipping',
    payment: 'Payment',
    returns: 'Returns & Refunds',
    products: 'Products',
    'don-hang': 'Orders',
    'tai-khoan': 'Account',
    'lien-he': 'Contact',
    // Fallbacks
    'Đặt hàng': 'Ordering',
    'Vận chuyển': 'Shipping',
    'Thanh toán': 'Payment',
    'Đổi trả': 'Returns & Refunds',
    'Sản phẩm': 'Products',
    'Đơn Hàng': 'Orders',
    'Tài Khoản': 'Account',
    'Liên Hệ': 'Contact',
  },
  links: {
    '/help/payment-options': 'Payment Options',
    '/gift-card-balance': 'Gift Card Balance',
    '/help/size-guide': 'Size Guide',
    '/help/warranty': 'Warranty Policy',
    '/orders': 'Order Status',
    '/help/shipping-delivery': 'Shipping & Delivery',
    '/help/returns': 'Returns',
    '/help/order-cancellation': 'Order Cancellation',
    '/account/settings': 'Manage Account',
    '/sign-up': 'Become a Member',
    '/help/contact': 'Contact Us',
    '/store': 'Find a Store',
  },
  faqs: [
    {
      q: 'Làm thế nào để đặt hàng ?',
      enQ: 'How do I place an order?',
      enA: 'You can easily place an order online through our website. Browse products, add them to your cart, and proceed to checkout.',
    },
    {
      q: 'Tôi có thể hủy đơn hàng không ?',
      enQ: 'Can I cancel my order?',
      enA: 'You can cancel your order within 24 hours of placing it, as long as it has not been confirmed or shipped.',
    },
    {
      q: 'Thời gian giao hàng là bao lâu ?',
      enQ: 'How long does delivery take?',
      enA: 'Standard delivery takes 1-2 business days for Hanoi and Ho Chi Minh City, and 3-5 business days for other provinces.',
    },
    {
      q: 'Chi phí vận chuyển là bao nhiêu ?',
      enQ: 'How much is the shipping fee?',
      enA: 'Shipping is free for orders over 1,000,000 ₫. For orders under 1,000,000 ₫, a standard shipping fee of 30,000 ₫ applies.',
    },
    {
      q: 'Có những phương thức thanh toán nào ?',
      enQ: 'What payment methods are accepted?',
      enA: 'We support Cash on Delivery (COD), Direct Bank Transfer, and mobile e-wallets (MoMo, ZaloPay).',
    },
    {
      q: 'Chính sách đổi trả như thế nào ?',
      enQ: 'What is the return policy?',
      enA: 'Products can be returned within 30 days of receipt if they are intact, unused, and in their original packaging with tags.',
    },
    {
      q: 'Làm sao để kiểm tra sản phẩm chính hãng ?',
      enQ: 'How can I verify genuine products?',
      enA: 'All products at TOAN Store are 100% genuine Nike items, shipped in original boxes with official warranties.',
    },
  ],
};

export default function HelpPage() {
  const { t, language } = useLanguage();
  const [allFaqs, setAllFaqs] = useState<FAQ[]>([]);
  const [categories, setCategories] = useState<FAQCategory[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  const isEn = language === 'en';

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
                <h2 className="text-xl font-helvetica-medium mb-4">
                  {isEn
                    ? EN_TRANSLATIONS.categories[
                        category.slug as keyof typeof EN_TRANSLATIONS.categories
                      ] || category.name
                    : category.name}
                </h2>
                <ul className="space-y-2">
                  {(category.sectionLinks as any[]).map((link, idx) => (
                    <li key={idx}>
                      <Link
                        href={link.href}
                        className="text-gray-600 hover:text-black transition-colors"
                      >
                        {isEn
                          ? EN_TRANSLATIONS.links[
                              link.href as keyof typeof EN_TRANSLATIONS.links
                            ] || link.name
                          : link.name}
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
                      {isEn
                        ? EN_TRANSLATIONS.categories[
                            cat.slug as keyof typeof EN_TRANSLATIONS.categories
                          ] || cat.name
                        : cat.name}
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
                    <h3 className="font-helvetica-medium mb-2 text-lg">
                      {(() => {
                        if (isEn) {
                          const tr = EN_TRANSLATIONS.faqs.find((f) => f.q === faq.question);
                          return tr ? tr.enQ : faq.question;
                        }
                        return faq.question;
                      })()}
                    </h3>
                    <p className="text-gray-600 mb-2">
                      {(() => {
                        const cleanAnswer = faq.answer.replace(/<[^>]*>/g, '');
                        if (isEn) {
                          const tr = EN_TRANSLATIONS.faqs.find((f) => f.q === faq.question);
                          return tr ? tr.enA : cleanAnswer;
                        }
                        return cleanAnswer;
                      })()}
                    </p>
                    <div className="flex items-center gap-4 text-sm text-gray-500">
                      <span className="px-3 py-1 bg-gray-100 rounded-full">
                        {isEn
                          ? EN_TRANSLATIONS.categories[
                              faq.categorySlug as keyof typeof EN_TRANSLATIONS.categories
                            ] || faq.categoryName
                          : faq.categoryName}
                      </span>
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
