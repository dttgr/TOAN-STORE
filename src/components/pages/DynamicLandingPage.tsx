'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Button } from '@/components/ui/Button';
import {
  Footprints,
  Shirt,
  Backpack,
  Dumbbell,
  Trophy,
  Timer,
  Baby,
  School,
  Heart,
  Star,
  Zap,
  ShoppingBag,
  type LucideIcon,
} from 'lucide-react';

// ============================================================================
// Types
// ============================================================================

interface SectionItem {
  id: number;
  title: string;
  subtitle: string | null;
  image_url: string | null;
  mobile_image_url: string | null;
  link_url: string | null;
  link_text: string | null;
  badge_text: string | null;
  icon: string | null;
  extra_data: any;
  display_order: number;
}

interface PageSectionsData {
  hero_slide?: SectionItem[];
  featured_collection?: SectionItem[];
  category_card?: SectionItem[];
  athlete_card?: SectionItem[];
  banner_cta?: SectionItem[];
}

interface DynamicPageProps {
  pageSlug: string;
  heroTitle?: string;
  heroSubtitle?: string;
  showCategories?: boolean;
  showFeatured?: boolean;
  showAthletes?: boolean;
}

// ============================================================================
// Helper: Get Lucide Icon by name (Tree-shakeable)
// ============================================================================

const ICON_MAP: Record<string, LucideIcon> = {
  Footprints,
  Shirt,
  Backpack,
  Dumbbell,
  Trophy,
  Timer,
  Baby,
  School,
  Heart,
  Star,
  Zap,
  ShoppingBag,
};

function getLucideIcon(iconName: string | null): React.ReactNode {
  if (!iconName) return null;
  const Icon = ICON_MAP[iconName];
  if (!Icon) return null;
  return <Icon className="w-8 h-8" />;
}

// ============================================================================
// Hero Carousel Component
// ============================================================================

