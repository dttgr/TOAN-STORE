import DOMPurify from 'isomorphic-dompurify';
import React from 'react';

interface SafeHtmlProps {
  html: string;
  className?: string;
  as?: keyof JSX.IntrinsicElements;
}

export default function SafeHtml({ html, className = '', as: Component = 'div' }: SafeHtmlProps) {
  // DOMPurify tự động loại bỏ <script>, iframe độc hại và các event (onclick, onerror)
  const cleanHtml = DOMPurify.sanitize(html || '');

  return <Component className={className} dangerouslySetInnerHTML={{ __html: cleanHtml }} />;
}
