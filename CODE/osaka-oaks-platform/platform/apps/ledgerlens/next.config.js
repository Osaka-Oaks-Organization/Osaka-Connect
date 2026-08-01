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
    : {
        // Standalone output for Docker / self-hosting
        output: 'standalone',
      }),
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
  // Trace from monorepo/git roots so packaging resolves workspace deps
  experimental: {
    outputFileTracingRoot: join(
      __dirname,
      process.env.DOCKER_BUILD === '1' ? '../..' : '../../../../../',
    ),
  },
};

export default nextConfig;
