# Create Build Artifacts

Guide for creating production artifacts for deployment and archiving.

---

## 📦 Build All Apps

### Build Everything

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform

# Build all apps in workspace
pnpm -r build

# Or build specific apps
pnpm --filter @platform/ledgerlens build
pnpm --filter @platform/nihongo build
pnpm --filter @platform/veterans build
pnpm --filter @platform/vc-staff build
pnpm --filter @platform/www build
```

### Verify Builds

```bash
# Check build outputs exist
ls -lh apps/ledgerlens/.next/
ls -lh apps/nihongo/.next/
ls -lh apps/veterans/.next/
ls -lh apps/vc-staff/.next/
ls -lh apps/www/.next/

# Check build sizes
du -sh apps/*/.next/
```

---

## 📁 Create Artifacts

### Option 1: Individual App Tarballs

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform

# LedgerLens artifact
cd apps/ledgerlens
tar -czf ../../artifacts/ledgerlens-$(date +%Y%m%d-%H%M%S).tar.gz \
  .next/ \
  public/ \
  package.json \
  next.config.js \
  tsconfig.json
cd ../..

# Nihongo artifact
cd apps/nihongo
tar -czf ../../artifacts/nihongo-$(date +%Y%m%d-%H%M%S).tar.gz \
  .next/ \
  public/ \
  package.json
cd ../..

# Veterans artifact
cd apps/veterans
tar -czf ../../artifacts/veterans-$(date +%Y%m%d-%H%M%S).tar.gz \
  .next/ \
  public/ \
  package.json
cd ../..
```

### Option 2: All Apps Bundle

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform

# Create artifacts directory
mkdir -p artifacts

# Bundle everything
tar -czf artifacts/osaka-oaks-platform-$(date +%Y%m%d-%H%M%S).tar.gz \
  apps/*/. next/ \
  apps/*/public/ \
  apps/*/package.json \
  pnpm-workspace.yaml \
  pnpm-lock.yaml \
  package.json
```

### Option 3: Docker Images

```bash
# Build Docker image for each app
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform

# LedgerLens
docker build -t osaka-oaks/ledgerlens:latest -f apps/ledgerlens/Dockerfile .

# Nihongo
docker build -t osaka-oaks/nihongo:latest -f apps/nihongo/Dockerfile .

# Export to tarball
docker save osaka-oaks/ledgerlens:latest | gzip > artifacts/ledgerlens-docker.tar.gz
```

### Option 4: Static Export (for Static Hosting)

```bash
# If using static export
cd apps/ledgerlens

# Add to next.config.js:
# output: 'export'

# Build and export
pnpm build

# Create artifact from 'out' directory
tar -czf ../../artifacts/ledgerlens-static-$(date +%Y%m%d).tar.gz out/
```

---

## 🗂️ Artifact Structure

### Recommended Directory Structure

```
artifacts/
├── ledgerlens-20260722-1330.tar.gz
├── nihongo-20260722-1330.tar.gz
├── veterans-20260722-1330.tar.gz
├── vc-staff-20260722-1330.tar.gz
├── www-20260722-1330.tar.gz
├── full-platform-20260722-1330.tar.gz
├── checksums.txt
└── build-info.json
```

### Create Build Info

```bash
cat > artifacts/build-info.json << EOF
{
  "buildDate": "$(date -Iseconds)",
  "gitCommit": "$(git rev-parse HEAD)",
  "gitBranch": "$(git branch --show-current)",
  "apps": {
    "ledgerlens": {
      "version": "$(cd apps/ledgerlens && node -p "require('./package.json').version")",
      "buildSize": "$(du -sh apps/ledgerlens/.next | cut -f1)"
    },
    "nihongo": {
      "version": "$(cd apps/nihongo && node -p "require('./package.json').version")",
      "buildSize": "$(du -sh apps/nihongo/.next | cut -f1)"
    }
  }
}
EOF
```

### Generate Checksums

```bash
cd artifacts

# SHA256 checksums
sha256sum *.tar.gz > checksums.txt

# Verify later with:
# sha256sum -c checksums.txt
```

---

## 📤 Upload Artifacts

### To GitHub Releases

```bash
# Install GitHub CLI
brew install gh

# Create release
gh release create v1.0.0 \
  artifacts/ledgerlens-*.tar.gz \
  artifacts/nihongo-*.tar.gz \
  artifacts/build-info.json \
  --title "Release v1.0.0" \
  --notes "Routing structure and deployment setup"
```

### To AWS S3

```bash
# Upload to S3
aws s3 cp artifacts/ s3://osaka-oaks-artifacts/$(date +%Y%m%d)/ --recursive

