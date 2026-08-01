/** @type {import('next').NextConfig} */
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const isFirebase = process.env.DEPLOY_TARGET === 'firebase';
const isVercel = process.env.VERCEL === '1';

const nextConfig = {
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
  // Trace only from the pnpm monorepo root. Tracing from the outer workspace
  // caused Vercel to mistake unrelated Python files for app functions.
  experimental: {
    outputFileTracingRoot: join(__dirname, '../..'),
  },
};

export default nextConfig;
