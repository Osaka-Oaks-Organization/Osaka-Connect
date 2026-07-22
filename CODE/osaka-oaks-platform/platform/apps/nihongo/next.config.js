/** @type {import('next').NextConfig} */
const path = require('path');

const nextConfig = {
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
          '**/apps/!(nihongo)/**',
          '**/services/**',
        ],
      };
    }
    return config;
  },
};

module.exports = nextConfig;
