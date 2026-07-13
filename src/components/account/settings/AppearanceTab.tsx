'use client';

import React, { useEffect, useState } from 'react';

interface AppearanceTabProps {
  currentLang: string;
  setLanguage: (lang: 'vi' | 'en') => void;
  t: any;
}

type ThemeMode = 'light' | 'dark' | 'system';

const THEME_KEY = 'toan_theme';

function applyTheme(mode: ThemeMode) {
  const prefersDark =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-color-scheme: dark)').matches;
  const useDark = mode === 'dark' || (mode === 'system' && prefersDark);

  document.documentElement.classList.toggle('dark', useDark);
  document.documentElement.style.colorScheme = useDark ? 'dark' : 'light';
}

export default function AppearanceTab({ currentLang, setLanguage, t }: AppearanceTabProps) {
  const [themeMode, setThemeMode] = useState<ThemeMode>('light');
  const isEn = currentLang === 'en';

  useEffect(() => {
    const savedTheme = (localStorage.getItem(THEME_KEY) as ThemeMode | null) || 'light';
    const normalizedTheme: ThemeMode = ['light', 'dark', 'system'].includes(savedTheme)
      ? savedTheme
      : 'light';

    setThemeMode(normalizedTheme);
    applyTheme(normalizedTheme);

    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onSystemThemeChange = () => {
      if ((localStorage.getItem(THEME_KEY) || 'light') === 'system') {
        applyTheme('system');
      }
    };

    media.addEventListener('change', onSystemThemeChange);
    return () => media.removeEventListener('change', onSystemThemeChange);
  }, []);

  const handleThemeChange = (mode: ThemeMode) => {
    setThemeMode(mode);
    localStorage.setItem(THEME_KEY, mode);
    applyTheme(mode);
  };

  return (
    <div className="text-black dark:text-white">
      <h2 className="text-2xl font-semibold mb-6">{t.common.appearance}</h2>
      <div className="space-y-6">
        <div>
          <label className="block text-sm font-medium mb-3">{isEn ? 'Theme' : 'Giao diện'}</label>
          <div className="grid grid-cols-3 gap-2">
            {[
              { value: 'light', label: isEn ? 'Light' : 'Sáng' },
              { value: 'dark', label: isEn ? 'Dark' : 'Tối' },
              { value: 'system', label: isEn ? 'System' : 'Hệ thống' },
            ].map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => handleThemeChange(option.value as ThemeMode)}
                className={`px-3 py-3 rounded-lg border text-sm font-bold transition-colors ${
                  themeMode === option.value
                    ? 'bg-black text-white border-black dark:bg-white dark:text-black dark:border-white'
                    : 'bg-white text-black border-gray-300 hover:bg-gray-50 dark:bg-black dark:text-white dark:border-zinc-700 dark:hover:bg-zinc-900'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium mb-3">{t.common.language}</label>
          <select
            value={currentLang}
            onChange={(e) => setLanguage(e.target.value as any)}
            className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:ring-2 focus:ring-black outline-none bg-white text-black dark:bg-black dark:text-white dark:border-zinc-700 dark:focus:ring-white"
          >
            <option value="vi">Tiếng Việt</option>
            <option value="en">English</option>
          </select>
        </div>

        <div className="p-4 border rounded-lg border-gray-200 dark:border-zinc-700">
          <h3 className="font-medium mb-3">
            {isEn ? 'Accessibility' : 'Trợ năng (Accessibility)'}
          </h3>
          <div className="space-y-4">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                defaultChecked={
                  typeof window !== 'undefined' && localStorage.getItem('highContrast') === 'true'
                }
                onChange={(e) => {
                  document.documentElement.classList.toggle('high-contrast', e.target.checked);
                  localStorage.setItem('highContrast', String(e.target.checked));
                }}
                className="w-4 h-4"
              />
              <div>
                <span className="text-sm font-medium">
                  {isEn ? 'High contrast mode' : 'Chế độ tương phản cao'}
                </span>
                <p className="text-xs text-gray-500 dark:text-zinc-400">
                  {isEn
                    ? 'Increase contrast for text and borders to make them easier to read'
                    : 'Tăng độ tương phản cho văn bản và viền để dễ đọc hơn'}
                </p>
              </div>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                defaultChecked={
                  typeof window !== 'undefined' &&
                  localStorage.getItem('colorBlindFriendly') === 'true'
                }
                onChange={(e) => {
                  document.documentElement.classList.toggle(
                    'color-blind-friendly',
                    e.target.checked
                  );
                  localStorage.setItem('colorBlindFriendly', String(e.target.checked));
                }}
                className="w-4 h-4"
              />
              <div>
                <span className="text-sm font-medium">
                  {isEn ? 'Monochrome mode' : 'Chế độ đơn sắc'}
                </span>
                <p className="text-xs text-gray-500 dark:text-zinc-400">
                  {isEn
                    ? 'Reduce reliance on colors, prioritizing boldness and contrast'
                    : 'Giảm phụ thuộc vào màu sắc, ưu tiên độ đậm và tương phản'}
                </p>
              </div>
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}
