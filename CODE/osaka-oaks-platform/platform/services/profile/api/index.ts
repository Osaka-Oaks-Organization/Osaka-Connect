import type { VercelRequest, VercelResponse } from '@vercel/node';

/**
 * Vercel serverless entry for Profile Service.
 * /health answers without loading Hono so cold-start/import failures don't take down probes.
 */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  const path = (req.url ?? '').split('?')[0] ?? '';
  if (path === '/health' || path.endsWith('/health')) {
    res.status(200).json({ ok: true, service: 'profile' });
    return;
  }

  try {
    const { default: honoHandler } = await import('./hono.js');
    return await honoHandler(req, res);
  } catch (err) {
    console.error('[profile-service] handler boot failed', err);
    res.status(500).json({
      ok: false,
      error: 'FUNCTION_BOOT_FAILED',
      message: err instanceof Error ? err.message : String(err),
    });
  }
}
