#!/bin/bash
# Generate X.509 certificate from private key for Login.gov

set -e

cd /Users/m1876041/Documents/MYHOME/CODE

echo "🔐 Generating X.509 Certificate for Login.gov"
echo "=============================================="
echo ""

# Generate certificate from private key
openssl req -new -x509 \
  -key private.pem \
  -out login-gov-cert.pem \
  -days 365 \
  -subj "/C=US/ST=Texas/L=Round Rock/O=Osaka Oaks LLC/CN=veteranconnect-466f5.web.app"

echo "✅ Certificate generated: login-gov-cert.pem"
echo ""

# Show the certificate
echo "📄 Certificate preview:"
openssl x509 -in login-gov-cert.pem -text -noout | head -20

echo ""
echo "📋 Certificate details:"
openssl x509 -in login-gov-cert.pem -noout -subject -issuer -dates

echo ""
echo "✅ Certificate ready for Login.gov!"
echo ""
echo "File location: /Users/m1876041/Documents/MYHOME/CODE/login-gov-cert.pem"
