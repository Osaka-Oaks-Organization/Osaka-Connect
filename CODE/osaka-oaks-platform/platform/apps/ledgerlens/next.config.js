/** @type {import('next').NextConfig} */
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const isFirebase = process.env.DEPLOY_TARGET === 'firebase';
const isVercel = process.env.VERCEL === '1';

const nextConfig = {
  // Keep local dev assets separate so a production build cannot erase the CSS
  // currently served by `next dev`.
  distDir: process.env.NODE_ENV === 'development' ? '.next-dev' : '.next',
  async headers() {
    return [
      {
        source: '/api/:path*',
        headers: [
          { key: 'Cache-Control', value: 'private, no-store, max-age=0' },
          { key: 'Pragma', value: 'no-cache' },
        ],
      },
    ];
  },
  ...(isFirebase
    ? {
        output: 'export',
        images: { unoptimized: true },
        trailingSlash: true,
      }
    : !isVercel
      ? {
          // Standalone output for Docker / self-hosting
          output: 'standalone',
        }
      : {}),
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  transpilePackages: [
    '@platform/profile-client',
    '@platform/auth-federal',
    '@platform/auth-okta',
    '@platform/va-api',
    '@platform/credit-score',
    '@platform/fcra-rules',
  ],
  ...(!isVercel
    ? {
        // Docker standalone output needs workspace packages included.
        experimental: {
          outputFileTracingRoot: join(__dirname, '../..'),
        },
      }
    : {}),
};

export default nextConfig;
