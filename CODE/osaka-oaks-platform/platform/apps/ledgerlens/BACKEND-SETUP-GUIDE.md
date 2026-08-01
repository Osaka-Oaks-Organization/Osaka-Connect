# LedgerLens Backend Integration Guide

Complete guide for adding user profiles, authentication, and database persistence to LedgerLens.

---

## 📊 Current State Analysis

### What You Already Have ✅

#### 1. **Profile Service Backend** (`/platform/services/profile/`)
- Location: `/Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform/services/profile`
- Status: **Built and ready to use**
- Port: 8787 (local)
- API Endpoints:
  - `POST /v1/resolve` - Identity resolution (get or create user)
  - `GET /v1/profile/:personId` - Retrieve user profile
  - `PATCH /v1/profile/:personId` - Update profile
  - `POST /v1/links` - Link multiple accounts
- Database: PostgreSQL (schema defined, needs setup)
- Test Mode: Can run with in-memory storage

#### 2. **Profile Client Package** (`@platform/profile-client`)
- Status: **Already installed in LedgerLens**
- Location: `packages/profile-client/`
- Already imported in: `apps/ledgerlens/src/infra/profile.ts`
- Provides TypeScript client for calling Profile Service

#### 3. **Auth Packages**
- `@platform/auth-federal` - Login.gov integration
- `@platform/auth-line` - LINE OAuth
- `@platform/auth-okta` - Okta OIDC
- All available in monorepo

#### 4. **cPanel Databases** (Your Hosting)
- **MariaDB 11.4.12** (MySQL-compatible)
  - `osakuqbj_userauth` - Has users/user_sessions/password_resets/email_verifications
  - `osakuqbj_portfolio_app` - Empty, ready for app data
- **PostgreSQL** - 1 database (currently unused)

### What LedgerLens Currently Lacks ❌

1. ❌ No authentication flow in UI
2. ❌ No backend API routes for ledger CRUD operations
3. ❌ All data stored in `localStorage` only (not persistent across devices)
4. ❌ No connection to Profile Service
5. ❌ No database for ledger entries

---

## 🎯 Recommended Architecture

### Option A: Full Platform Integration (✅ RECOMMENDED)

```
┌─────────────────────────────────────────────────┐
│              User's Browser                     │
│  ┌───────────────────────────────────────────┐  │
│  │  LedgerLens Frontend (Next.js)            │  │
│  │  - React components                       │  │
│  │  - Auth UI                                │  │
│  └─────────────┬─────────────────────────────┘  │
└────────────────┼────────────────────────────────┘
                 │ HTTP API calls
                 ▼
┌─────────────────────────────────────────────────┐
│     LedgerLens Backend (Vercel Serverless)      │
│  ┌───────────────────────────────────────────┐  │
│  │  Next.js API Routes                       │  │
│  │  - /api/ledger (CRUD)                     │  │
│  │  - /api/auth/[...nextauth]                │  │
│  │  - /api/pdf/extract (existing)            │  │
│  └─────┬────────────────────────┬────────────┘  │
└────────┼────────────────────────┼────────────────┘
         │                        │
         │ calls                  │ queries
         ▼                        ▼
┌────────────────────┐  ┌────────────────────────┐
│  Profile Service   │  │  PostgreSQL Database   │
│  (port 8787)       │  │  (Neon/Supabase)       │
│                    │  │                        │
│  - User identity   │  │  Tables:               │
│  - Auth resolution │  │  - person              │
│  - Profile data    │  │  - identity_link       │
└────────────────────┘  │  - profile             │
                        │  - ledger_entries ⭐   │
                        │  - ledger_activity ⭐  │
                        └────────────────────────┘
```

**Benefits:**
- ✅ Single source of truth for users across ALL your apps
- ✅ LedgerLens, VeteransConnect, Nihongo all share same users
- ✅ User can log in once and access all apps
- ✅ Centralized identity management
- ✅ Future-proof for multi-app ecosystem

---

## 📦 Implementation Steps

### Phase 1: Database Setup (PostgreSQL)

#### Step 1.1: Choose & Setup PostgreSQL Provider

