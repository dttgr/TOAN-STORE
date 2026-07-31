'use client';
import React, { useState } from 'react';
import Link from 'next/link';
import { useLanguage } from '@/contexts/LanguageContext';
import { ProductsGrid } from '@/components/ui/products';
import ProductFilter from '@/components/ui/products/ProductFilter';

export default function KidsClothingPage() {
  const { t } = useLanguage();
  const [filterParams, setFilterParams] = useState<Record<string, string>>({
    gender: 'kids',
    category: 'clothing',
  });

  const handleFilterChange = (newFilters: Record<string, string>) => {
    setFilterParams({
      ...newFilters,
      gender: 'kids',
      category: 'clothing',
    });
  };

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <div className="bg-white border-b">
        <div className="toan-container py-8">
          <nav className="text-sm text-gray-600 mb-4">
            <Link href="/" className="hover:text-black">
              Trang chủ
            </Link>
            <span className="mx-2">/</span>
            <Link href="/kids" className="hover:text-black">
              Trẻ em
            </Link>
            <span className="mx-2">/</span>
            <span className="text-black">Quần áo</span>
          </nav>
          <h1 className="text-4xl font-bold mb-2">Quần Áo Trẻ Em</h1>
          <p className="text-gray-600">
            Bộ sưu tập trang phục thể thao và đi học thoáng mát dành cho bé
          </p>
        </div>
      </div>

      <div className="toan-container py-8">
        <div className="flex flex-col lg:flex-row gap-8">
          <aside className="w-full lg:w-64 flex-shrink-0">
            <ProductFilter filterParams={filterParams} onFilterChange={handleFilterChange} />
          </aside>

          <div className="flex-1">
            <ProductsGrid filterParams={filterParams} title="Tất cả sản phẩm quần áo trẻ em" />
          </div>
        </div>
      </div>
    </div>
  );
}
