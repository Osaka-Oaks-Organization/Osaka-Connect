/** @type {import('next').NextConfig} */
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const isFirebase = process.env.DEPLOY_TARGET === 'firebase';

const nextConfig = {
  ...(isFirebase
    ? {
        output: 'export',
        images: { unoptimized: true },
        trailingSlash: true,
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
  // Trace from the git repository root so Vercel can resolve `next` correctly
  experimental: {
    outputFileTracingRoot: join(__dirname, '../../../../../'),
  },
};

export default nextConfig;
