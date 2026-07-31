'use client';

import DynamicLandingPage from '@/components/pages/DynamicLandingPage';
import { LinksSection } from '@/components/home';

export default function WomenPage() {
  return (
    <div>
      <DynamicLandingPage
        pageSlug="women"
        showCategories={true}
        showFeatured={true}
        showAthletes={true}
      />
      <LinksSection />
    </div>
  );
}
