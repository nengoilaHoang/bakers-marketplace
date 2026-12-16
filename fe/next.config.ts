import type { NextConfig } from 'next';

const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://backend:4000/api';

const nextConfig: NextConfig = {
  /* config options here */
  output: 'standalone',
  reactCompiler: true,
  reactStrictMode: true,
  experimental: {
    // /api được chuyển tiếp sang BE; tạo công thức nhiều ảnh/video hoặc chờ AI trả lời có thể lâu hơn 30 giây mặc định
    proxyTimeout: 300_000,
    proxyClientMaxBodySize: '150mb',
  },
  env: {
    GOOGLE_CLIENT_ID: process.env.NEXT_GOOGLE_CLIENT_ID ?? '',
    NEXT_PUBLIC_API_URL: BASE_URL,
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '*',
      },
    ],
  },
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: `${BASE_URL}/:path*`,
      },
    ];
  },
};

export default nextConfig;
