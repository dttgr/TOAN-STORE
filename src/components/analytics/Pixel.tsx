'use client';

import { usePathname, useSearchParams } from 'next/navigation';
import { useEffect } from 'react';

export const FB_PIXEL_ID = process.env.NEXT_PUBLIC_FACEBOOK_PIXEL_ID;
export const GA_ID = process.env.NEXT_PUBLIC_GA_ID;

function getSafeGaId() {
  if (!GA_ID) return null;
  return /^(G|GT|GTM)-[A-Z0-9-]+$|^UA-\d+-\d+$/.test(GA_ID) ? GA_ID : null;
}

export default function Pixel() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const safeGaId = getSafeGaId();

  useEffect(() => {
    if (pathname && FB_PIXEL_ID) {
      import('react-facebook-pixel')
        .then((x) => x.default)
        .then((ReactPixel) => {
          ReactPixel.init(FB_PIXEL_ID as string);
          ReactPixel.pageView();
        });
    }
  }, [pathname, searchParams]);

  return (
    <>
      {/* Google Analytics */}
      {safeGaId && (
        <>
          <script
            async
            src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(safeGaId)}`}
          />
          <script
            dangerouslySetInnerHTML={{
              __html: `
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
              gtag('config', ${JSON.stringify(safeGaId)});
            `,
            }}
          />
        </>
      )}
    </>
  );
}
