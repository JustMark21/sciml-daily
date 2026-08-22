const withPWA = require('next-pwa')({
  dest: 'public',
  register: true,
  skipWaiting: true,
  disable: process.env.NODE_ENV === 'development',
  // App shell + static asset caching. PDF caching is handled separately,
  // client-side, via the Cache API in lib/pdfCache.ts so we get fine-grained
  // control (progress state, explicit "available offline" flags) that the
  // generic SW runtime-caching strategy can't give us.
  runtimeCaching: [
    {
      urlPattern: /^https:\/\/export\.arxiv\.org\/api\/query.*/,
      handler: 'NetworkFirst',
      options: {
        cacheName: 'arxiv-api-cache',
        expiration: { maxEntries: 16, maxAgeSeconds: 60 * 60 * 6 },
      },
    },
    {
      urlPattern: /^https:\/\/api\.semanticscholar\.org\/.*/,
      handler: 'NetworkFirst',
      options: {
        cacheName: 'semantic-scholar-cache',
        expiration: { maxEntries: 16, maxAgeSeconds: 60 * 60 * 6 },
      },
    },
    {
      urlPattern: /^https:\/\/fonts\.(googleapis|gstatic)\.com\/.*/,
      handler: 'CacheFirst',
      options: { cacheName: 'google-fonts' },
    },
  ],
});

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    remotePatterns: [{ protocol: 'https', hostname: '**' }],
  },
};

module.exports = withPWA(nextConfig);