**Option 1: Neon (Recommended - Serverless Postgres)**
```bash
# 1. Sign up at https://neon.tech (FREE tier available)
# 2. Create project: "osaka-oaks-platform"
# 3. Copy connection string:
#    postgresql://user:password@ep-xyz.us-east-2.aws.neon.tech/neondb

# Connection string format:
DATABASE_URL="postgresql://user:password@host:5432/dbname?sslmode=require"
```

**Option 2: Supabase (Has auth built-in)**
```bash
# 1. Sign up at https://supabase.com
# 2. Create project
# 3. Get connection string from Settings → Database
```

**Option 3: Use Your cPanel PostgreSQL**
```bash
# Enable remote access in cPanel
# Add your IP (or Vercel's IPs) to Remote PostgreSQL access
# Get connection details from cPanel → PostgreSQL Databases
```

#### Step 1.2: Apply Database Schema

Create a new file: `apps/ledgerlens/schema/001_init.sql`

```sql
-- Profile Service Tables (from existing design)
-- These might already exist if Profile Service is set up

CREATE TABLE IF NOT EXISTS person (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended', 'deleted')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS identity_link (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id UUID NOT NULL REFERENCES person(id) ON DELETE CASCADE,
  idp TEXT NOT NULL,  -- 'line', 'okta', 'login_gov', 'firebase', etc.
  external_sub TEXT NOT NULL,
  plane TEXT NOT NULL CHECK (plane IN ('consumer', 'veteran', 'workforce', 'business')),
  assurance_level TEXT NOT NULL CHECK (assurance_level IN ('IAL1', 'IAL2', 'IAL3')),
  aal TEXT CHECK (aal IN ('AAL1', 'AAL2', 'AAL3')),
  is_anchor BOOLEAN NOT NULL DEFAULT false,
  verified_email TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (idp, external_sub)
);

CREATE TABLE IF NOT EXISTS profile (
  person_id UUID PRIMARY KEY REFERENCES person(id) ON DELETE CASCADE,
  display_name TEXT,
  given_name TEXT,
  family_name TEXT,
  locale TEXT NOT NULL DEFAULT 'en' CHECK (locale IN ('en', 'ja')),
  timezone TEXT DEFAULT 'UTC',
  avatar_uri TEXT,
  prefs JSONB DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS app_grant (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id UUID NOT NULL REFERENCES person(id) ON DELETE CASCADE,
  app_id TEXT NOT NULL,
  org_id UUID,
  roles TEXT[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (person_id, app_id, org_id)
);

-- Ledger Tables (NEW for LedgerLens)

CREATE TABLE ledger_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id UUID NOT NULL REFERENCES person(id) ON DELETE CASCADE,
  flow TEXT NOT NULL CHECK (flow IN ('income', 'expense', 'debt')),
  label TEXT NOT NULL,
  category TEXT NOT NULL,
  amount DECIMAL(12,2) NOT NULL,
  date DATE NOT NULL,
  source TEXT DEFAULT 'manual',  -- 'manual' | 'ocr' | 'import'
  metadata JSONB DEFAULT '{}'::jsonb,  -- Store extra context
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_ledger_person ON ledger_entries(person_id);
CREATE INDEX idx_ledger_date ON ledger_entries(person_id, date DESC);
CREATE INDEX idx_ledger_flow ON ledger_entries(person_id, flow);

CREATE TABLE ledger_activity (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id UUID NOT NULL REFERENCES person(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,  -- 'entry' | 'delete' | 'clear' | 'ocr' | 'import'
  summary TEXT NOT NULL,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_activity_person ON ledger_activity(person_id, created_at DESC);

-- Update triggers for updated_at
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER ledger_entries_updated_at
  BEFORE UPDATE ON ledger_entries
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER profile_updated_at
  BEFORE UPDATE ON profile
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();
```

#### Step 1.3: Apply Schema to Database

```bash
# Using psql command line:
psql "postgresql://user:password@host:5432/dbname?sslmode=require" < apps/ledgerlens/schema/001_init.sql

# Or using Neon SQL Editor:
# 1. Go to Neon console → SQL Editor
# 2. Paste the SQL above
# 3. Run

# Or using Supabase:
# 1. Go to SQL Editor in Supabase dashboard
# 2. Paste and run
```

