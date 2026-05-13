'use client';

import DynamicLandingPage from '@/components/pages/DynamicLandingPage';

export default function WomenPage() {
  return (
    <div>
      <DynamicLandingPage
        pageSlug="women"
        showCategories={true}
        showFeatured={true}
        showAthletes={true}
      />
    </div>
  );
}
