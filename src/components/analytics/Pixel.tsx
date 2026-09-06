'use client';

import { usePathname, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';

export const FB_PIXEL_ID = process.env.NEXT_PUBLIC_FACEBOOK_PIXEL_ID;
export const GA_ID = process.env.NEXT_PUBLIC_GA_ID;
const COOKIE_CONSENT_KEY = 'toan_cookie_consent';

function getSafeGaId() {
  if (!GA_ID) return null;
  return /^(G|GT|GTM)-[A-Z0-9-]+$|^UA-\d+-\d+$/.test(GA_ID) ? GA_ID : null;
}

export default function Pixel() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const safeGaId = getSafeGaId();

  const [canTrackAnalytics, setCanTrackAnalytics] = useState(false);
  const [canTrackMarketing, setCanTrackMarketing] = useState(false);

  useEffect(() => {
    const checkConsent = () => {
      try {
        const raw = localStorage.getItem(COOKIE_CONSENT_KEY);
        if (raw) {
          const consent = JSON.parse(raw);
          setCanTrackAnalytics(!!consent.analytics);
          setCanTrackMarketing(!!consent.marketing);
        } else {
          // Chưa có sự đồng thuận rõ ràng -> Mặc định tắt theo dõi để bảo vệ người dùng
          setCanTrackAnalytics(false);
          setCanTrackMarketing(false);
        }
      } catch {
        setCanTrackAnalytics(false);
        setCanTrackMarketing(false);
      }
    };

    checkConsent();
    window.addEventListener('cookie_consent_updated', checkConsent);
    return () => window.removeEventListener('cookie_consent_updated', checkConsent);
  }, []);

  useEffect(() => {
    if (pathname && FB_PIXEL_ID && canTrackMarketing) {
      import('react-facebook-pixel')
        .then((x) => x.default)
        .then((ReactPixel) => {
          ReactPixel.init(FB_PIXEL_ID as string);
          ReactPixel.pageView();
        });
    }
  }, [pathname, searchParams, canTrackMarketing]);

  return (
    <>
      {/* Google Analytics - Chỉ chèn script khi người dùng cho phép Cookie Phân tích (Analytics) */}
      {safeGaId && canTrackAnalytics && (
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