function HeroCarousel({ slides }: { slides: SectionItem[] }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    if (slides.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % slides.length);
    }, 5000);
    return () => clearInterval(interval);
  }, [slides.length]);

  if (slides.length === 0) return null;

  return (
    <div className="relative w-full h-[500px] md:h-[600px] overflow-hidden">
      {isMounted &&
        slides.map((slide, index) => (
          <div
            key={slide.id}
            className={`absolute inset-0 transition-opacity duration-1000 ${
              index === currentIndex
                ? 'opacity-100 z-10 pointer-events-auto'
                : 'opacity-0 z-0 pointer-events-none'
            }`}
          >
            {(slide.image_url || slide.mobile_image_url) && (
              <>
                {/* Desktop Banner Image */}
                <Image
                  src={slide.image_url || slide.mobile_image_url!}
                  alt={slide.title}
                  fill
                  className={`object-cover ${slide.mobile_image_url ? 'hidden md:block' : ''}`}
                  priority={index === 0}
                />
                {/* Mobile Banner Image */}
                {slide.mobile_image_url && (
                  <Image
                    src={slide.mobile_image_url}
                    alt={slide.title}
                    fill
                    className="object-cover md:hidden"
                    priority={index === 0}
                  />
                )}
              </>
            )}
          </div>
        ))}
      <div className="absolute inset-0 bg-black/20" />
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="text-center p-6 bg-white/90 backdrop-blur-sm max-w-lg rounded-lg shadow-xl">
          <h1 className="text-5xl md:text-6xl font-bold uppercase mb-4 text-black">
            {slides[currentIndex]?.title}
          </h1>
          {slides[currentIndex]?.subtitle && (
            <p className="font-helvetica mb-6 text-lg text-gray-700">
              {slides[currentIndex].subtitle}
            </p>
          )}
          {slides[currentIndex]?.link_url && (
            <Link href={slides[currentIndex].link_url!}>
              <Button className="rounded-full" size="lg">
                {slides[currentIndex].link_text || 'Shop Now'}
              </Button>
            </Link>
          )}
        </div>
      </div>

      {/* Carousel Indicators */}
      {slides.length > 1 && (
        <div className="absolute bottom-6 left-1/2 transform -translate-x-1/2 flex space-x-2">
          {slides.map((_, index) => (
            <button
              key={index}
              onClick={() => setCurrentIndex(index)}
              className={`w-3 h-3 rounded-full transition-all duration-300 ${
                index === currentIndex ? 'bg-white' : 'bg-white/50'
              }`}
              aria-label={`Go to slide ${index + 1}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// ============================================================================
// Category Grid Component
// ============================================================================

function CategoryGrid({ categories }: { categories: SectionItem[] }) {
  if (categories.length === 0) return null;

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
      <h2 className="text-3xl font-bold mb-8 text-center">Shop by Category</h2>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {categories.map((cat) => (
          <Link key={cat.id} href={cat.link_url || '#'}>
            <div className="text-center p-6 border border-gray-200 rounded-lg hover:border-black hover:shadow-lg transition-all duration-300 group">
              <div className="flex justify-center mb-3 group-hover:scale-110 transition-transform duration-300">
                {getLucideIcon(cat.icon)}
              </div>
              <h3 className="font-helvetica-medium text-lg mb-1">{cat.title}</h3>
              {cat.badge_text && <p className="text-sm text-gray-600">{cat.badge_text} items</p>}
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

// ============================================================================
// Featured Collections Component
// ============================================================================

function FeaturedCollections({ collections }: { collections: SectionItem[] }) {
  const [isMounted, setIsMounted] = useState(false);
  useEffect(() => setIsMounted(true), []);

  if (collections.length === 0) return null;

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
      <h2 className="text-3xl font-bold mb-12 text-center">Featured Collections</h2>
      <div
        className={`grid grid-cols-1 md:grid-cols-2 ${collections.length >= 4 ? 'lg:grid-cols-4' : collections.length === 3 ? 'lg:grid-cols-3' : ''} gap-8`}
      >
        {collections.map((col) => (
          <div key={col.id} className="group">
            <div className="relative h-[400px] w-full overflow-hidden rounded-lg">
              {isMounted && (col.image_url || col.mobile_image_url) && (
                <>
                  {/* Desktop Image */}
                  <Image
                    src={col.image_url || col.mobile_image_url!}
                    alt={col.title}
                    fill
                    className={`object-cover group-hover:scale-105 transition-transform duration-700 ${col.mobile_image_url ? 'hidden md:block' : ''}`}
                  />
                  {/* Mobile Image */}
                  {col.mobile_image_url && (
                    <Image
                      src={col.mobile_image_url}
                      alt={col.title}
                      fill
                      className="object-cover group-hover:scale-105 transition-transform duration-700 md:hidden"
                    />
                  )}
                </>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
              <div className="absolute bottom-4 left-4 text-white">
                {col.badge_text && <p className="text-sm font-helvetica mb-1">{col.badge_text}</p>}
                <h3 className="text-lg font-helvetica-medium">{col.title}</h3>
              </div>
            </div>
            <div className="mt-4">
              {col.subtitle && <p className="mb-4 text-gray-600">{col.subtitle}</p>}
              {col.link_url && (
                <Link href={col.link_url}>
                  <Button className="w-full rounded-full">
                    {col.link_text || 'Shop Collection'}
                  </Button>
                </Link>
              )}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

// ============================================================================
// Athlete Section Component
// ============================================================================

function AthleteSection({ athletes }: { athletes: SectionItem[] }) {
  const [isMounted, setIsMounted] = useState(false);
  useEffect(() => setIsMounted(true), []);

  if (athletes.length === 0) return null;

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 border-t border-gray-200">
      <h2 className="text-2xl font-bold mb-8">Style by Athletes</h2>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {athletes.map((athlete) => (
          <div key={athlete.id} className="relative group">
            <div className="relative h-[400px] w-full overflow-hidden rounded-lg">
              {isMounted && (athlete.image_url || athlete.mobile_image_url) && (
                <>
                  {/* Desktop Image */}
                  <Image
                    src={athlete.image_url || athlete.mobile_image_url!}
                    alt={`${athlete.title}'s ${athlete.subtitle}`}
                    fill
                    className={`object-cover group-hover:scale-105 transition-transform duration-700 ${athlete.mobile_image_url ? 'hidden md:block' : ''}`}
                  />
                  {/* Mobile Image */}
                  {athlete.mobile_image_url && (
                    <Image
                      src={athlete.mobile_image_url}
                      alt={`${athlete.title}'s ${athlete.subtitle}`}
                      fill
                      className="object-cover group-hover:scale-105 transition-transform duration-700 md:hidden"
                    />
                  )}
                </>
              )}
            </div>
            <div className="mt-4">
              <h3 className="text-lg font-helvetica-medium">
                {athlete.title}
                {athlete.subtitle && (
                  <>
                    <br />
                    {athlete.subtitle}
                  </>
                )}
              </h3>
              {athlete.link_url && (
                <div className="mt-4">
                  <Link href={athlete.link_url}>
                    <Button
                      variant="outline"
                      className="rounded-full h-8 text-sm px-4 border-black hover:bg-black hover:text-white"
                    >
                      Shop The Look
                    </Button>
                  </Link>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

// ============================================================================
// Main Dynamic Page Component
// ============================================================================

export default function DynamicLandingPage({
  pageSlug,
  showCategories = true,
  showFeatured = true,
  showAthletes = true,
}: DynamicPageProps) {
  const [data, setData] = useState<PageSectionsData | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      const response = await fetch(`/api/page-sections?page=${pageSlug}`);
      const result = await response.json();
      if (result.success) {
        setData(result.data);
      }
    } catch (error) {
      console.error('Error fetching page sections:', error);
    } finally {
      setLoading(false);
    }
  }, [pageSlug]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-black" />
      </div>
    );
  }

  if (!data) return null;

  return (
    <div>
      {/* Hero Slides */}
      {data.hero_slide && data.hero_slide.length > 0 && <HeroCarousel slides={data.hero_slide} />}

      {/* Category Grid */}
      {showCategories && data.category_card && data.category_card.length > 0 && (
        <CategoryGrid categories={data.category_card} />
      )}

      {/* Featured Collections */}
      {showFeatured && data.featured_collection && data.featured_collection.length > 0 && (
        <FeaturedCollections collections={data.featured_collection} />
      )}

      {/* Athlete Section */}
      {showAthletes && data.athlete_card && data.athlete_card.length > 0 && (
        <AthleteSection athletes={data.athlete_card} />
      )}
    </div>
  );
}
