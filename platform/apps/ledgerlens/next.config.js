/** @type {import('next').NextConfig} */
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { createRequire } from 'module';

createRequire(import.meta.url)('./src/lib/node-dns-lookup.cjs');

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const isFirebase = process.env.DEPLOY_TARGET === 'firebase';
const isDocker = process.env.DOCKER_BUILD === 'true';
const isVercel = Boolean(process.env.VERCEL);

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
  webpack: (config, { dev, isServer }) => {
    if (isServer) {
      const externals = Array.isArray(config.externals)
        ? config.externals
        : config.externals
          ? [config.externals]
          : [];
      config.externals = [...externals, { dns: 'commonjs dns', 'node:dns': 'commonjs node:dns' }];
    }
    if (dev) {
      config.watchOptions = {
        ...config.watchOptions,
        ignored: [
          '**/node_modules/**',
          '**/.git/**',
          '**/.next/**',
          '**/engine/**',
          '**/stitch_raw/**',
        ],
      };
    }
    return config;
  },
  // Next 14 names; top-level outputFileTracingRoot / serverExternalPackages are Next 15+.
  ...(!isFirebase
    ? {
        experimental: {
          ...(isDocker || isVercel
            ? {
                // pnpm workspace root is platform/ (Docker and Vercel only — watching it locally hits EMFILE).
                outputFileTracingRoot: join(__dirname, '../..'),
              }
            : {}),
          serverComponentsExternalPackages: ['unpdf', 'jszip', 'oauth4webapi'],
        },
      }
    : {}),
};

export default nextConfig;
