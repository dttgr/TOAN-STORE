'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { toast } from 'react-hot-toast';

export default function ContactPage() {
  const { t } = useLanguage();
  const { user } = useAuth();
  const [siteSettings, setSiteSettings] = useState<any>(null);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
  });
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    fetch('/api/site-data')
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.data?.settings) {
          setSiteSettings(data.data.settings);
        }
      })
      .catch(console.error);
  }, []);

  // Clear form when user logs out
  useEffect(() => {
    if (!user) {
      setFormData({
        name: '',
        email: '',
        subject: '',
        message: '',
      });
      setSubmitted(false);
    }
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(false);

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || data.message || t.contact.error_send);
      }

      setSubmitted(true);
      setFormData({ name: '', email: '', subject: '', message: '' });
      setTimeout(() => setSubmitted(false), 5000);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t.contact.error_generic);
    }
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="toan-container py-12">
        <div className="max-w-3xl mx-auto">
          <Link href="/help" className="text-gray-600 hover:text-black mb-4 inline-block">
            {t.contact.back_to_help}
          </Link>

          <h1 className="text-4xl font-bold mb-6">{t.contact.title}</h1>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
            <div className="bg-white rounded-lg p-6 shadow-sm min-h-[220px] flex flex-col justify-between">
              <h2 className="text-xl font-helvetica-medium mb-4">{t.contact.info_title}</h2>
              {!siteSettings ? (
                <div className="space-y-4 animate-pulse py-2">
                  <div className="space-y-1">
                    <div className="h-3 bg-gray-200 rounded w-16" />
                    <div className="h-4 bg-gray-200 rounded w-48" />
                  </div>
                  <div className="space-y-1">
                    <div className="h-3 bg-gray-200 rounded w-16" />
                    <div className="h-4 bg-gray-200 rounded w-32" />
                  </div>
                  <div className="space-y-1">
                    <div className="h-3 bg-gray-200 rounded w-24" />
                    <div className="h-4 bg-gray-200 rounded w-56" />
                  </div>
                </div>
              ) : (
                <div className="space-y-3 text-gray-700">
                  <div>
                    <p className="font-medium text-xs text-zinc-500 uppercase">Email:</p>
                    <a
                      href={`mailto:${siteSettings.store_email}`}
                      className="text-black hover:underline font-medium"
                    >
                      {siteSettings.store_email}
                    </a>
                  </div>
                  <div>
                    <p className="font-medium text-xs text-zinc-500 uppercase">Hotline:</p>
                    <a
                      href={`tel:${siteSettings.store_phone}`}
                      className="text-black hover:underline font-medium"
                    >
                      {siteSettings.store_phone}
                    </a>
                  </div>
                  <div>
                    <p className="font-medium text-xs text-zinc-500 uppercase">
                      {t.contact.working_hours}
                    </p>
                    <p className="font-medium text-zinc-800">
                      {siteSettings.store_working_hours || 'Thứ 2 - Chủ Nhật: 8:00 - 22:00'}
                    </p>
                  </div>
                </div>
              )}
            </div>

            <div className="bg-white rounded-lg p-6 shadow-sm">
              <h2 className="text-xl font-helvetica-medium mb-4">{t.contact.find_store_title}</h2>
              <p className="text-gray-700 mb-4">{t.contact.find_store_desc}</p>
              <Link
                href="/store"
                className="inline-block px-4 py-2 bg-black text-white rounded-lg hover:bg-gray-800 transition"
              >
                {t.contact.find_store_btn}
              </Link>
            </div>
          </div>

          <div className="bg-white rounded-lg p-8 shadow-sm">
            <h2 className="text-2xl font-helvetica-medium mb-6">{t.contact.send_message_title}</h2>

            {submitted ? (
              <div className="bg-emerald-50 border border-emerald-100 rounded-lg p-4 mb-6">
                <p className="text-emerald-800 font-medium">{t.contact.success_message}</p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label htmlFor="name" className="block text-sm font-medium mb-2">
                    {t.contact.name_label}
                  </label>
                  <input
                    type="text"
                    id="name"
                    name="name"
                    required
                    value={formData.name}
                    onChange={handleChange}
                    autoComplete="off"
                    className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-black focus:border-transparent"
                  />
                </div>

                <div>
                  <label htmlFor="email" className="block text-sm font-medium mb-2">
                    {t.contact.email_label}
                  </label>
                  <input
                    type="email"
                    id="email"
                    name="email"
                    required
                    value={formData.email}
                    onChange={handleChange}
                    autoComplete="off"
                    className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-black focus:border-transparent"
                  />
                </div>

                <div>
                  <label htmlFor="subject" className="block text-sm font-medium mb-2">
                    {t.contact.subject_label}
                  </label>
                  <select
                    id="subject"
                    name="subject"
                    required
                    value={formData.subject}
                    onChange={handleChange}
                    autoComplete="off"
                    className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-black focus:border-transparent"
                  >
                    <option value="">{t.contact.select_subject}</option>
                    <option value="order">{t.contact.subject_order}</option>
                    <option value="product">{t.contact.subject_product}</option>
                    <option value="shipping">{t.contact.subject_shipping}</option>
                    <option value="return">{t.contact.subject_return}</option>
                    <option value="other">{t.contact.subject_other}</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="message" className="block text-sm font-medium mb-2">
                    {t.contact.message_label}
                  </label>
                  <textarea
                    id="message"
                    name="message"
                    required
                    rows={6}
                    value={formData.message}
                    onChange={handleChange}
                    autoComplete="off"
                    className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-black focus:border-transparent"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full md:w-auto px-8 py-3 bg-black text-white rounded-lg font-medium hover:bg-gray-800 transition"
                >
                  {t.contact.send_btn}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
