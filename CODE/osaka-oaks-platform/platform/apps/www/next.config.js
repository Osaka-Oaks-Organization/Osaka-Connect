/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: { ignoreDuringBuilds: true },
  experimental: {
    outputFileTracingRoot: require('path').join(__dirname, '../..'),
  },
};

module.exports = nextConfig;
