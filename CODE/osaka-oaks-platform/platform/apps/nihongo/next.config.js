/** @type {import('next').NextConfig} */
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
    outputFileTracingRoot: require('path').join(__dirname, '../..'),
  },
};

module.exports = nextConfig;
