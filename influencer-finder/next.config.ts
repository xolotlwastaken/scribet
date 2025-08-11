import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Image optimization configuration
  images: {
    domains: [
      'styles.redditmedia.com',
      // Add production domains for user uploads
      'qvatppfpqsrhxircesaf.supabase.co', // Supabase storage
    ],
    formats: ['image/webp', 'image/avif'],
  },
  
  // Production optimizations
  experimental: {
    // optimizeCss: true, // Disabled due to critters module issue
  },
  
  // Server-side external packages
  serverExternalPackages: ['@supabase/supabase-js'],
  
  // Headers for security and performance
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          {
            key: 'X-DNS-Prefetch-Control',
            value: 'on'
          },
          {
            key: 'X-Frame-Options',
            value: 'DENY'
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff'
          },
          {
            key: 'Referrer-Policy',
            value: 'origin-when-cross-origin'
          },
        ],
      },
    ];
  },
  
  // Redirects for production
  async redirects() {
    return [
      {
        source: '/dashboard',
        destination: '/dashboard/brand',
        permanent: false,
      },
    ];
  },
  
  // ESLint configuration for deployment
  eslint: {
    // Warning: This allows production builds to successfully complete even if
    // your project has ESLint errors.
    ignoreDuringBuilds: true,
  },
  // TypeScript configuration for deployment
  typescript: {
    // Warning: This allows production builds to successfully complete even if
    // your project has type errors.
    ignoreBuildErrors: true,
  },
};

export default nextConfig;
