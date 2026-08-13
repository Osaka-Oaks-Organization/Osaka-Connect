import { describe, expect, it } from 'vitest';
import { ROUTES, FLAT } from './registry';

const MAX_DEPTH = 4;

describe('four-click route depth', () => {
  it('reaches every static route within ≤4 clicks via inNav + inFooter', () => {
    const reachable = new Map<string, number>([['/', 0]]);
    const queue = [{ path: '/', depth: 0 }];
    const topLevelNav = ROUTES.filter((r) => r.inNav)
      .flatMap((r) => [r, ...(r.children || [])])
      .filter((r) => r.inNav);
    const footer = FLAT.filter((r) => r.inFooter);
    const destinations = [...topLevelNav, ...footer];

    while (queue.length > 0) {
      const current = queue.shift()!;
      if (current.depth >= MAX_DEPTH) continue;
      for (const navItem of destinations) {
        if (!reachable.has(navItem.path)) {
          reachable.set(navItem.path, current.depth + 1);
          queue.push({ path: navItem.path, depth: current.depth + 1 });
        }
      }
    }

    const unreachable = FLAT.filter((r) => !r.path.includes(':') && !reachable.has(r.path));
    expect(unreachable.map((r) => r.path)).toEqual([]);
  });

  it('has unique route ids', () => {
    const ids = FLAT.map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
