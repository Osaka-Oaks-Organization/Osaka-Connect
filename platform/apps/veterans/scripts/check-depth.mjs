/**
 * Four-click reachability check for the route registry.
 * Usage: node scripts/check-depth.mjs
 */
import { ROUTES, FLAT } from './registry-data.mjs';

const MAX_DEPTH = 4;
const reachable = new Map([['/', 0]]);
const queue = [{ path: '/', depth: 0 }];

// Navigation items visible in main nav or footer (top-level + 1st level children + footer)
const globalNav = ROUTES.filter((r) => r.inNav || r.inFooter).flatMap((r) => [
  r,
  ...(r.children || []),
]).filter((r) => r.inNav || r.inFooter);

while (queue.length > 0) {
  const current = queue.shift();
  if (!current || current.depth >= MAX_DEPTH) continue;

  for (const navItem of globalNav) {
    if (!reachable.has(navItem.path)) {
      reachable.set(navItem.path, current.depth + 1);
      queue.push({ path: navItem.path, depth: current.depth + 1 });
    }
  }
}

const unreachable = FLAT.filter((r) => !r.path.includes(':') && !reachable.has(r.path));

if (unreachable.length > 0) {
  console.error(`✗ [4-Click] Route(s) exceed ${MAX_DEPTH} click limit:`);
  unreachable.forEach((r) => console.error(`  - ${r.id}: ${r.path}`));
  process.exit(1);
}

console.log(
  `✓ [4-Click] All ${reachable.size} routes reachable within ≤${MAX_DEPTH} clicks (nav + footer).`,
);
