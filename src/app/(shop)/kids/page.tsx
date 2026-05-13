'use client';

import DynamicLandingPage from '@/components/pages/DynamicLandingPage';
import { LinksSection } from '@/components/home';

export default function KidsPage() {
  return (
    <div className="bg-white">
      <DynamicLandingPage
        pageSlug="kids"
        showCategories={true}
        showFeatured={true}
        showAthletes={false}
      />
      <LinksSection />
    </div>
  );
}
