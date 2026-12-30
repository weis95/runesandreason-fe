import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  ...(process.env.AMPLIFY_STANDALONE === '1' ? { output: 'standalone' as const } : {}),
  allowedDevOrigins: ['127.0.0.1'],
  async redirects() {
    return [
      // Keep guest saves, session cookies and the Stripe return on the same origin.
      {
        source: '/:path*',
        has: [{ type: 'host', value: 'www\\.runeandreason\\.com' }],
        destination: 'https://runeandreason.com/:path*',
        permanent: true,
      },
      { source: '/field-guide/:path*', destination: '/', permanent: true },
    ];
  },
  async rewrites() {
    const backend = process.env.BE_URL ?? 'http://127.0.0.1:3001';
    return [
      { source: '/api/health', destination: backend + '/health' },
      {
        source: '/api/course/:path*',
        destination: backend + '/course/:path*',
      },
    ];
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'Referrer-Policy', value: 'no-referrer' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          {
            key: 'Content-Security-Policy',
            value: "frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'",
          },
          ...(process.env.NODE_ENV === 'production'
            ? [{ key: 'Strict-Transport-Security', value: 'max-age=31536000' }]
            : []),
        ],
      },
    ];
  },
  reactStrictMode: true,
  poweredByHeader: false,
  typedRoutes: true,
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
};

export default nextConfig;
