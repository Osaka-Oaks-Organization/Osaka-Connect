import cors from 'cors'
import express from 'express'
import { neon } from '@neondatabase/serverless'
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const distDir = path.resolve(__dirname, '../dist')

const app = express()
const port = Number(process.env.PORT ?? 8787)
const isProd = process.env.NODE_ENV === 'production'
const corsOrigin = process.env.CORS_ORIGIN ?? (isProd ? true : 'http://localhost:5173')

app.use(cors({ origin: corsOrigin }))
app.use(express.json())

const databaseUrl = process.env.DATABASE_URL
const sql = databaseUrl ? neon(databaseUrl) : null

async function ensureSchema() {
  if (!sql) return
  await sql`
    CREATE TABLE IF NOT EXISTS veteran_profiles (
      id TEXT PRIMARY KEY,
      okta_sub TEXT UNIQUE NOT NULL,
      email TEXT,
      display_name TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `
}

app.get('/api/health', async (_req, res) => {
  if (!sql) {
    res.json({
      ok: true,
      db: false,
      message: 'DATABASE_URL not set',
      oktaConfigured: Boolean(
        process.env.VITE_OKTA_ISSUER || process.env.OKTA_ISSUER
      ) && Boolean(process.env.VITE_OKTA_CLIENT_ID),
    })
    return
  }
  try {
    await sql`SELECT 1`
    res.json({
      ok: true,
      db: true,
      oktaConfigured: Boolean(
        process.env.VITE_OKTA_ISSUER || process.env.OKTA_ISSUER
      ) && Boolean(process.env.VITE_OKTA_CLIENT_ID),
    })
  } catch (err) {
    res.status(500).json({
      ok: false,
      db: false,
      error: err instanceof Error ? err.message : 'db error',
    })
  }
})

/** Runtime Okta config for the SPA (avoids empty bake-time VITE_*). */
app.get('/config.js', (_req, res) => {
  const config = {
    oktaIssuer: process.env.VITE_OKTA_ISSUER || process.env.OKTA_ISSUER || '',
    oktaClientId: process.env.VITE_OKTA_CLIENT_ID || '',
    oktaRedirectUri:
      process.env.VITE_OKTA_REDIRECT_URI ||
      `http://localhost:${process.env.HOST_PORT || '8090'}/login/callback`,
  }
  res.setHeader('content-type', 'text/javascript; charset=utf-8')
  res.setHeader('cache-control', 'no-store')
  res.send(`window.__VETERANCONNECT_CONFIG__=${JSON.stringify(config)};`)
})

app.get('/api/profile/:oktaSub', async (req, res) => {
  if (!sql) {
    res.status(503).json({ error: 'DATABASE_URL not configured' })
    return
  }
  try {
    const rows = await sql`
      SELECT id, okta_sub, email, display_name, created_at, updated_at
      FROM veteran_profiles
      WHERE okta_sub = ${req.params.oktaSub}
      LIMIT 1
    `
    if (!rows[0]) {
      res.status(404).json({ error: 'not found' })
      return
    }
    res.json(rows[0])
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'query failed' })
  }
})

app.post('/api/profile', async (req, res) => {
  if (!sql) {
    res.status(503).json({ error: 'DATABASE_URL not configured' })
    return
  }
  const { okta_sub, email = null, display_name = null } = req.body ?? {}
  if (!okta_sub || typeof okta_sub !== 'string') {
    res.status(400).json({ error: 'okta_sub required' })
    return
  }
  try {
    const id = randomUUID()
    const rows = await sql`
      INSERT INTO veteran_profiles (id, okta_sub, email, display_name)
      VALUES (${id}, ${okta_sub}, ${email}, ${display_name})
      ON CONFLICT (okta_sub) DO UPDATE SET
        email = EXCLUDED.email,
        display_name = EXCLUDED.display_name,
        updated_at = NOW()
      RETURNING id, okta_sub, email, display_name, created_at, updated_at
    `
    res.json(rows[0])
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'upsert failed' })
  }
})

if (isProd) {
  app.use(express.static(distDir, { index: false, maxAge: '1h' }))
  app.get(/^(?!\/api).*/, (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'))
  })
}

await ensureSchema().catch((err) => {
  console.warn('[api] schema init skipped/failed:', err instanceof Error ? err.message : err)
})

app.listen(port, '0.0.0.0', () => {
  console.log(`[api] VeteransConnect on http://0.0.0.0:${port} (${isProd ? 'prod' : 'dev'})`)
  console.log(`[api] Neon: ${sql ? 'configured' : 'not configured (set DATABASE_URL)'}`)
})
