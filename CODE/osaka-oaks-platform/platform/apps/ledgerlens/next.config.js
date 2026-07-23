/** @type {import('next').NextConfig} */
const path = require('path');

const isFirebase = process.env.DEPLOY_TARGET === 'firebase';

const nextConfig = {
  ...(isFirebase
    ? {
        output: 'export',
        images: { unoptimized: true },
        trailingSlash: true,
      }
    : {}),
  transpilePackages: [
    '@platform/profile-client',
    '@platform/auth-federal',
    '@platform/va-api',
  ],
  eslint: { ignoreDuringBuilds: true },
  experimental: {
    outputFileTracingRoot: path.join(__dirname, '../..'),
    serverComponentsExternalPackages: ['unpdf', 'jszip'],
  },
};

module.exports = nextConfig;
