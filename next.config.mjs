import { withSentryConfig } from '@sentry/nextjs';
import withSerwistInit from "@serwist/next";

const withSerwist = withSerwistInit({
  swSrc: "src/app/sw.ts",
  swDest: "public/sw.js",
  disable: process.env.NODE_ENV === "development" || process.env.DISABLE_PWA === "true",
});


/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  compress: true,
  serverExternalPackages: ['ioredis', 'bullmq'],
  eslint: {
    ignoreDuringBuilds: false,
  },
  typescript: {
    ignoreBuildErrors: false,
  },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "source.unsplash.com", pathname: "/**" },
      { protocol: "https", hostname: "images.unsplash.com", pathname: "/**" },
      { protocol: "https", hostname: "ext.same-assets.com", pathname: "/**" },
      { protocol: "https", hostname: "ugc.same-assets.com", pathname: "/**" },
      { protocol: "https", hostname: "static.nike.com", pathname: "/**" },
      { protocol: "https", hostname: "res.cloudinary.com", pathname: "/**" },
    ],
  },
  webpack: (config, { isServer }) => {
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        net: false,
        tls: false,
        fs: false,
        mysql2: false,
      };
    }
    return config;
  },
  async redirects() {
    return [
      { source: "/admin", destination: "/admin/login", permanent: false },
      { source: "/sanpham/:id", destination: "/products/:id", permanent: false },
      { source: "/order-detail/:orderNumber", destination: "/orders/:orderNumber", permanent: false },
      { source: "/join", destination: "/sign-up", permanent: false },
      { source: "/signin", destination: "/sign-in", permanent: true },
      { source: "/signup", destination: "/sign-up", permanent: true },
    ];
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=(), interest-cohort=()',
          },
        ],
      },
      {
        source: '/api/(.*)',
        headers: [
          { key: 'Access-Control-Allow-Credentials', value: 'true' },
          // [L-02 FIX] KHONG dung wildcard '*' - luon chi dinh domain cu the
          // Neu NEXT_PUBLIC_APP_URL chua duoc set, chac chan KHONG tra ve '*'
          ...(process.env.NEXT_PUBLIC_APP_URL
            ? [{ key: 'Access-Control-Allow-Origin', value: process.env.NEXT_PUBLIC_APP_URL }]
            : []), // Khong set header neu khong co URL cu the
          { key: 'Access-Control-Allow-Methods', value: 'GET,DELETE,PATCH,POST,PUT,OPTIONS' },
          { key: 'Access-Control-Allow-Headers', value: 'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version, Authorization' },
        ],
      },
    ];
  },
};


export default withSentryConfig(
  withSerwist(nextConfig),
  {
    // For all available options, see:
    // https://github.com/getsentry/sentry-webpack-plugin#options

    // Suppresses source map uploading logs during bundling
    silent: true,
    org: 'toan-store',
    project: 'toan-store',

    // Disable source map upload if no auth token is provided (e.g. Docker build)
    // This prevents the build from hanging waiting for Sentry network calls
    disableSourceMapsUpload: !process.env.SENTRY_AUTH_TOKEN,
  },
  {
    // For all available options, see:
    // https://docs.sentry.io/platforms/javascript/guides/nextjs/manual-setup/

    // Upload a larger set of source maps for prettier stack traces (increases build time)
    // Only when SENTRY_AUTH_TOKEN is available
    widenClientFileUpload: !!process.env.SENTRY_AUTH_TOKEN,

    // Transpiles SDK to be compatible with IE11 (increases bundle size)
    transpileClientSDK: false,

    // Routes browser requests to Sentry through a Next.js rewrite to circumvent ad-blockers (increases server load)
    tunnelRoute: '/monitoring',

    // Hides source maps from visitors
    hideSourceMaps: true,

    // Automatically tree-shake Sentry logger statements to reduce bundle size
    disableLogger: true,

    // Enables automatic instrumentation of Vercel Cron Monitors.
    // See the following for more information:
    // https://docs.sentry.io/product/crons/
    // https://vercel.com/docs/cron-jobs
    automaticVercelMonitors: true,
  }
);
