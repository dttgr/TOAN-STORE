/// <reference lib="webworker" />
import { defaultCache } from '@serwist/next/worker';
import { type PrecacheEntry, Serwist, NetworkFirst, CacheFirst, ExpirationPlugin } from 'serwist';

declare const self: ServiceWorkerGlobalScope & {
  __SW_MANIFEST: (PrecacheEntry | string)[] | undefined;
};

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  skipWaiting: true,
  clientsClaim: true,
  navigationPreload: true,
  // Redirect to /offline page when navigation fails offline (#11 fix)
  fallbacks: {
    entries: [
      {
        url: '/offline',
        matcher({ request }) {
          return request.destination === 'document';
        },
      },
    ],
  },
  runtimeCaching: [
    // Cart API - NetworkFirst with 5min cache for offline access
    {
      matcher: /^https?:\/\/.*\/api\/cart/,
      handler: new NetworkFirst({
        cacheName: 'cart-api-cache',
        plugins: [
          new ExpirationPlugin({
            maxEntries: 1,
            maxAgeSeconds: 5 * 60, // 5 minutes
          }),
        ],
        networkTimeoutSeconds: 5,
      }),
    },
    // Wishlist API - NetworkFirst with 10min cache
    {
      matcher: /^https?:\/\/.*\/api\/(wishlist|account\/wishlist)/,
      handler: new NetworkFirst({
        cacheName: 'wishlist-api-cache',
        plugins: [
          new ExpirationPlugin({
            maxEntries: 1,
            maxAgeSeconds: 10 * 60, // 10 minutes
          }),
        ],
        networkTimeoutSeconds: 5,
      }),
    },
    // Product images - CacheFirst (images rarely change)
    {
      matcher: /\.(?:png|jpg|jpeg|svg|gif|webp|avif)$/,
      handler: new CacheFirst({
        cacheName: 'product-images-cache',
        plugins: [
          new ExpirationPlugin({
            maxEntries: 100,
            maxAgeSeconds: 7 * 24 * 60 * 60, // 7 days
          }),
        ],
      }),
    },
    // Default cache strategies
    ...defaultCache,
  ],
});

serwist.addEventListeners();