---

### Phase 2: Profile Service Setup

#### Step 2.1: Configure Profile Service

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform/services/profile

# Create .env file
cat > .env << 'EOF'
DATABASE_URL=postgresql://user:password@host:5432/dbname?sslmode=require
PROFILE_SERVICE_TOKEN=your-secure-random-token-here-change-this
PORT=8787
NODE_ENV=development
EOF

# Generate a secure token:
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
# Put that token in PROFILE_SERVICE_TOKEN
```

#### Step 2.2: Test Profile Service

```bash
# Install dependencies (if not already done)
pnpm install

# Run tests
pnpm --filter @platform/profile-service test

# Start development server
pnpm --filter @platform/profile-service dev

# Test health endpoint in another terminal:
curl http://127.0.0.1:8787/health
# Should return: {"ok": true}

# Test resolve endpoint:
curl -X POST http://127.0.0.1:8787/v1/resolve \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -d '{
    "idp": "firebase",
    "external_sub": "test@example.com",
    "assurance_level": "IAL1",
    "verified_email": "test@example.com",
    "allow_standalone_consumer": true
  }'
```

---

### Phase 3: Add Database Client to LedgerLens

#### Step 3.1: Install Database Driver

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform/apps/ledgerlens

# Install Neon serverless driver (works with Vercel Edge)
pnpm add @neondatabase/serverless

# For traditional Node.js runtime, you can also use:
# pnpm add pg @types/pg
```

#### Step 3.2: Create Database Client

Create file: `src/lib/db.ts`

```typescript
import { neon, neonConfig } from '@neondatabase/serverless';

// Enable connection caching for Vercel Edge functions
neonConfig.fetchConnectionCache = true;

// Create SQL client
const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error('DATABASE_URL environment variable is not set');
}

export const sql = neon(connectionString);

// Helper types
export interface LedgerEntry {
  id: string;
  person_id: string;
  flow: 'income' | 'expense' | 'debt';
  label: string;
  category: string;
  amount: number;
  date: string;
  source: string;
  metadata?: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface LedgerActivity {
  id: string;
  person_id: string;
  kind: string;
  summary: string;
  metadata?: Record<string, unknown>;
  created_at: string;
}
```

#### Step 3.3: Add Environment Variables

```bash
# Add to .env.local (for local development)
cat >> .env.local << 'EOF'
DATABASE_URL=postgresql://user:password@host:5432/dbname?sslmode=require
PROFILE_SERVICE_URL=http://127.0.0.1:8787
PROFILE_SERVICE_TOKEN=your-token-here
NEXTAUTH_SECRET=generate-with-openssl-rand-base64-32
NEXTAUTH_URL=http://localhost:3001
EOF

# For production (add to Vercel):
# 1. Go to Vercel dashboard → LedgerLens project → Settings → Environment Variables
# 2. Add each variable above
```

---

### Phase 4: Create Ledger API Routes

#### Step 4.1: Create GET/POST Ledger Route

Create file: `src/app/api/ledger/route.ts`