# Make public (optional)
aws s3 sync artifacts/ s3://osaka-oaks-artifacts/public/ --acl public-read
```

### To Google Cloud Storage

```bash
# Upload to GCS
gsutil -m cp -r artifacts/* gs://osaka-oaks-artifacts/$(date +%Y%m%d)/

# List uploaded files
gsutil ls gs://osaka-oaks-artifacts/$(date +%Y%m%d)/
```

### To Azure Blob Storage

```bash
# Upload to Azure
az storage blob upload-batch \
  --source artifacts \
  --destination osaka-oaks-artifacts \
  --account-name osakaoak
```

---

## 🔐 Secure Artifacts

### Encrypt Artifacts

```bash
# Encrypt with GPG
gpg --symmetric --cipher-algo AES256 artifacts/ledgerlens-*.tar.gz

# Or use openssl
openssl enc -aes-256-cbc -salt \
  -in artifacts/ledgerlens-20260722.tar.gz \
  -out artifacts/ledgerlens-20260722.tar.gz.enc

# Decrypt later:
openssl enc -d -aes-256-cbc \
  -in artifacts/ledgerlens-20260722.tar.gz.enc \
  -out artifacts/ledgerlens-20260722.tar.gz
```

### Sign Artifacts

```bash
# Sign with GPG
gpg --detach-sign --armor artifacts/ledgerlens-*.tar.gz

# Verify signature:
gpg --verify artifacts/ledgerlens-*.tar.gz.asc artifacts/ledgerlens-*.tar.gz
```

---

## 📊 Artifact Inventory

### Create Inventory Report

```bash
cat > artifacts/inventory.md << 'EOF'
# Build Artifacts Inventory

**Build Date:** $(date)
**Git Commit:** $(git rev-parse HEAD)
**Branch:** $(git branch --show-current)

## Artifacts

| App | Size | File | Checksum |
|-----|------|------|----------|
EOF

# Add each artifact
for file in artifacts/*.tar.gz; do
  size=$(du -h "$file" | cut -f1)
  checksum=$(sha256sum "$file" | cut -d' ' -f1 | cut -c1-16)
  echo "| $(basename $file) | $size | $(basename $file) | $checksum... |" >> artifacts/inventory.md
done
```

---

## 🚀 Quick Artifact Creation Script

### Complete Script

```bash
#!/bin/bash
# create-all-artifacts.sh

set -e

echo "🏗️  Building all apps..."
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform

# Clean previous builds
rm -rf apps/*/.next

# Build all
pnpm -r build

# Create artifacts directory
mkdir -p artifacts
rm -f artifacts/*.tar.gz

# Timestamp
TIMESTAMP=$(date +%Y%m%d-%H%M%S)

# Create individual artifacts
echo "📦 Creating artifacts..."

apps=("ledgerlens" "nihongo" "veterans" "vc-staff" "www")

for app in "${apps[@]}"; do
  if [ -d "apps/$app/.next" ]; then
    echo "  Creating $app artifact..."
    cd "apps/$app"
    tar -czf "../../artifacts/${app}-${TIMESTAMP}.tar.gz" \
      .next/ \
      public/ \
      package.json \
      2>/dev/null || true
    cd ../..
  fi
done

# Create full bundle
echo "📦 Creating full platform bundle..."
tar -czf "artifacts/osaka-oaks-platform-${TIMESTAMP}.tar.gz" \
  apps/*/. next/ \
  apps/*/package.json \
  pnpm-workspace.yaml \
  package.json

# Generate checksums
echo "🔐 Generating checksums..."
cd artifacts
sha256sum *.tar.gz > checksums-${TIMESTAMP}.txt
cd ..

# Create build info
echo "📋 Creating build info..."
cat > artifacts/build-info-${TIMESTAMP}.json << EOF
{
  "buildDate": "$(date -Iseconds)",
  "timestamp": "${TIMESTAMP}",
  "gitCommit": "$(git rev-parse HEAD)",
  "gitBranch": "$(git branch --show-current)",
  "artifacts": $(ls -1 artifacts/*.tar.gz | jq -R . | jq -s .)
}
EOF

# Summary
echo ""
echo "✅ Artifacts created successfully!"
echo ""
echo "📁 Location: artifacts/"
ls -lh artifacts/
echo ""
echo "🔐 Checksums: artifacts/checksums-${TIMESTAMP}.txt"
echo "📋 Build Info: artifacts/build-info-${TIMESTAMP}.json"
```

### Run Script

```bash
chmod +x create-all-artifacts.sh
./create-all-artifacts.sh
```

---

## ✅ Verification

### Verify Artifacts

```bash
# Check artifacts exist
ls -lh artifacts/

# Verify checksums
cd artifacts
sha256sum -c checksums-*.txt

# Test extraction
mkdir -p test-extract
tar -xzf ledgerlens-*.tar.gz -C test-extract/
ls -lh test-extract/

# Cleanup
rm -rf test-extract
```

### Test Deploy from Artifact

```bash
# Extract
mkdir -p /tmp/ledgerlens-test
tar -xzf artifacts/ledgerlens-*.tar.gz -C /tmp/ledgerlens-test/

# Install dependencies
cd /tmp/ledgerlens-test
pnpm install

# Start server
pnpm start

# Cleanup
cd -
rm -rf /tmp/ledgerlens-test
```

---

## 📦 Artifact Size Optimization

### Reduce Artifact Size

```bash
# Exclude source maps (add to next.config.js)
productionBrowserSourceMaps: false

# Use compression
# next.config.js:
compress: true

# Remove dev dependencies from artifact
tar -czf artifact.tar.gz \
  --exclude='node_modules' \
  --exclude='.git' \
  --exclude='src' \
  .next/ public/ package.json
```

---

## ✨ Summary

**Artifacts Created:**
- Individual app tarballs
- Full platform bundle
- Build info JSON
- Checksums file
- Docker images (optional)

**Storage Options:**
- GitHub Releases
- AWS S3
- Google Cloud Storage
- Azure Blob Storage
- Local archive

**Security:**
- SHA256 checksums
- GPG encryption/signing
- Access control on storage

**Your artifacts are ready for deployment and distribution!** 🚀
