'use client';
import React from 'react';
import Link from 'next/link';

export default function DynamicHelpPage() {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="text-center">
        <h1 className="text-2xl font-bold mb-4">Trang Trợ Giúp</h1>
        <p className="text-gray-600 mb-6">Nội dung đang được cập nhật...</p>
        <Link href="/help" className="text-indigo-600 hover:underline">
          {' '}
          Quay lại{' '}
        </Link>
      </div>
    </div>
  );
}
