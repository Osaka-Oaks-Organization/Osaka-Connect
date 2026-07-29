/** @type {import('next').NextConfig} */
const path = require('path');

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
    '@platform/auth-line',
    '@platform/auth-federal',
    '@platform/va-api',
  ],
  eslint: {
    ignoreDuringBuilds: true,
  },
  experimental: {
    outputFileTracingRoot: path.join(__dirname, '../..'),
  },
  // Avoid EMFILE / empty-route 404s in monorepo (watcher exhaustion → black 404).
  webpack: (config, { dev }) => {
    if (dev) {
      config.watchOptions = {
        ...config.watchOptions,
        ignored: [
          '**/node_modules/**',
          '**/.git/**',
          '**/.next/**',
          '**/dist/**',
          '**/.turbo/**',
          path.join(__dirname, '../../apps/ledgerlens/**'),
          path.join(__dirname, '../../apps/veterans/**'),
          path.join(__dirname, '../../apps/vc-staff/**'),
          path.join(__dirname, '../../apps/www/**'),
          path.join(__dirname, '../../services/**'),
        ],
      };
    }
    return config;
  },
};

module.exports = nextConfig;