```typescript
import { NextResponse } from 'next/server';
import { sql, type LedgerEntry } from '@/lib/db';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

// Helper to get person_id from session (placeholder for now)
async function getPersonId(req: Request): Promise<string | null> {
  // TODO: Replace with real session check (Phase 5)
  // For now, use a test user ID
  return 'test-person-id';
}

// GET /api/ledger - Get all entries for current user
export async function GET(req: Request) {
  try {
    const personId = await getPersonId(req);
    
    if (!personId) {
      return NextResponse.json(
        { ok: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }
    
    const entries = await sql<LedgerEntry[]>`
      SELECT * FROM ledger_entries 
      WHERE person_id = ${personId}
      ORDER BY date DESC, created_at DESC
      LIMIT 1000
    `;
    
    return NextResponse.json({ ok: true, entries });
  } catch (error) {
    console.error('[GET /api/ledger]', error);
    return NextResponse.json(
      { ok: false, error: 'Failed to fetch entries' },
      { status: 500 }
    );
  }
}

// POST /api/ledger - Create new entry
export async function POST(req: Request) {
  try {
    const personId = await getPersonId(req);
    
    if (!personId) {
      return NextResponse.json(
        { ok: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }
    
    const body = await req.json();
    
    // Validate required fields
    if (!body.flow || !body.label || !body.category || !body.amount || !body.date) {
      return NextResponse.json(
        { ok: false, error: 'Missing required fields' },
        { status: 400 }
      );
    }
    
    const [entry] = await sql<LedgerEntry[]>`
      INSERT INTO ledger_entries 
        (person_id, flow, label, category, amount, date, source, metadata)
      VALUES 
        (${personId}, ${body.flow}, ${body.label}, ${body.category}, 
         ${body.amount}, ${body.date}, ${body.source || 'manual'}, 
         ${JSON.stringify(body.metadata || {})})
      RETURNING *
    `;
    
    // Log activity
    await sql`
      INSERT INTO ledger_activity (person_id, kind, summary)
      VALUES (${personId}, 'entry', 
              ${`${body.flow} ${body.label} ${body.amount}`})
    `;
    
    return NextResponse.json({ ok: true, entry });
  } catch (error) {
    console.error('[POST /api/ledger]', error);
    return NextResponse.json(
      { ok: false, error: 'Failed to create entry' },
      { status: 500 }
    );
  }
}
```

#### Step 4.2: Create DELETE Route

Create file: `src/app/api/ledger/[id]/route.ts`

```typescript
import { NextResponse } from 'next/server';
import { sql } from '@/lib/db';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

async function getPersonId(req: Request): Promise<string | null> {
  return 'test-person-id';  // TODO: Replace with real auth
}

export async function DELETE(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const personId = await getPersonId(req);
    
    if (!personId) {
      return NextResponse.json(
        { ok: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }
    
    // Delete entry (only if it belongs to this user)
    const result = await sql`
      DELETE FROM ledger_entries 
      WHERE id = ${params.id} AND person_id = ${personId}
      RETURNING id
    `;
    
    if (result.length === 0) {
      return NextResponse.json(
        { ok: false, error: 'Entry not found' },
        { status: 404 }
      );
    }
    
    // Log activity
    await sql`
      INSERT INTO ledger_activity (person_id, kind, summary)
      VALUES (${personId}, 'delete', ${`Removed ${params.id.slice(0, 8)}`})
    `;
    
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('[DELETE /api/ledger/:id]', error);
    return NextResponse.json(
      { ok: false, error: 'Failed to delete entry' },
      { status: 500 }
    );
  }
}
```

#### Step 4.3: Create Activity Route

Create file: `src/app/api/activity/route.ts`

```typescript
import { NextResponse } from 'next/server';
import { sql, type LedgerActivity } from '@/lib/db';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

async function getPersonId(req: Request): Promise<string | null> {
  return 'test-person-id';  // TODO: Replace
}

// GET /api/activity
export async function GET(req: Request) {
  try {
    const personId = await getPersonId(req);
    
    if (!personId) {
      return NextResponse.json(
        { ok: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }
    
    const activity = await sql<LedgerActivity[]>`
      SELECT * FROM ledger_activity 
      WHERE person_id = ${personId}
      ORDER BY created_at DESC
      LIMIT 200
    `;
    
    return NextResponse.json({ ok: true, activity });
  } catch (error) {
    console.error('[GET /api/activity]', error);
    return NextResponse.json(
      { ok: false, error: 'Failed to fetch activity' },
      { status: 500 }
    );
  }
}

// DELETE /api/activity - Clear all activity
export async function DELETE(req: Request) {
  try {
    const personId = await getPersonId(req);
    
    if (!personId) {
      return NextResponse.json(
        { ok: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }
    
    await sql`
      DELETE FROM ledger_activity 
      WHERE person_id = ${personId}
    `;
    
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('[DELETE /api/activity]', error);
    return NextResponse.json(
      { ok: false, error: 'Failed to clear activity' },
      { status: 500 }
    );
  }
}
```

---

### Phase 5: Add Authentication (NextAuth.js)

