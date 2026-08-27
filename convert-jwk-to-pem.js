#!/usr/bin/env node
// Convert Okta JWK to PEM format

const fs = require('fs');
const crypto = require('crypto');

// Read the JWK
const jwk = JSON.parse(fs.readFileSync('okta-private-key-new.jwk', 'utf8'));

// Create private key object directly from JWK
const privateKey = crypto.createPrivateKey({
  key: jwk,
  format: 'jwk'
});

// Export as PEM
const privatePem = privateKey.export({
  type: 'pkcs8',
  format: 'pem'
});

// Create public key
const publicKey = crypto.createPublicKey(privateKey);
const publicPem = publicKey.export({
  type: 'spki',
  format: 'pem'
});

// Save files
fs.writeFileSync('private.pem', privatePem);
fs.writeFileSync('public.crt', publicPem);

console.log('✅ Conversion complete!');
console.log('   private.pem - Private key (keep secret!)');
console.log('   public.crt  - Public certificate (upload to Login.gov)');
console.log('');
console.log('Key ID (kid):', jwk.kid);
