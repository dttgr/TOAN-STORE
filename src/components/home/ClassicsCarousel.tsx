'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from '@/components/ui/Carousel';
import { useLanguage } from '@/contexts/LanguageContext';
import { fetchWithTimeout } from '@/lib/http/fetch-with-timeout';

interface ClassicProductProps {
  imageUrl: string;
  name: string;
  link: string;
}

const ClassicProduct = ({ imageUrl, name, link }: ClassicProductProps) => {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  return (
    <Link href={link} className="flex flex-col items-center">
      <div className="relative h-[200px] w-[200px] bg-[#111] rounded-md overflow-hidden">
        {isMounted && <Image src={imageUrl} alt={name} fill className="object-contain p-2" />}
      </div>
      <p className="mt-3 text-sm font-helvetica text-center">{name}</p>
    </Link>
  );
};

const ClassicsCarousel = () => {
  const { t, language } = useLanguage();
  const [products, setProducts] = useState<
    Array<{
      id: number;
      name: string;
      imageUrl: string;
      link: string;
    }>
  >([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Fetch products from database
    fetchWithTimeout('/api/products?limit=10', {}, 5000)
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.products) {
          const formattedProducts = data.products.map((p: any) => ({
            id: p.id,
            name: p.name,
            imageUrl:
              p.image_url ||
              'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIyMDAiIGhlaWdodD0iMjAwIiB2aWV3Qm94PSIwIDAgMjAwIDIwMCI+PHJlY3Qgd2lkdGg9IjIwMCIgaGVpZ2h0PSIyMDAiIGZpbGw9IiNmMmYyZjIiLz48dGV4dCB4PSI1MCUiIHk9IjUwJSIgZG9taW5hbnQtYmFzZWxpbmU9Im1pZGRsZSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTQiIGZpbGw9IiM5OTkiPk5vIEltYWdlPC90ZXh0Pjwvc3ZnPg==',
            link: `/products/${p.slug || p.id}`,
          }));
          setProducts(formattedProducts);
        }
        setLoading(false);
      })
      .catch((err) => {
        if (!(err instanceof Error) || err.name !== 'AbortError') {
          console.error('Failed to load products:', err);
        }
        setLoading(false);
      });
  }, []);

  // Fallback static data if no products loaded
  const displayProducts =
    products.length > 0
      ? products
      : [
          {
            id: 0,
            name: 'Air Max',
            imageUrl: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&q=80',
            link: '/search?q=Air%20Max',
          },
          {
            id: 1,
            name: 'Blazer',
            imageUrl: 'https://images.unsplash.com/photo-1549298916-b41d501d3772?w=800&q=80',
            link: '/search?q=Blazer',
          },
          {
            id: 2,
            name: 'Air Jordan 1',
            imageUrl: 'https://images.unsplash.com/photo-1552346154-21d32810aba3?w=800&q=80',
            link: '/search?q=Air%20Jordan%201',
          },
          {
            id: 3,
            name: 'Dunk',
            imageUrl: 'https://images.unsplash.com/photo-1608231387042-66d1773070a5?w=800&q=80',
            link: '/search?q=Dunk',
          },
          {
            id: 4,
            name: 'Air Force 1',
            imageUrl: 'https://images.unsplash.com/photo-1491553895911-0055eca6402d?w=800&q=80',
            link: '/search?q=Air%20Force%201',
          },
        ];

  const fontClass = language === 'vi' ? 'font-bold' : 'font-toan-heading';

  return (
    <section className="toan-container py-10">
      <div className="mb-8">
        <h2 className={`text-2xl ${fontClass} mb-2 uppercase`}>{t.common.product || 'SẢN PHẨM'}</h2>
      </div>

      {loading ? (
        <div className="text-center py-8">Đang tải...</div>
      ) : (
        <div className="relative">
          <Carousel
            opts={{
              align: 'start',
              loop: true,
            }}
            className="w-full"
          >
            <CarouselContent>
              {displayProducts.map((product) => (
                <CarouselItem key={product.id} className="basis-1/2 md:basis-1/3 lg:basis-1/5">
                  <ClassicProduct
                    imageUrl={product.imageUrl}
                    name={product.name}
                    link={product.link}
                  />
                </CarouselItem>
              ))}
            </CarouselContent>
            <CarouselPrevious className="left-0 hidden md:flex" />
            <CarouselNext className="right-0 hidden md:flex" />
          </Carousel>
        </div>
      )}
    </section>
  );
};

export default ClassicsCarousel;