#### Step 5.1: Install NextAuth

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform/apps/ledgerlens

pnpm add next-auth@beta @auth/core
```

#### Step 5.2: Create Auth Configuration

Create file: `src/app/api/auth/[...nextauth]/route.ts`

```typescript
import NextAuth from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import { getProfileClient } from '@/infra/profile';

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    CredentialsProvider({
      id: 'email',
      name: 'Email',
      credentials: {
        email: { label: 'Email', type: 'email', placeholder: 'you@example.com' },
      },
      async authorize(credentials) {
        if (!credentials?.email) {
          throw new Error('Email required');
        }

        try {
          // Use Profile Service to resolve or create user
          const profileClient = getProfileClient();
          
          const profile = await profileClient.resolve({
            idp: 'firebase',  // Use 'firebase' as a demo IDP
            external_sub: credentials.email as string,
            assurance_level: 'IAL1',
            verified_email: credentials.email as string,
            allow_standalone_consumer: true,
          });

          return {
            id: profile.person_id,
            email: credentials.email as string,
            name: profile.display_name || credentials.email as string,
          };
        } catch (error) {
          console.error('[Auth] Failed to resolve profile:', error);
          throw new Error('Authentication failed');
        }
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
      }
      return token;
    },
    async session({ session, token }) {
      if (token?.id) {
        session.user.id = token.id as string;
      }
      return session;
    },
  },
  pages: {
    signIn: '/login',
  },
  session: {
    strategy: 'jwt',
  },
});

export { handlers as GET, handlers as POST };
```

#### Step 5.3: Update API Routes with Auth

Update `src/app/api/ledger/route.ts`:

```typescript
import { auth } from '@/app/api/auth/[...nextauth]/route';

async function getPersonId(req: Request): Promise<string | null> {
  const session = await auth();
  return session?.user?.id || null;
}

// Rest of code stays the same...
```

#### Step 5.4: Create Login Page

Create file: `src/app/login/page.tsx`

```typescript
'use client';

import { signIn } from 'next-auth/react';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);

    try {
      const result = await signIn('email', {
        email,
        redirect: false,
      });

      if (result?.ok) {
        router.push('/workspace');
      } else {
        alert('Login failed');
      }
    } catch (error) {
      console.error('Login error:', error);
      alert('Login failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="panel" style={{ maxWidth: '400px', margin: '2rem auto' }}>
      <h1>Sign In to LedgerLens</h1>
      <form onSubmit={handleSubmit}>
        <label style={{ display: 'block', marginBottom: '0.5rem' }}>
          Email
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            required
            style={{
              width: '100%',
              padding: '0.5rem',
              marginTop: '0.25rem',
              border: '1px solid var(--fog)',
              borderRadius: '4px',
            }}
          />
        </label>
        <button
          type="submit"
          className="btn btn-primary"
          disabled={loading}
          style={{ width: '100%', marginTop: '1rem' }}
        >
          {loading ? 'Signing in...' : 'Sign In'}
        </button>
      </form>
      <p className="muted" style={{ marginTop: '1rem', fontSize: '0.85rem' }}>
        For demo purposes, any email will work. This creates or logs into your profile.
      </p>
    </div>
  );
}
```

---

### Phase 6: Update Frontend to Use API

#### Step 6.1: Update Ledger Store

Update `src/components/ledger-ui.tsx`:

```typescript
// Replace localStorage with API calls

