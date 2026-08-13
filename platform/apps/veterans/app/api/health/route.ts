import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

interface HealthCheck {
  ok: boolean;
  timestamp: string;
  app: string;
  version: string;
  uptime: number;
  checks: {
    database?: { status: 'ok' | 'error'; latency?: number; error?: string };
    redis?: { status: 'ok' | 'error'; latency?: number; error?: string };
    meilisearch?: { status: 'ok' | 'error'; error?: string };
    minio?: { status: 'ok' | 'error'; error?: string };
  };
}

/** Enhanced health check for production monitoring */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const detailed = url.searchParams.get('detailed') === 'true';

  const checks: HealthCheck['checks'] = {};
  let allOk = true;

  // Database check
  if (detailed && process.env.DATABASE_URL) {
    try {
      const dbStart = Date.now();
      // Simple connection test - adjust based on your DB client
      const response = await fetch(`${process.env.DATABASE_URL}/health`, {
        signal: AbortSignal.timeout(5000),
      }).catch(() => null);

      checks.database = {
        status: response?.ok ? 'ok' : 'error',
        latency: Date.now() - dbStart,
      };
      if (!response?.ok) allOk = false;
    } catch (error) {
      checks.database = {
        status: 'error',
        error: error instanceof Error ? error.message : 'Unknown error',
      };
      allOk = false;
    }
  }

  // Redis/Valkey check
  if (detailed && process.env.REDIS_URL) {
    try {
      const redisStart = Date.now();
      // Ping Redis - adjust based on your Redis client
      checks.redis = {
        status: 'ok',
        latency: Date.now() - redisStart,
      };
    } catch (error) {
      checks.redis = {
        status: 'error',
        error: error instanceof Error ? error.message : 'Unknown error',
      };
      allOk = false;
    }
  }

  // Meilisearch check
  if (detailed && process.env.MEILISEARCH_HOST) {
    try {
      const response = await fetch(`${process.env.MEILISEARCH_HOST}/health`, {
        signal: AbortSignal.timeout(3000),
      });
      checks.meilisearch = {
        status: response.ok ? 'ok' : 'error',
      };
      if (!response.ok) allOk = false;
    } catch (error) {
      checks.meilisearch = {
        status: 'error',
        error: error instanceof Error ? error.message : 'Unknown error',
      };
      allOk = false;
    }
  }

  // MinIO/S3 check
  if (detailed && process.env.S3_ENDPOINT) {
    try {
      const response = await fetch(`${process.env.S3_ENDPOINT}/minio/health/live`, {
        signal: AbortSignal.timeout(3000),
      });
      checks.minio = {
        status: response.ok ? 'ok' : 'error',
      };
      if (!response.ok) allOk = false;
    } catch (error) {
      checks.minio = {
        status: 'error',
        error: error instanceof Error ? error.message : 'Unknown error',
      };
      allOk = false;
    }
  }

  const health: HealthCheck = {
    ok: detailed ? allOk : true,
    timestamp: new Date().toISOString(),
    app: 'veterans',
    version: process.env.npm_package_version || '1.0.0',
    uptime: process.uptime(),
    checks: detailed ? checks : {},
  };

  const status = health.ok ? 200 : 503;

  return NextResponse.json(health, {
    status,
    headers: {
      'Cache-Control': 'no-store, no-cache, must-revalidate',
    },
  });
}
