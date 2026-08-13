/** @type {import('next').NextConfig} */
const isDocker = process.env.DOCKER_BUILD === 'true';

const nextConfig = {
  ...(isDocker ? { output: 'standalone' } : {}),
  eslint: {
    ignoreDuringBuilds: true,
  },
};

module.exports = nextConfig;
