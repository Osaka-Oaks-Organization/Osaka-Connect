#!/usr/bin/env bash
# Deploy nihongo to Vercel from a portable (non-monorepo) tree.
# Run from anywhere:
#   bash CODE/osaka-oaks-platform/platform/apps/nihongo/scripts/deploy-vercel.sh
set -euo pipefail

PLATFORM="$(cd "$(dirname "$0")/../../.." && pwd)"
APP="$PLATFORM/apps/nihongo"
DEPLOY="/tmp/vercel-nihongo-ship"
SCOPE="${VERCEL_SCOPE:-jorelfujis-projects}"
PROJECT="${VERCEL_PROJECT:-nihongo}"

echo "==> App: $APP"
test -f "$APP/package.json"
node -e "const p=require(process.argv[1]); if(!p.dependencies.next) process.exit(1)" "$APP/package.json"
echo "==> next OK"

rm -rf "$DEPLOY"
mkdir -p "$DEPLOY"
rsync -a --exclude node_modules --exclude .next --exclude .vercel \
  --exclude artifacts --exclude '*.md' "$APP/" "$DEPLOY/"

mkdir -p "$DEPLOY/vendor"
for pkg in profile-client auth-line; do
  rsync -a --exclude node_modules --exclude .turbo \
    "$PLATFORM/packages/$pkg/" "$DEPLOY/vendor/$pkg/"
done

node <<'NODE'
const fs = require('fs');
const path = require('path');
const root = '/tmp/vercel-nihongo-ship';
function walk(dir, out=[]) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    if (ent.name === 'node_modules' || ent.name === '.next') continue;
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(p, out);
    else if (ent.name === 'package.json') out.push(p);
  }
  return out;
}
for (const file of walk(root)) {
  const pkg = JSON.parse(fs.readFileSync(file, 'utf8'));
  let changed = false;
  for (const section of ['dependencies','devDependencies','peerDependencies','optionalDependencies']) {
    if (!pkg[section]) continue;
    for (const [k,v] of Object.entries(pkg[section])) {
      if (typeof v === 'string' && v.startsWith('workspace:')) {
        delete pkg[section][k];
        changed = true;
      }
    }
  }
  if (file === path.join(root, 'package.json')) {
    pkg.dependencies = pkg.dependencies || {};
    pkg.dependencies['@platform/profile-client'] = 'file:./vendor/profile-client';
    pkg.dependencies['@platform/auth-line'] = 'file:./vendor/auth-line';
    pkg.scripts = { ...(pkg.scripts || {}), build: 'next build' };
    changed = true;
  }
  if (changed) fs.writeFileSync(file, JSON.stringify(pkg, null, 2));
}
fs.writeFileSync(path.join(root, 'vercel.json'), JSON.stringify({
  framework: 'nextjs',
  installCommand: 'npm install',
  buildCommand: 'next build'
}, null, 2));
for (const f of ['.npmrc', 'pnpm-workspace.yaml']) {
  try { fs.unlinkSync(path.join(root, f)); } catch {}
}
const nc = path.join(root, 'next.config.js');
if (fs.existsSync(nc)) {
  let s = fs.readFileSync(nc, 'utf8');
  s = s.replace(/experimental:\s*\{[\s\S]*?\},?/m, '');
  s = s.replace(/transpilePackages:\s*\[[\s\S]*?\],/,
    "transpilePackages: ['@platform/profile-client', '@platform/auth-line'],");
  fs.writeFileSync(nc, s);
}
console.log('prepared', root);
NODE

cd "$DEPLOY"
vercel link --yes --project "$PROJECT" --scope "$SCOPE"
vercel project update "$PROJECT" --scope "$SCOPE" --framework nextjs \
  --install-command "npm install" --build-command "next build" || true
vercel --prod --yes
