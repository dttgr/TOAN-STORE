'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { dictionary, Locale } from '@/lib/utils/dictionary';

/**
 * LanguageContextType: Kiểu dữ liệu chứa state ngôn ngữ hiện tại và từ điển dịch.
 */
interface LanguageContextType {
  language: Locale; // Mã ngôn ngữ hiện tại ('vi' hoặc 'en')
  setLanguage: (lang: Locale) => void; // Hàm đổi ngôn ngữ
  t: (typeof dictionary)['vi']; // Object `t` chứa bộ từ vựng đã được map tự động theo ngôn ngữ đang chọn
}

// Khởi tạo Context
export const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

/**
 * LanguageProvider: Bao bọc ứng dụng để cung cấp hệ thống Đa Ngôn Ngữ (i18n).
 * Đọc cài đặt ngôn ngữ từ localStorage khi load trang và tự động gióng 't' vào đúng bộ từ điển `vi` hoặc `en`.
 */
interface LanguageProviderProps {
  children: React.ReactNode;
  defaultLanguage?: Locale;
}

export function LanguageProvider({ children, defaultLanguage = 'vi' }: LanguageProviderProps) {
  const [language, setLanguageState] = useState<Locale>(defaultLanguage);

  useEffect(() => {
    const saved = localStorage.getItem('language') as Locale;
    if (saved && (saved === 'vi' || saved === 'en')) {
      if (saved !== language) {
        setLanguageState(saved);
      }
      if (typeof document !== 'undefined') {
        const hasCookie = document.cookie.split('; ').some((row) => row.startsWith('language='));
        const currentCookieValue = document.cookie
          .split('; ')
          .find((row) => row.startsWith('language='))
          ?.split('=')[1];
        if (!hasCookie || currentCookieValue !== saved) {
          document.cookie = `language=${saved}; path=/; max-age=31536000; SameSite=Lax`;
        }
      }
    }
  }, [language]);

  const setLanguage = (lang: Locale) => {
    setLanguageState(lang);
    localStorage.setItem('language', lang);
    if (typeof document !== 'undefined') {
      document.cookie = `language=${lang}; path=/; max-age=31536000; SameSite=Lax`;
      window.location.reload();
    }
  };

  const t = dictionary[language] || dictionary[defaultLanguage] || dictionary.vi;

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}
