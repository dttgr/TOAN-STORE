'use client';

import { useEffect, useState } from 'react';
import ProductCard from '@/components/ui/products/ProductCard';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { Sparkles } from 'lucide-react';

interface Product {
  id: number;
  name: string;
  category: string;
  price: number;
  sale_price?: number;
  image_url: string;
  slug: string;
  is_new_arrival?: boolean | number;
}

/**
 * Personalized Homepage Category Section (#23 - ML Personalization)
 *
 * Strategy:
 * 1. Read user's recently_viewed products from localStorage
 * 2. Extract the most viewed category_id or category
 * 3. Fetch products in that category from the API
 * 4. Show a personalized section "Recommended For You"
 * 5. Falls back gracefully if no history
 */
export default function PersonalizedSection() {
  const { user } = useAuth();
  const { language } = useLanguage();
  const [products, setProducts] = useState<Product[]>([]);
  const [topCategory, setTopCategory] = useState<string>('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadPersonalized() {
      try {
        // 1. Read recently viewed from localStorage
        const stored = localStorage.getItem('recently_viewed');
        if (!stored) {
          setLoading(false);
          return;
        }
        const viewed: Array<{ id: string | number; category: string }> = JSON.parse(stored);
        if (!Array.isArray(viewed) || viewed.length === 0) {
          setLoading(false);
          return;
        }

        // 2. Find the most frequent category in view history
        const categoryCounts: Record<string, number> = {};
        viewed.forEach((p) => {
          if (p.category) {
            categoryCounts[p.category] = (categoryCounts[p.category] || 0) + 1;
          }
        });
        const sortedCategories = Object.entries(categoryCounts).sort((a, b) => b[1] - a[1]);
        if (sortedCategories.length === 0) {
          setLoading(false);
          return;
        }
        const bestCategory = sortedCategories[0][0];
        setTopCategory(bestCategory);

        // 3. Fetch products in that category (exclude already viewed)
        const viewedIds = viewed.map((p) => Number(p.id));
        const res = await fetch(
          `/api/products?category=${encodeURIComponent(bestCategory)}&limit=8`,
          { cache: 'no-store' }
        );
        const data = await res.json();

        if (data.success || data.data || Array.isArray(data.products)) {
          const rawProducts: Product[] = data.data || data.products || [];
          // Filter out already viewed products for freshness
          const filtered = rawProducts.filter((p) => !viewedIds.includes(Number(p.id)));
          setProducts(filtered.slice(0, 4));
        }
      } catch (e) {
        console.error('[PersonalizedSection] Error:', e);
      } finally {
        setLoading(false);
      }
    }
    loadPersonalized();
  }, []);

  // Don't show if no personalized content
  if (loading || products.length === 0) return null;

  return (
    <section className="py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 bg-indigo-50 rounded-xl">
          <Sparkles className="w-5 h-5 text-indigo-600" />
        </div>
        <div>
          <h2 className="text-2xl font-black tracking-tight uppercase">
            {language === 'vi' ? 'Dành Riêng Cho Bạn' : 'Recommended For You'}
          </h2>
          <p className="text-sm text-zinc-500">
            {language === 'vi'
              ? `Dựa trên sở thích của bạn với "${topCategory}"`
              : `Based on your interest in "${topCategory}"`}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {products.map((product) => {
          const originalPrice = Number(product.price || 0);
          const activePrice = Number(product.sale_price || 0);
          const hasDiscount = activePrice > 0 && activePrice < originalPrice;

          return (
            <ProductCard
              key={product.id}
              id={String(product.id)}
              slug={product.slug}
              name={product.name}
              category={product.category}
              price={hasDiscount ? originalPrice : activePrice || originalPrice}
              sale_price={hasDiscount ? activePrice : undefined}
              image_url={product.image_url}
              is_new_arrival={Boolean(product.is_new_arrival)}
            />
          );
        })}
      </div>
    </section>
  );
}
