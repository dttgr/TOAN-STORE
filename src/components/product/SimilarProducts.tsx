'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { formatCurrency } from '@/lib/utils/date-utils';

interface Product {
  id: number;
  name: string;
  price: number;
  sale_price: number | null;
  slug: string;
  image_url: string | null;
  category: string | null;
}

export function SimilarProducts({ slug }: { slug: string }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchSimilar() {
      try {
        const res = await fetch(`/api/products/${slug}/similar`);
        const json = await res.json();
        if (json.success && json.data) {
          setProducts(json.data);
        }
      } catch (error) {
        console.error('Failed to fetch similar products:', error);
      } finally {
        setLoading(false);
      }
    }
    fetchSimilar();
  }, [slug]);

  if (loading) {
    return (
      <div className="mt-16 border-t pt-10">
        <h3 className="text-2xl font-helvetica-display mb-6">You Might Also Like</h3>
        <div className="flex gap-4 overflow-x-auto pb-4 hide-scrollbar">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="min-w-[280px] w-[280px] h-[350px] bg-zinc-100 animate-pulse rounded-md"
            />
          ))}
        </div>
      </div>
    );
  }

  if (products.length === 0) return null;

  return (
    <div className="mt-16 border-t border-zinc-200 pt-10">
      <h3 className="text-2xl font-helvetica-display text-toan-black mb-6 uppercase tracking-wide">
        You Might Also Like
      </h3>
      <div className="flex gap-4 overflow-x-auto pb-8 hide-scrollbar snap-x">
        {products.map((product) => {
          const hasDiscount = product.sale_price !== null && product.sale_price < product.price;
          const discountPercent = hasDiscount
            ? Math.round(((product.price - product.sale_price!) / product.price) * 100)
            : 0;

          return (
            <Link
              key={product.id}
              href={`/products/${product.slug || product.id}`}
              className="min-w-[280px] w-[280px] group flex flex-col snap-start"
            >
              <div className="relative aspect-[4/5] bg-[#f6f6f6] overflow-hidden rounded-md mb-3">
                {product.image_url ? (
                  <Image
                    src={product.image_url}
                    alt={product.name}
                    fill
                    className="object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-zinc-400">
                    No Image
                  </div>
                )}
                {hasDiscount && (
                  <div className="absolute left-2 top-2 z-10 bg-red-600 px-2 py-1 text-xs font-bold text-white rounded shadow-sm">
                    -{discountPercent}%
                  </div>
                )}
              </div>
              <div className="flex flex-col">
                <span className="text-sm text-[#707072] font-medium">
                  {product.category || 'Shoes'}
                </span>
                <span className="font-helvetica-medium text-toan-black truncate mt-1 group-hover:underline">
                  {product.name}
                </span>
                <div className="mt-1 flex items-center gap-2">
                  {hasDiscount ? (
                    <>
                      <span className="font-helvetica-medium text-toan-black">
                        {formatCurrency(product.sale_price!)}
                      </span>
                      <span className="text-sm text-[#707072] line-through">
                        {formatCurrency(product.price)}
                      </span>
                    </>
                  ) : (
                    <span className="font-helvetica-medium text-toan-black">
                      {formatCurrency(product.price)}
                    </span>
                  )}
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
