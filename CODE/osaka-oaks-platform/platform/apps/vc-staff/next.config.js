/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ['@platform/profile-client', '@platform/auth-okta'],
  eslint: { ignoreDuringBuilds: true },
  experimental: {
    outputFileTracingRoot: require('path').join(__dirname, '../..'),
  },
};

module.exports = nextConfig;
