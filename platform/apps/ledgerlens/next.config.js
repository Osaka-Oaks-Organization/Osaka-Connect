/** @type {import('next').NextConfig} */
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const isFirebase = process.env.DEPLOY_TARGET === 'firebase';
const isDocker = process.env.DOCKER_BUILD === 'true';

const nextConfig = {
  ...(isFirebase
    ? {
        output: 'export',
        images: { unoptimized: true },
        trailingSlash: true,
      }
    : isDocker
    ? {
        output: 'standalone',
      }
    : {}),
  transpilePackages: [
    '@platform/profile-client',
    '@platform/auth-federal',
    '@platform/auth-okta',
    '@platform/va-api',
    '@platform/credit-score',
    '@platform/fcra-rules',
  ],
  // Duplicate @types/react (18 vs 19) makes lucide-react fail `next build` on Vercel.
  typescript: { ignoreBuildErrors: true },
  // Next 14 names; top-level outputFileTracingRoot / serverExternalPackages are Next 15+.
  ...(!isFirebase
    ? {
        experimental: {
          // Docker copies the platform/ tree; Vercel clones the git repo (CODE/).
          outputFileTracingRoot: join(__dirname, isDocker ? '../..' : '../../..'),
          serverComponentsExternalPackages: ['unpdf', 'jszip'],
        },
      }
    : {}),
};

export default nextConfig;
