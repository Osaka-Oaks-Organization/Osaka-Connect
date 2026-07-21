# Backend Integration Guide - Profile Service + Applications

Complete guide showing how to integrate the Profile Service backend with all frontend applications.

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                     Application Layer                           │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  Frontend Apps (Next.js)                                        │
│  ├─ LedgerLens      (Login.gov → VA APIs)                      │
│  ├─ VeteransConnect (Login.gov → VA APIs)                      │
│  ├─ Nihongo         (LINE → Learning data)                     │
│  └─ VC-Staff        (Okta → Staff operations)                  │
│                      │                                          │
│                      ▼ HTTP REST API                            │
│                                                                 │
│  Profile Service Backend (Port 3100)                           │
│  ├─ /v1/resolve          - Identity resolution                 │
│  ├─ /v1/profile/:id      - Get/Update profile                  │
│  ├─ /v1/links            - Explicit identity linking           │
│  ├─ /auth/line/*         - LINE OAuth flow                     │
│  ├─ /auth/okta/*         - Okta OIDC flow                      │
│  └─ /auth/login.gov/*    - Login.gov OIDC flow                 │
│                      │                                          │
│                      ▼                                          │
│                                                                 │
│  Database (PostgreSQL)                                          │
│  ├─ person           - Canonical person records                │
│  ├─ identity_link    - IdP mappings                            │
│  ├─ profile          - Shared attributes                       │
│  └─ app_grant        - App permissions & roles                 │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

---

## Part 1: Profile Service Backend API

### Endpoint Reference

#### 1. Identity Resolution

**POST /v1/resolve**

Resolve or create a person from IdP credentials. This is the **main integration point**.

**Request:**
```json
{
  "idp": "line" | "okta" | "login_gov" | "auth0" | "firebase" | "id_me",
  "external_sub": "U1234567890abcdef",
  "assurance_level": "IAL1" | "IAL2" | "IAL3",
  "aal": "AAL1" | "AAL2" | "AAL3" | null,
  "verified_email": "user@example.com" | null,
  "given_name": "John" | null,
  "family_name": "Doe" | null,
  "display_name": "John Doe" | null,
  "locale_hint": "en" | "ja" | null,
  "allow_standalone_consumer": true | false,
  "attach_to_person_id": "uuid" | null
}
```

**Response:**
```json
{
  "person_id": "550e8400-e29b-41d4-a716-446655440000",
  "identity_link_id": "660e8400-e29b-41d4-a716-446655440001",
  "profile": {
    "person_id": "550e8400-e29b-41d4-a716-446655440000",
    "display_name": "John Doe",
    "given_name": "John",
    "family_name": "Doe",
    "locale": "en",
    "timezone": "UTC",
    "avatar_uri": null,
    "primary_email": "user@example.com",
    "preferences": {}
  },
  "plane": "consumer" | "veteran" | "workforce" | "business",
  "assurance_level": "IAL1" | "IAL2" | "IAL3"
}
```

#### 2. Get Profile

**GET /v1/profile/:personId**

Retrieve a person's profile by `person_id`.

**Response:**
```json
{
  "person_id": "550e8400-e29b-41d4-a716-446655440000",
  "display_name": "John Doe",
  "given_name": "John",
  "family_name": "Doe",
  "locale": "en",
  "timezone": "America/New_York",
  "avatar_uri": "https://...",
  "primary_email": "user@example.com",
  "preferences": {
    "theme": "dark",
    "notifications": true
  }
}
```

#### 3. Update Profile

**PATCH /v1/profile/:personId**

Update profile attributes.

**Request:**
```json
{
  "display_name": "John Smith",
  "locale": "ja",
  "timezone": "Asia/Tokyo",
  "preferences": {
    "theme": "light"
  }
}
```

#### 4. Explicit Identity Linking

**POST /v1/links**

Link a new identity to an existing person.

**Request:**
```json
{
  "idp": "okta",
  "external_sub": "00u1a2b3c4d5e6f7g8h9",
  "assurance_level": "IAL2",
  "attach_to_person_id": "550e8400-e29b-41d4-a716-446655440000",
  "verified_email": "john@company.com"
}
```

### OAuth Flow Endpoints

#### LINE Authentication

```
GET  /auth/line/login     → Redirect to LINE OAuth
GET  /auth/line/callback  → Handle LINE callback
```

#### Okta Authentication

```
GET  /auth/okta/login     → Redirect to Okta OIDC
GET  /auth/okta/callback  → Handle Okta callback
```

#### Login.gov Authentication

```
GET  /auth/login.gov/login     → Redirect to Login.gov
GET  /auth/login.gov/callback  → Handle Login.gov callback
```

---

## Part 2: Application Integration Patterns

### Pattern A: Nihongo App (LINE Integration)

#### Flow Diagram
```
┌─────────┐         ┌──────────────┐         ┌─────────────┐
│  LINE   │         │   Nihongo    │         │  Profile    │
│  User   │         │   Frontend   │         │  Service    │
└────┬────┘         └──────┬───────┘         └──────┬──────┘
     │                     │                        │
     │  Opens app in LINE  │                        │
     ├────────────────────>│                        │
     │                     │                        │
     │                     │ initializeLiff()       │
     │                     │ (auto-login)           │
     │                     │                        │
     │  ← LINE Profile     │                        │
     │    userId           │                        │
     │                     │                        │
     │                     │ POST /v1/resolve       │
     │                     │ { idp: "line",         │
     │                     │   external_sub: userId }│
     │                     ├───────────────────────>│
     │                     │                        │
     │                     │ ← { person_id, profile }│
     │                     │<───────────────────────┤
     │                     │                        │
     │  Store person_id    │                        │
     │  in sessionStorage  │                        │
```

#### Implementation

**1. LIFF Initialization (`apps/nihongo/src/lib/liff.ts`)**

```typescript
import liff from '@line/liff';

export async function initializeAndSync() {
  // Initialize LIFF
  await liff.init({ liffId: process.env.NEXT_PUBLIC_LIFF_ID });
  
  if (!liff.isLoggedIn()) {
    liff.login();
    return null;
  }
  
  // Get LINE profile
  const profile = await liff.getProfile();
  
  // Sync with Profile Service
  const response = await fetch(
    `${process.env.NEXT_PUBLIC_PROFILE_SERVICE_URL}/v1/resolve`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        idp: 'line',
        external_sub: profile.userId,
        assurance_level: 'IAL1',
        display_name: profile.displayName,
        locale_hint: 'ja',
        allow_standalone_consumer: true,
      }),
    }
  );
  
  const data = await response.json();
  
  // Store person_id
  sessionStorage.setItem('person_id', data.person_id);
  
  return data;
}
```

**2. Use in Page (`apps/nihongo/src/pages/index.tsx`)**

```tsx
export default function HomePage() {
  const [personId, setPersonId] = useState<string | null>(null);
  const [profile, setProfile] = useState(null);

  useEffect(() => {
    initializeAndSync().then(data => {
      if (data) {
        setPersonId(data.person_id);
        setProfile(data.profile);
      }
    });
  }, []);

  if (!personId) {
    return <div>Logging in...</div>;
  }

  return (
    <div>
      <h1>Welcome, {profile.display_name}!</h1>
      <p>Person ID: {personId}</p>
    </div>
  );
}
```

**3. Make API Calls with person_id**

```typescript
// Save user's learning progress
async function saveProgress(personId: string, lessonId: string, score: number) {
  await fetch(`/api/progress`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      person_id: personId,  // ← Key to user identity
      lesson_id: lessonId,
      score: score,
    }),
  });
}
```

---

### Pattern B: VC-Staff App (Okta Integration)

#### Flow Diagram
```
┌─────────┐         ┌──────────────┐         ┌─────────────┐
│  Staff  │         │   VC-Staff   │         │  Profile    │
│  User   │         │   Frontend   │         │  Service    │
└────┬────┘         └──────┬───────┘         └──────┬──────┘
     │                     │                        │
     │  Clicks "Sign in"   │                        │
     ├────────────────────>│                        │
     │                     │                        │
     │                     │ Redirect to            │
     │                     │ /auth/okta/login       │
     │                     ├───────────────────────>│
     │                     │                        │
     │                     │ ← Redirect to Okta     │
     │<────────────────────┴────────────────────────┤
     │                                              │
     │  Enter credentials on Okta                   │
     │                                              │
     │  Redirect to /auth/okta/callback?code=...    │
     ├─────────────────────────────────────────────>│
     │                                              │
     │                     ┌ Exchange code           │
     │                     │ Get userinfo            │
     │                     │ Resolve identity        │
     │                     │ Check groups → roles    │
     │                     └                        │
     │                                              │
     │  ← Redirect to /auth/callback?person_id=...  │
     │    &roles=[...]                              │
     │<─────────────────────────────────────────────┤
     │                     │                        │
     │                     │ Store person_id        │
     │                     │ Store roles            │
```

#### Implementation

**1. Login Button (`apps/vc-staff/src/components/OktaLoginButton.tsx`)**

```tsx
export function OktaLoginButton() {
  const handleLogin = () => {
    const profileServiceUrl = process.env.NEXT_PUBLIC_PROFILE_SERVICE_URL;
    window.location.href = `${profileServiceUrl}/auth/okta/login`;
  };

  return <button onClick={handleLogin}>Sign in with Okta</button>;
}
```

**2. Callback Handler (`apps/vc-staff/src/pages/auth/callback.tsx`)**

```tsx
export default function OktaCallbackPage() {
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const personId = params.get('person_id');
    const rolesParam = params.get('roles');
    
    if (personId) {
      sessionStorage.setItem('person_id', personId);
      
      if (rolesParam) {
        const roles = JSON.parse(rolesParam);
        sessionStorage.setItem('user_roles', JSON.stringify(roles));
      }
      
      // Fetch full profile
      fetchProfile(personId).then(() => {
        router.push('/dashboard');
      });
    }
  }, []);
  
  return <div>Completing authentication...</div>;
}
```

**3. Check Roles Before Actions (`apps/vc-staff/src/lib/auth.ts`)**

```typescript
export function requireRole(role: 'admin' | 'staff' | 'manager') {
  const roles = JSON.parse(sessionStorage.getItem('user_roles') || '[]');
  
  if (!roles.includes(role)) {
    throw new Error(`Insufficient permissions: ${role} required`);
  }
}

// Usage in component
async function deleteCase(caseId: string) {
  requireRole('admin');  // Only admins can delete
  
  await fetch(`/api/cases/${caseId}`, {
    method: 'DELETE',
    headers: {
      'X-Person-Id': sessionStorage.getItem('person_id')!,
    },
  });
}
```

---

### Pattern C: LedgerLens (Login.gov + VA API)

#### Flow Diagram
```
┌──────────┐      ┌────────────┐      ┌──────────┐      ┌────────┐
│ Veteran  │      │ LedgerLens │      │ Profile  │      │ VA API │
│  User    │      │  Frontend  │      │ Service  │      │        │
└────┬─────┘      └─────┬──────┘      └────┬─────┘      └───┬────┘
     │                  │                   │                 │
     │ Click Login      │                   │                 │
     ├─────────────────>│                   │                 │
     │                  │ /auth/login.gov   │                 │
     │                  ├──────────────────>│                 │
     │                  │                   │                 │
     │ ← IAL2 verification                  │                 │
     │<─────────────────┴───────────────────┤                 │
     │                                      │                 │
     │ Callback → person_id                 │                 │
     ├─────────────────────────────────────>│                 │
     │                  │                   │                 │
     │                  │ GET /v1/profile   │                 │
     │                  ├──────────────────>│                 │
     │                  │ ← profile         │                 │
     │                  │<──────────────────┤                 │
     │                  │                   │                 │
     │                  │ Check assurance = "high"            │
     │                  │                   │                 │
     │                  │ GET VA Claims     │                 │
     │                  │ (with person_id)  │                 │
     │                  ├──────────────────────────────────> │
     │                  │                   │ ← Claims data   │
     │                  │<────────────────────────────────────┤
```

#### Implementation

**1. Backend Service (`apps/ledgerlens/src/app/ledger-service.ts`)**

```typescript
import { BenefitsClaimsService } from '@platform/va-api';
import { ProfileServiceClient } from '../infra/profile-client';

export class LedgerService {
  constructor(
    private profileClient: ProfileServiceClient,
    private benefitsClaimsService: BenefitsClaimsService,
    private ledgerRepo: LedgerRepository
  ) {}

  async syncVAClaims(personId: string): Promise<LedgerEntry[]> {
    // 1. Get profile and check assurance
    const profile = await this.profileClient.getProfile(personId);
    
    if (!['high', 'very_high'].includes(profile.assurance_level)) {
      throw new Error('Insufficient assurance level for VA API access');
    }
    
    // 2. Check app access
    await this.profileClient.checkAccess(personId, 'ledgerlens');
    
    // 3. Call VA API with person_id context
    const claims = await this.benefitsClaimsService.getClaims({
      personId,
      assuranceLevel: 'high',
    });
    
    // 4. Store in local DB with person_id reference
    const entries: LedgerEntry[] = [];
    for (const claim of claims) {
      const entry = await this.ledgerRepo.createEntry({
        person_id: personId,  // ← Never store PII, only person_id
        entry_type: 'va_claim',
        description: `VA Claim: ${claim.attributes.claimType}`,
        source_reference: claim.id,
        currency: 'USD',
        metadata: {
          claim_status: claim.attributes.status,
          claim_date: claim.attributes.claimDate,
          synced_at: new Date().toISOString(),
        },
      });
      entries.push(entry);
    }
    
    return entries;
  }
}
```

**2. API Route (`apps/ledgerlens/pages/api/sync-claims.ts`)**

```typescript
import { NextApiRequest, NextApiResponse } from 'next';
import { LedgerService } from '../../src/app/ledger-service';

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  
  const personId = req.headers['x-person-id'] as string;
  
  if (!personId) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  
  try {
    const ledgerService = new LedgerService(/* inject dependencies */);
    const entries = await ledgerService.syncVAClaims(personId);
    
    res.status(200).json({ entries });
  } catch (error) {
    console.error('Sync failed:', error);
    res.status(500).json({ error: 'Failed to sync claims' });
  }
}
```

**3. Frontend Call (`apps/ledgerlens/src/components/SyncButton.tsx`)**

```tsx
export function SyncClaimsButton() {
  const [syncing, setSyncing] = useState(false);
  
  const handleSync = async () => {
    setSyncing(true);
    
    const personId = sessionStorage.getItem('person_id');
    
    try {
      const response = await fetch('/api/sync-claims', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Person-Id': personId!,
        },
      });
      
      const data = await response.json();
      console.log('Synced entries:', data.entries);
      
      // Refresh UI
      window.location.reload();
    } catch (error) {
      console.error('Sync failed:', error);
    } finally {
      setSyncing(false);
    }
  };
  
  return (
    <button onClick={handleSync} disabled={syncing}>
      {syncing ? 'Syncing...' : 'Sync VA Claims'}
    </button>
  );
}
```

---

## Part 3: Database Schema for Apps

### Key Principle: Apps Store person_id, NOT PII

#### LedgerLens Database

```sql
-- App-specific table (in LedgerLens DB)
CREATE TABLE ledger_entries (
  entry_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id UUID NOT NULL,  -- ← Reference to Profile Service
  entry_type VARCHAR(50) NOT NULL,
  amount NUMERIC(15,2),
  currency VARCHAR(3) NOT NULL DEFAULT 'USD',
  description TEXT NOT NULL,
  source_reference VARCHAR(255),  -- VA claim ID, etc.
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index on person_id for fast lookups
CREATE INDEX idx_ledger_person ON ledger_entries(person_id);

-- NO email, phone, name columns! Only person_id!
```

#### VeteransConnect Database

```sql
-- App-specific table (in VeteransConnect DB)
CREATE TABLE benefit_cases (
  case_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id UUID NOT NULL,  -- ← Reference to Profile Service
  case_type VARCHAR(50) NOT NULL,
  status VARCHAR(50) NOT NULL,
  description TEXT,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_cases_person ON benefit_cases(person_id);
```

#### Nihongo Database

```sql
-- App-specific table (in Nihongo DB)
CREATE TABLE learning_progress (
  progress_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id UUID NOT NULL,  -- ← Reference to Profile Service
  lesson_id VARCHAR(100) NOT NULL,
  score INTEGER NOT NULL,
  completed_at TIMESTAMPTZ,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_progress_person ON learning_progress(person_id);
```

---

## Part 4: Profile Service Client Library

Create a reusable client library for apps to use.

**Location:** `packages/profile-client/src/index.ts`

```typescript
export interface ProfileServiceConfig {
  baseUrl: string;
  serviceToken?: string;
}

export interface ResolveRequest {
  idp: 'line' | 'okta' | 'login_gov' | 'auth0' | 'firebase' | 'id_me';
  external_sub: string;
  assurance_level: 'IAL1' | 'IAL2' | 'IAL3';
  aal?: 'AAL1' | 'AAL2' | 'AAL3' | null;
  verified_email?: string | null;
  given_name?: string | null;
  family_name?: string | null;
  display_name?: string | null;
  locale_hint?: 'en' | 'ja' | null;
  allow_standalone_consumer?: boolean;
  attach_to_person_id?: string | null;
}

export interface Profile {
  person_id: string;
  display_name?: string;
  given_name?: string;
  family_name?: string;
  locale: 'en' | 'ja' | 'es';
  timezone: string;
  avatar_uri?: string;
  primary_email?: string;
  preferences: Record<string, unknown>;
}

export class ProfileServiceClient {
  private config: ProfileServiceConfig;

  constructor(config: ProfileServiceConfig) {
    this.config = config;
  }

  async resolve(request: ResolveRequest): Promise<{
    person_id: string;
    identity_link_id: string;
    profile: Profile;
    plane: string;
    assurance_level: string;
  }> {
    const response = await fetch(`${this.config.baseUrl}/v1/resolve`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(this.config.serviceToken && {
          'Authorization': `Bearer ${this.config.serviceToken}`,
        }),
      },
      body: JSON.stringify(request),
    });

    if (!response.ok) {
      throw new Error(`Profile Service error: ${response.status}`);
    }

    return response.json();
  }

  async getProfile(personId: string): Promise<Profile> {
    const response = await fetch(
      `${this.config.baseUrl}/v1/profile/${personId}`,
      {
        headers: {
          ...(this.config.serviceToken && {
            'Authorization': `Bearer ${this.config.serviceToken}`,
          }),
        },
      }
    );

    if (!response.ok) {
      throw new Error(`Failed to get profile: ${response.status}`);
    }

    return response.json();
  }

  async updateProfile(
    personId: string,
    updates: Partial<Profile>
  ): Promise<Profile> {
    const response = await fetch(
      `${this.config.baseUrl}/v1/profile/${personId}`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(this.config.serviceToken && {
            'Authorization': `Bearer ${this.config.serviceToken}`,
          }),
        },
        body: JSON.stringify(updates),
      }
    );

    if (!response.ok) {
      throw new Error(`Failed to update profile: ${response.status}`);
    }

    return response.json();
  }
}
```

---

## Part 5: Complete Integration Example

### Scenario: Veteran logs in and syncs VA claims

**1. Frontend: User clicks login**

```tsx
// apps/ledgerlens/src/components/LoginButton.tsx
function LoginButton() {
  const handleLogin = () => {
    window.location.href = 
      'https://profile-api.yourdomain.com/auth/login.gov/login';
  };
  
  return <button onClick={handleLogin}>Login with Login.gov</button>;
}
```

**2. Backend: Profile Service handles OAuth**

```typescript
// services/profile/src/auth-routes.ts (already created)
app.get('/auth/login.gov/callback', async (c) => {
  // Exchange code for tokens
  const userInfo = await loginGovService.handleCallback(params, state, nonce);
  
  // Resolve identity
  const result = await resolveIdentity(store, {
    idp: 'login_gov',
    external_sub: userInfo.sub,
    assurance_level: 'IAL2',
    verified_email: userInfo.email,
  });
  
  // Redirect back to app with person_id
  return c.redirect(
    `https://ledgerlens.vercel.app/auth/callback?person_id=${result.person_id}`
  );
});
```

**3. Frontend: Store person_id**

```tsx
// apps/ledgerlens/src/pages/auth/callback.tsx
function CallbackPage() {
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const personId = params.get('person_id');
    
    sessionStorage.setItem('person_id', personId);
    router.push('/dashboard');
  }, []);
}
```

**4. Frontend: Make authenticated requests**

```tsx
// apps/ledgerlens/src/pages/dashboard.tsx
function Dashboard() {
  const [claims, setClaims] = useState([]);
  
  useEffect(() => {
    const personId = sessionStorage.getItem('person_id');
    
    fetch('/api/sync-claims', {
      method: 'POST',
      headers: {
        'X-Person-Id': personId,
      },
    })
    .then(res => res.json())
    .then(data => setClaims(data.entries));
  }, []);
  
  return (
    <div>
      <h1>Your VA Claims</h1>
      {claims.map(claim => (
        <div key={claim.entry_id}>
          {claim.description}
        </div>
      ))}
    </div>
  );
}
```

**5. Backend: Orchestrate Profile + VA API**

```typescript
// apps/ledgerlens/pages/api/sync-claims.ts
export default async function handler(req, res) {
  const personId = req.headers['x-person-id'];
  
  // Check access via Profile Service
  const profileClient = new ProfileServiceClient({
    baseUrl: process.env.PROFILE_SERVICE_URL,
  });
  
  const profile = await profileClient.getProfile(personId);
  
  if (!['high', 'very_high'].includes(profile.assurance_level)) {
    return res.status(403).json({ error: 'Insufficient assurance' });
  }
  
  // Call VA API
  const vaClient = new BenefitsClaimsService(
    process.env.VA_BENEFITS_CLAIMS_CLIENT_ID,
    process.env.VA_BENEFITS_CLAIMS_CLIENT_SECRET
  );
  
  const claims = await vaClient.getClaims({
    personId,
    assuranceLevel: 'high',
  });
  
  // Store in local DB with person_id
  for (const claim of claims) {
    await db.query(
      `INSERT INTO ledger_entries 
       (person_id, entry_type, description, source_reference, metadata)
       VALUES ($1, $2, $3, $4, $5)`,
      [
        personId,
        'va_claim',
        `VA Claim: ${claim.attributes.claimType}`,
        claim.id,
        JSON.stringify(claim.attributes)
      ]
    );
  }
  
  res.json({ success: true });
}
```

---

## Part 6: Environment Configuration

### Profile Service

```bash
# services/profile/.env
DATABASE_URL=postgresql://user:pass@localhost:5432/profile
PORT=3100

