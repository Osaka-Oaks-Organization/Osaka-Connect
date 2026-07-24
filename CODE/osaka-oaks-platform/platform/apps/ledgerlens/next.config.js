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
    : {}),
  transpilePackages: [
    '@platform/profile-client',
    '@platform/auth-federal',
    '@platform/va-api',
    '@platform/credit-score',
    '@platform/fcra-rules',
  ],
  outputFileTracingRoot: join(__dirname, '../..'),
  serverExternalPackages: ['unpdf', 'jszip'],
};

export default nextConfig;