export function useLedgerStore() {
  const [lines, setLines] = useState<FinanceLine[]>([]);
  const [activity, setActivity] = useState<ActivityEvent[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [loading, setLoading] = useState(false);

  // Load from API on mount
  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        // Fetch entries
        const entriesRes = await fetch('/api/ledger');
        if (entriesRes.ok) {
          const { entries } = await entriesRes.json();
          setLines(entries || []);
        }

        // Fetch activity
        const activityRes = await fetch('/api/activity');
        if (activityRes.ok) {
          const { activity: acts } = await activityRes.json();
          setActivity(acts || []);
        }
      } catch (error) {
        console.error('Failed to load data:', error);
      } finally {
        setLoading(false);
        setHydrated(true);
      }
    }

    loadData();
  }, []);

  const log = useCallback(async (kind: string, summary: string) => {
    // Update local state immediately
    const newActivity = {
      id: uid(),
      at: new Date().toISOString(),
      kind,
      summary,
    };
    setActivity((a) => [newActivity, ...a]);

    // Note: Activity is logged automatically by API routes
  }, []);

  const addLine = useCallback(
    async (partial: Omit<FinanceLine, 'id'>) => {
      try {
        const res = await fetch('/api/ledger', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(partial),
        });

        if (!res.ok) throw new Error('Failed to add entry');

        const { entry } = await res.json();
        setLines((prev) => [entry, ...prev]);
        
        // Refresh activity
        const activityRes = await fetch('/api/activity');
        if (activityRes.ok) {
          const { activity: acts } = await activityRes.json();
          setActivity(acts || []);
        }

        return entry;
      } catch (error) {
        console.error('Failed to add line:', error);
        throw error;
      }
    },
    [],
  );

  const removeLine = useCallback(async (id: string) => {
    try {
      const res = await fetch(`/api/ledger/${id}`, {
        method: 'DELETE',
      });

      if (!res.ok) throw new Error('Failed to delete entry');

      setLines((prev) => prev.filter((l) => l.id !== id));
      
      // Refresh activity
      const activityRes = await fetch('/api/activity');
      if (activityRes.ok) {
        const { activity: acts } = await activityRes.json();
        setActivity(acts || []);
      }
    } catch (error) {
      console.error('Failed to remove line:', error);
      throw error;
    }
  }, []);

  const clearAll = useCallback(async () => {
    // TODO: Add API endpoint for bulk delete
    try {
      for (const line of lines) {
        await removeLine(line.id);
      }
    } catch (error) {
      console.error('Failed to clear all:', error);
    }
  }, [lines, removeLine]);

  const clearActivity = useCallback(async () => {
    try {
      const res = await fetch('/api/activity', {
        method: 'DELETE',
      });

      if (!res.ok) throw new Error('Failed to clear activity');

      setActivity([]);
    } catch (error) {
      console.error('Failed to clear activity:', error);
      throw error;
    }
  }, []);

  return {
    lines,
    activity,
    hydrated,
    loading,
    addLine,
    removeLine,
    clearAll,
    clearActivity,
    log,
  };
}
```

---

## 🧪 Testing Strategy

### Local Testing

```bash
# Terminal 1: Start Profile Service
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform/services/profile
pnpm dev

# Terminal 2: Start LedgerLens
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform/apps/ledgerlens
pnpm dev

# Terminal 3: Test API endpoints
# Test login
curl -X POST http://localhost:3001/api/auth/callback/credentials \
  -H "Content-Type: application/json" \
  -d '{"email": "test@example.com"}'

# Test create entry (after getting session cookie)
curl -X POST http://localhost:3001/api/ledger \
  -H "Content-Type: application/json" \
  -b "next-auth.session-token=YOUR_SESSION_TOKEN" \
  -d '{
    "flow": "income",
    "label": "Salary",
    "category": "Work",
    "amount": 5000,
    "date": "2026-07-23"
  }'

# Test get entries
curl http://localhost:3001/api/ledger \
  -b "next-auth.session-token=YOUR_SESSION_TOKEN"
```

### Database Testing

```sql
-- Check profile was created
SELECT * FROM person LIMIT 5;
SELECT * FROM profile LIMIT 5;

-- Check ledger entries
SELECT * FROM ledger_entries ORDER BY created_at DESC LIMIT 10;

