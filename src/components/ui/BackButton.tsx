'use client';

import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { useLanguage } from '@/contexts/LanguageContext';

interface BackButtonProps {
  href?: string;
  label?: string;
  className?: string;
}

export default function BackButton({ href, label, className = '' }: BackButtonProps) {
  const router = useRouter();
  const { language, t } = useLanguage();

  const displayLabel = label || (language === 'en' ? 'Back' : 'Quay lại');

  if (href) {
    return (
      <Link
        href={href}
        className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-200 text-xs font-bold transition-all shadow-2xs ${className}`}
      >
        <ArrowLeft size={16} />
        <span>{displayLabel}</span>
      </Link>
    );
  }

  return (
    <button
      onClick={() => router.back()}
      className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-200 text-xs font-bold transition-all shadow-2xs ${className}`}
    >
      <ArrowLeft size={16} />
      <span>{displayLabel}</span>
    </button>
  );
}
