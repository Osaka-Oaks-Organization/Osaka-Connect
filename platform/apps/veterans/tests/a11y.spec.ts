/**
 * Accessibility smoke — requires Playwright browsers:
 *   npx playwright install chromium
 *   npm run test:a11y
 *
 * Starts against NEXT_PUBLIC_APP_URL or http://localhost:3003 (dev server must be up).
 */
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const base = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3003';

const PAGES = ['/', '/capability-statement', '/certifications', '/accessibility', '/contact'];

for (const path of PAGES) {
  test(`a11y: ${path}`, async ({ page }) => {
    await page.goto(`${base}${path}`, { waitUntil: 'domcontentloaded' });
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
    expect(results.violations, JSON.stringify(results.violations, null, 2)).toEqual([]);
  });
}
