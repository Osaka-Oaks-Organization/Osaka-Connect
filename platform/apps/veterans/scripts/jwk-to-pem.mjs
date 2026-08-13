#!/usr/bin/env node
/**
 * Convert JWK to PEM format for Login.gov
 * Usage: node scripts/jwk-to-pem.mjs okta-jwk.json
 */

import { readFileSync, writeFileSync } from 'fs';
import { createPublicKey, createPrivateKey } from 'crypto';

const jwkFile = process.argv[2] || 'okta-jwk.json';
const jwk = JSON.parse(readFileSync(jwkFile, 'utf8'));

try {
  // Convert JWK to PEM private key
  const privateKey = createPrivateKey({ key: jwk, format: 'jwk' });
  const privatePem = privateKey.export({ type: 'pkcs8', format: 'pem' });
  
  // Convert JWK to PEM public key (certificate)
  const publicKey = createPublicKey({ key: jwk, format: 'jwk' });
  const publicPem = publicKey.export({ type: 'spki', format: 'pem' });
  
  // Write to files
  writeFileSync('private.pem', privatePem);
  writeFileSync('public.pem', publicPem);
  
  console.log('✅ Conversion successful!');
  console.log('');
  console.log('📁 Files created:');
  console.log('  - private.pem (use for LOGIN_GOV_PRIVATE_KEY)');
  console.log('  - public.pem (upload to Partner Portal)');
  console.log('');
  console.log('⚠️  NOTE: For Login.gov, you need a full X.509 certificate (not just the public key).');
  console.log('   Use: openssl req -x509 -key private.pem -out public.crt -days 365');
  console.log('');
  
  // Display the keys
  console.log('=== PRIVATE KEY (for .env.local) ===');
  console.log(privatePem);
  console.log('=== PUBLIC KEY ===');
  console.log(publicPem);
  
} catch (error) {
  console.error('❌ Error converting JWK:', error.message);
  process.exit(1);
}
