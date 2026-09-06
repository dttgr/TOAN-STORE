import { withSentryConfig } from '@sentry/nextjs';
import withSerwistInit from '@serwist/next';

const enablePwa = process.env.ENABLE_PWA === 'true' && process.env.DISABLE_PWA !== 'true';
const sentryAuthToken = process.env.SENTRY_AUTH_TOKEN;
const sentryDsn = process.env.NEXT_PUBLIC_SENTRY_DSN;
const enableSentryBuild = Boolean(sentryAuthToken || sentryDsn);

const withSerwist = withSerwistInit({
  swSrc: 'src/app/sw.ts',
  swDest: 'public/sw.js',
  disable: process.env.NODE_ENV === 'development' || !enablePwa,
});

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  compress: true,
  poweredByHeader: false,
  experimental: {
    workerThreads: false,
    cpus: 4,
  },
  serverExternalPackages: ['ioredis', 'bullmq', 'isomorphic-dompurify', 'jsdom'],
  eslint: {
    ignoreDuringBuilds: false,
  },
  typescript: {
    ignoreBuildErrors: false,
  },
  images: {
    formats: ['image/avif', 'image/webp'],
    minimumCacheTTL: 86400,
    remotePatterns: [
      { protocol: 'https', hostname: 'source.unsplash.com', pathname: '/**' },
      { protocol: 'https', hostname: 'images.unsplash.com', pathname: '/**' },
      { protocol: 'https', hostname: 'ext.same-assets.com', pathname: '/**' },
      { protocol: 'https', hostname: 'ugc.same-assets.com', pathname: '/**' },
      { protocol: 'https', hostname: 'static.nike.com', pathname: '/**' },
      { protocol: 'https', hostname: 'res.cloudinary.com', pathname: '/**' },
      { protocol: 'https', hostname: 'lh3.googleusercontent.com', pathname: '/**' },
      { protocol: 'https', hostname: 'platform-lookaside.fbsbx.com', pathname: '/**' },
      { protocol: 'https', hostname: 'qr.sepay.vn', pathname: '/**' },
      { protocol: 'http', hostname: 'localhost', pathname: '/**' },
      { protocol: 'https', hostname: 'localhost', pathname: '/**' },
      { protocol: 'http', hostname: '127.0.0.1', pathname: '/**' },
      { protocol: 'https', hostname: '127.0.0.1', pathname: '/**' },
    ],
  },
  webpack: (config, { isServer }) => {
    config.ignoreWarnings = [
      ...(config.ignoreWarnings || []),
      {
        module: /@prisma\/instrumentation/,
        message: /Critical dependency: the request of a dependency is an expression/,
      },
    ];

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
      { source: '/admin', destination: '/admin/login', permanent: false },
      { source: '/sanpham/:id', destination: '/products/:id', permanent: false },
      {
        source: '/order-detail/:orderNumber',
        destination: '/orders/:orderNumber',
        permanent: false,
      },
      { source: '/join', destination: '/sign-up', permanent: false },
      { source: '/signin', destination: '/sign-in', permanent: true },
      { source: '/signup', destination: '/sign-up', permanent: true },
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
          {
            key: 'Access-Control-Allow-Headers',
            value:
              'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version, Authorization',
          },
        ],
      },
    ];
  },
};

export default withSentryConfig(withSerwist(nextConfig), {
  silent: true,
  org: 'toan-store',
  project: 'toan-store',

  webpack: {
    // Avoid Sentry webpack/OpenTelemetry overhead in local/Docker builds without Sentry configured.
    disableSentryConfig: !enableSentryBuild,
    automaticVercelMonitors: enableSentryBuild,
    treeshake: {
      removeDebugLogging: true,
    },
  },

  sourcemaps: {
    disable: !sentryAuthToken,
  },

  widenClientFileUpload: !!sentryAuthToken,

  transpileClientSDK: false,

  tunnelRoute: '/monitoring',

  hideSourceMaps: true,
});