# Login.gov
LOGINGOV_ISSUER_URL=https://idp.int.identitysandbox.gov
LOGINGOV_CLIENT_ID=urn:gov:gsa:openidconnect.profiles:sp:sso:...
LOGINGOV_PRIVATE_KEY=-----BEGIN PRIVATE KEY-----...
LOGINGOV_REDIRECT_URI=http://localhost:3100/auth/login.gov/callback

# LINE
LINE_CHANNEL_ID=1234567890
LINE_CHANNEL_SECRET=abc123def456
LINE_REDIRECT_URI=http://localhost:3100/auth/line/callback

# Okta
OKTA_DOMAIN=your-company-dev.okta.com
OKTA_CLIENT_ID=0oa1abc2def3ghijklmn
OKTA_CLIENT_SECRET=your_secret
OKTA_REDIRECT_URI=http://localhost:3100/auth/okta/callback
```

### Frontend Apps

```bash
# All apps (LedgerLens, VeteransConnect, Nihongo, VC-Staff)
NEXT_PUBLIC_PROFILE_SERVICE_URL=http://localhost:3100

# Nihongo only
NEXT_PUBLIC_LIFF_ID=1234567890-abcdefgh

# LedgerLens only (for direct VA API calls if needed)
VA_BENEFITS_CLAIMS_CLIENT_ID=0oa1bwz3t9qvqPRex2p8
VA_BENEFITS_CLAIMS_CLIENT_SECRET=your_secret
VA_API_BASE_URL=https://sandbox-api.va.gov
```

---

## Part 7: Testing the Integration

### 1. Start Profile Service

```bash
cd services/profile
pnpm install
pnpm dev
# → http://localhost:3100
```

### 2. Test Identity Resolution

```bash
curl -X POST http://localhost:3100/v1/resolve \
  -H "Content-Type: application/json" \
  -d '{
    "idp": "line",
    "external_sub": "U1234567890",
    "assurance_level": "IAL1",
    "display_name": "Test User",
    "allow_standalone_consumer": true
  }'

# Response:
# {
#   "person_id": "550e8400-e29b-41d4-a716-446655440000",
#   "profile": { ... }
# }
```

### 3. Start Frontend App

```bash
cd apps/nihongo
pnpm dev
# → http://localhost:3000
```

### 4. Test Full Flow

1. Open http://localhost:3000
2. Click "LINEでログイン"
3. Should redirect to Profile Service
4. After auth, redirects back with `person_id`
5. App stores `person_id` in sessionStorage
6. All subsequent requests include `person_id`

---

## Summary: Integration Checklist

- [ ] Profile Service deployed and running
- [ ] Database schema created (person, identity_link, profile, app_grant)
- [ ] IdP credentials configured (LINE, Okta, Login.gov)
- [ ] Frontend apps have `NEXT_PUBLIC_PROFILE_SERVICE_URL` set
- [ ] Login flows tested for each IdP
- [ ] `person_id` stored in sessionStorage after login
- [ ] App databases store only `person_id`, never PII
- [ ] API calls include `person_id` in headers or body
- [ ] Assurance level checks before VA API calls
- [ ] Profile Service client library used consistently

**All applications now share one canonical identity via Profile Service!**
