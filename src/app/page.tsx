import { db } from '@/lib/db/drizzle';
import { pageSections } from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';
import DynamicLandingPage from '@/components/pages/DynamicLandingPage';

import BannerCarousel from '@/components/home/BannerCarousel';
import FlashSaleBanner from '@/components/flash-sales/FlashSaleBanner';
import HeroSection from '@/components/home/HeroSection';
import FeaturedSection from '@/components/home/FeaturedSection';
import ClassicsCarousel from '@/components/home/ClassicsCarousel';
import CategoriesSection from '@/components/home/CategoriesSection';
import LinksSection from '@/components/home/LinksSection';
import PersonalizedSection from '@/components/home/PersonalizedSection';

export default async function Home() {
  // Check if there are active sections configured for the home page in DB
  let hasDynamicSections = false;
  try {
    const sections = await db
      .select({ id: pageSections.id })
      .from(pageSections)
      .where(and(eq(pageSections.pageSlug, 'home'), eq(pageSections.isActive, 1)))
      .limit(1);
    hasDynamicSections = sections.length > 0;
  } catch (error) {
    console.error('Error checking dynamic home sections:', error);
  }

  if (hasDynamicSections) {
    return (
      <div>
        <DynamicLandingPage pageSlug="home" />
        {/* ML Personalized section based on user history */}
        <PersonalizedSection />
        <LinksSection />
      </div>
    );
  }

  // Fallback to static premium landing page
  return (
    <div>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <BannerCarousel />
      </div>
      <FlashSaleBanner />
      <div className="mt-8">
        <FeaturedSection />
      </div>
      {/* ML Personalized section based on user browsing history */}
      <PersonalizedSection />
      <ClassicsCarousel />
      <CategoriesSection />
      <LinksSection />
    </div>
  );
}
