'use client';

import DynamicLandingPage from '@/components/pages/DynamicLandingPage';
import { LinksSection } from '@/components/home';

export default function MenPage() {
  return (
    <div>
      <DynamicLandingPage
        pageSlug="men"
        showCategories={true}
        showFeatured={true}
        showAthletes={true}
      />
      <LinksSection />
    </div>
  );
}
