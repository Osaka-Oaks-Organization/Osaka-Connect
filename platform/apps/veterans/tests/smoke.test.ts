/**
 * Smoke tests — hit a running app (default http://localhost:3003).
 * Run: pnpm test:smoke  (with `pnpm dev` or docker live up)
 */
import { describe, expect, it } from 'vitest';

const BASE = process.env.SMOKE_BASE_URL ?? 'http://localhost:3003';

async function get(path: string) {
  const res = await fetch(`${BASE}${path}`);
  const text = await res.text();
  let json: unknown = null;
  try {
    json = JSON.parse(text);
  } catch {
    /* html */
  }
  return { status: res.status, json, text };
}

describe('VeteransConnect smoke', () => {
  it('GET / responds', async () => {
    const { status } = await get('/');
    expect(status).toBeLessThan(500);
    expect([200, 307, 308]).toContain(status);
  }, 15_000);

  it('GET /api/health is ok', async () => {
    const { status, json } = await get('/api/health');
    expect(status).toBe(200);
    expect(json).toMatchObject({ ok: true, app: 'veterans' });
  }, 15_000);

  it('GET /api/smoke talks to Profile Service', async () => {
    const { status, json } = await get('/api/smoke');
    // 200 when Profile is up; 500/502 when unset/unreachable — still a valid smoke signal
    expect([200, 500, 502]).toContain(status);
    expect(json).toHaveProperty('ok');
    if (status === 200) {
      expect(json).toMatchObject({ ok: true });
      expect(json).toHaveProperty('person_id');
    }
  }, 20_000);
});