-- Check activity
SELECT * FROM ledger_activity ORDER BY created_at DESC LIMIT 10;
```

---

## 📋 Migration Checklist

### Phase 1: Database ☐
- [ ] Sign up for Neon or Supabase
- [ ] Get DATABASE_URL connection string
- [ ] Apply schema (001_init.sql)
- [ ] Verify tables created
- [ ] Test connection with `psql` or SQL Editor

### Phase 2: Profile Service ☐
- [ ] Create services/profile/.env
- [ ] Set DATABASE_URL and PROFILE_SERVICE_TOKEN
- [ ] Run `pnpm --filter @platform/profile-service dev`
- [ ] Test /health endpoint
- [ ] Test /v1/resolve endpoint

### Phase 3: LedgerLens Database Client ☐
- [ ] Install @neondatabase/serverless
- [ ] Create src/lib/db.ts
- [ ] Add DATABASE_URL to .env.local
- [ ] Test database connection

### Phase 4: API Routes ☐
- [ ] Create src/app/api/ledger/route.ts (GET, POST)
- [ ] Create src/app/api/ledger/[id]/route.ts (DELETE)
- [ ] Create src/app/api/activity/route.ts
- [ ] Test with curl or Postman

### Phase 5: Authentication ☐
- [ ] Install next-auth@beta
- [ ] Create src/app/api/auth/[...nextauth]/route.ts
- [ ] Generate NEXTAUTH_SECRET
- [ ] Create src/app/login/page.tsx
- [ ] Update API routes to use auth()
- [ ] Test login flow

### Phase 6: Frontend Migration ☐
- [ ] Update useLedgerStore with API calls
- [ ] Remove localStorage persistence
- [ ] Add loading states
- [ ] Add error handling
- [ ] Test full CRUD flow
- [ ] Test activity tracking

### Phase 7: Production Deployment ☐
- [ ] Add all environment variables to Vercel
- [ ] Deploy Profile Service (if needed)
- [ ] Deploy LedgerLens
- [ ] Test in production
- [ ] Monitor for errors

---

## 🚀 Quick Start (30-Minute MVP)

Want to test the basics? Here's the fastest path:

```bash
# 1. Set up Neon database (5 min)
# - Go to https://neon.tech
# - Create project
# - Run schema SQL in SQL Editor
# - Copy DATABASE_URL

# 2. Install dependencies (2 min)
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform/apps/ledgerlens
pnpm add @neondatabase/serverless

# 3. Create minimal setup (10 min)
# - Create src/lib/db.ts
# - Create src/app/api/ledger/route.ts (just POST)
# - Add DATABASE_URL to .env.local

# 4. Test (5 min)
pnpm dev
# Use curl to POST an entry

# 5. Update frontend (8 min)
# - Modify addLine in ledger-ui.tsx to call API
# - Test creating an entry from UI
```

---

## 🆘 Troubleshooting

### Database Connection Issues

```bash
# Test connection with psql
psql "postgresql://user:password@host:5432/dbname?sslmode=require"

# Check DATABASE_URL format
echo $DATABASE_URL

# Verify Vercel can connect (check egress IPs if using cPanel)
```

### Profile Service Not Starting

```bash
# Check port availability
lsof -i :8787

# Check DATABASE_URL is set
cd services/profile
cat .env

# Check logs
pnpm --filter @platform/profile-service dev 2>&1 | tee profile.log
```

### NextAuth Session Issues

```bash
# Verify NEXTAUTH_SECRET is set
echo $NEXTAUTH_SECRET

# Check session in browser DevTools
# Application → Cookies → next-auth.session-token

# Clear cookies and try again
```

---

## 📚 Resources

- **Neon Documentation**: https://neon.tech/docs
- **NextAuth.js**: https://next-auth.js.org/
- **Neon Serverless Driver**: https://github.com/neondatabase/serverless
- **Profile Service README**: `/services/profile/README.md`
- **Backend Integration Guide**: `/BACKEND-INTEGRATION.md`

---

## 🎯 Next Steps

Once you have the basic backend working:

1. **Add Login.gov Integration** - Use `@platform/auth-federal`
2. **Multi-device Sync** - Data automatically syncs via database
3. **Sharing & Collaboration** - Add app_grant entries
4. **PDF Storage** - Store PDFs in database or S3
5. **Real-time Updates** - Add WebSocket support
6. **Offline Support** - Keep localStorage as cache, sync when online

---

## ❓ Need Help?

Would you like me to:
1. ✍️ Generate any of these files in full?
2. 🗄️ Create the database schema migration?
3. 🧪 Build a test harness?
4. 🚀 Set up deployment scripts?
5. 🔐 Configure Login.gov or other OAuth providers?

Let me know what you'd like to tackle first!
