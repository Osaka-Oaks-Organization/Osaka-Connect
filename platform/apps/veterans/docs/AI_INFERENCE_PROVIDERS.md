# AI Inference Providers — Hosted Migration Guide

**Zero-Container AI Integration for VeteransConnect**

---

## Architecture Philosophy

**Nothing changes except the `baseURL`.** Everything in this guide uses OpenAI-compatible wire format, so swapping providers is a one-line configuration change.

```diff
// Local (development)
- baseURL: "http://localhost:11434/v1"

// Hosted (production)
+ baseURL: "https://openrouter.ai/api/v1"
```

---

## Provider Comparison Matrix

### Layer 1+2: Hosted LLM Inference (Open-Weight Models)

| Provider                   | Free Tier                  | Strength                                                | Watch Out                                            |
| -------------------------- | -------------------------- | ------------------------------------------------------- | ---------------------------------------------------- |
| **Groq** ⭐                | 30 req/min, no credit card | Lowest first-token latency (~50ms)                      | Deprecated multiple models in 2026 with short notice |
| **OpenRouter** ⭐          | $0 on community models     | One key across all providers with failover              | 5.5% platform fee on paid routes                     |
| **Cerebras**               | Fast free tier             | Highest sustained throughput (2,000 tok/s)              | Narrow catalog, some models preview-only             |
| **Fireworks AI**           | $1 signup credit, 10 RPM   | Reliable structured output, JSON mode, function calling | Per-token costs add up at scale                      |
| **Together AI**            | ❌ No free trial           | Fine-tuning on same platform                            | Tier-gated model access                              |
| **DeepInfra**              | Monthly credit             | Lowest cost per token                                   | Fewer enterprise features                            |
| **Cloudflare Workers AI**  | 10,000 neurons/day         | Runs at edge, next to your app                          | Smaller model catalog                                |
| **Hugging Face Inference** | Monthly credit             | Widest open-weights catalog                             | Three-layer billing structure                        |

---

## Recommended Stack

### Primary: **OpenRouter** as Gateway

**Why:**

- **Universal routing** — one API key reaches Groq, Anthropic, OpenAI, Cohere, and 50+ open models
- **Automatic failover** — when a provider deprecates a model, OpenRouter routes to alternatives
- **No vendor lock-in** — switch providers without changing code
- **Free community models** — dozens of models at $0/M tokens

**Setup:**

```bash
npm install @ai-sdk/openai-compatible ai zod zod-to-json-schema
```

```typescript
// src/lib/llm.ts
import { createOpenAICompatible } from '@ai-sdk/openai-compatible';

export const llm = createOpenAICompatible({
  name: 'openrouter',
  baseURL: 'https://openrouter.ai/api/v1',
  apiKey: process.env.OPENROUTER_API_KEY!, // ⚠️ server-side only
  headers: {
    'HTTP-Referer': 'https://veteransconnect.osakaoaks.com',
    'X-Title': 'VeteransConnect',
  },
});
```

**Environment Variables:**

```bash
# .env.local (NEVER commit this file)
OPENROUTER_API_KEY=sk-or-v1-xxxxx

# Public config (safe to commit)
NEXT_PUBLIC_APP_URL=https://veteransconnect.osakaoaks.com
```

---

### Secondary: **Groq** for Latency-Critical Paths

**Why:**

- **Fastest first-token latency** — ~50ms vs. 200-500ms elsewhere
- **Free tier: 30 req/min** — enough for autofill, query rewriting, real-time suggestions
- **Direct integration** — no platform fee

**When to use:**

- Autofill (form field suggestions)
- Search query rewriting
- Real-time chat responses
- Preview/summary generation

**Setup:**

```typescript
// src/lib/llm.ts
export const groq = createOpenAICompatible({
  name: 'groq',
  baseURL: 'https://api.groq.com/openai/v1',
  apiKey: process.env.GROQ_API_KEY!,
});

// Usage: Pick provider based on latency requirement
export function getLLM(priority: 'speed' | 'capability' = 'capability') {
  return priority === 'speed' ? groq : llm;
}
```

---

## Structured Output Requirements

### ⚠️ Critical for Autofill/Extraction

**Not all providers enforce JSON Schema properly.** Some only support "JSON mode" (valid JSON, wrong shape).

**Safe Providers for Structured Output:**

- ✅ **Fireworks AI** — native JSON Schema enforcement
- ✅ **OpenRouter** — structured output route (`/structured`)
- ✅ **Groq** — JSON mode (validate with Zod)
- ⚠️ **Most others** — require client-side validation

**Always validate with Zod** as a second gate:

```typescript
import { generateObject } from 'ai';
import { llm } from '@/lib/llm';
import { BenefitCaseSchema } from '@/schemas/benefit-case';

export async function extractBenefitCase(documentText: string) {
  const { object } = await generateObject({
    model: llm('qwen/qwen-2.5-7b-instruct'),
    schema: BenefitCaseSchema, // Zod schema
    temperature: 0,
    prompt: `Extract benefit case fields from this document. Never invent values.

<document>
${documentText.slice(0, 20000)}
</document>`,
  });

  // AI SDK validates against schema before returning
  return BenefitCaseSchema.parse(object); // Second validation gate
}
```

---

## In-Browser AI (Zero Download)

### Chrome/Edge Built-In AI Prompt API

**The only truly zero-download option** — model already on device for eligible users.

**Browser Support:**

- ✅ Chrome 127+ (Gemini Nano)
- ✅ Edge 127+ (Phi-4-mini)
- ❌ Firefox, Safari (fall back to hosted API)

**Implementation:**

```typescript
// src/lib/browser-ai.ts
export async function complete(prompt: string): Promise<string> {
  // Check for browser-native AI
  if ('ai' in self && 'languageModel' in (self as any).ai) {
    try {
      const availability = await (self as any).ai.languageModel.availability();

      if (availability === 'readily') {
        // Model available, no download needed
        const session = await (self as any).ai.languageModel.create();
        return await session.prompt(prompt);
      }

      // Skip "after-download" — that requires user consent and download
    } catch (err) {
      console.warn('Browser AI failed, falling back to server:', err);
    }
  }

  // Fallback: server-side hosted API
  const response = await fetch('/api/llm', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt }),
  });

  if (!response.ok) throw new Error('Server AI failed');
  const data = await response.json();
  return data.text;
}
```

**When to use:**

- Non-sensitive autocomplete
- Client-side summarization
- Preview generation
- Real-time suggestions

**When NOT to use:**

- CUI/PII processing (must be server-side)
- Structured extraction (no schema enforcement)
- Long-context tasks (Nano has small context window)

---

## Hosted Service Equivalents

### Complete Zero-Container Stack

| Layer                | Self-Hosted (Before)     | Hosted (Now)                                | Free Tier                       |
| -------------------- | ------------------------ | ------------------------------------------- | ------------------------------- |
| **LLM Inference**    | Ollama container         | OpenRouter, Groq                            | ✅ OpenRouter community models  |
| **Embeddings**       | `nomic-embed` via Ollama | Jina AI, Cohere Embed, Voyage AI            | ✅ Jina (10K embeds/day)        |
| **Document Parsing** | Docling container        | LlamaParse, Unstructured API, Reducto       | ✅ LlamaParse (~1k pages/day)   |
| **Web Scraping**     | Trafilatura              | Jina Reader (`r.jina.ai/<url>`), Firecrawl  | ✅ Jina Reader (no signup)      |
| **Crawling**         | Crawl4AI container       | Firecrawl, Apify, ScrapingBee               | ✅ Firecrawl (500 credits)      |
| **Vector DB**        | pgvector container       | Neon, Supabase, Turbopuffer, Upstash        | ✅ Neon (3 branches, 500MB)     |
| **Search**           | Meilisearch container    | Meilisearch Cloud, Typesense, Algolia       | ✅ Meili Cloud (10K docs)       |
| **Postgres + Auth**  | Keycloak + Postgres      | Supabase (Postgres + Auth + RLS + pgvector) | ✅ Supabase (500MB, 2 projects) |
| **Orchestration**    | n8n container            | n8n Cloud, Make, Pipedream                  | ⚠️ Limited free                 |

---

## Recommended Zero-Container Architecture

```
┌─────────────────────────────────────────────────────────────┐
│ VeteransConnect (Next.js on Vercel)                         │
│ ┌─────────────┐  ┌──────────────┐  ┌──────────────────┐   │
│ │ Browser UI  │→ │ API Routes   │→ │ Server Actions   │   │
│ │ (React)     │  │ /api/llm     │  │ (Prisma + Neon)  │   │
│ └─────────────┘  └──────────────┘  └──────────────────┘   │
└─────────────────────────────────────────────────────────────┘
            ↓                  ↓                  ↓
┌───────────────────┐  ┌──────────────┐  ┌─────────────────┐
│ OpenRouter        │  │ Jina Reader  │  │ Neon Postgres   │
│ (LLM inference)   │  │ (web→text)   │  │ (pgvector)      │
│ Free community    │  │ No signup    │  │ Free tier       │
└───────────────────┘  └──────────────┘  └─────────────────┘
            ↓
┌───────────────────┐
│ Groq (fast path)  │
│ 30 req/min free   │
└───────────────────┘
```

**Total Cost:** $0/month until scale.

---

## Implementation Examples

### 1. Document Extraction Route

```typescript
// app/api/extract/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { generateObject } from 'ai';
import { llm } from '@/lib/llm';
import { BenefitCaseSchema } from '@/schemas/benefit-case';
import { auth } from '@/infra/session';

export async function POST(req: NextRequest) {
  // Verify user session
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { documentText } = await req.json();

  if (!documentText || typeof documentText !== 'string') {
    return NextResponse.json({ error: 'Invalid input' }, { status: 400 });
  }

  try {
    const { object } = await generateObject({
      model: llm('anthropic/claude-3.5-haiku'), // Fast, cheap extraction model
      schema: BenefitCaseSchema,
      temperature: 0,
      prompt: `You are a VA benefits case manager. Extract structured data from this document.

Rules:
- Only extract explicitly stated information
- Never infer or generate missing values
- If a field is not present, omit it from output

<document>
${documentText.slice(0, 20000)}
</document>`,
    });

    return NextResponse.json({ success: true, data: object });
  } catch (error) {
    console.error('Extraction failed:', error);
    return NextResponse.json({ error: 'Failed to extract data from document' }, { status: 500 });
  }
}
```

### 2. Caching for Cost Reduction

```typescript
// src/lib/extraction-cache.ts
import { createHash } from 'crypto';
import { db } from '@/lib/db';

export async function cachedExtraction<T>(
  documentText: string,
  extractFn: (text: string) => Promise<T>
): Promise<T> {
  // Hash input for cache key
  const hash = createHash('sha256').update(documentText).digest('hex');

  // Check cache
  const cached = await db.extractionCache.findUnique({
    where: { inputHash: hash },
  });

  if (cached) {
    return JSON.parse(cached.result) as T;
  }

  // Cache miss: run extraction
  const result = await extractFn(documentText);

  // Store in cache
  await db.extractionCache.create({
    data: {
      inputHash: hash,
      result: JSON.stringify(result),
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
    },
  });

  return result;
}
```

**Prisma Schema Addition:**

```prisma
model ExtractionCache {
  id        String   @id @default(cuid())
  inputHash String   @unique
  result    String   // JSON
  createdAt DateTime @default(now())
  expiresAt DateTime

  @@index([expiresAt])
}
```

**Usage:**

```typescript
const extracted = await cachedExtraction(documentText, async (text) => {
  const { object } = await generateObject({
    model: llm('qwen/qwen-2.5-7b-instruct'),
    schema: BenefitCaseSchema,
    temperature: 0,
    prompt: `Extract: ${text.slice(0, 20000)}`,
  });
  return object;
});
```

**Impact:** 60-80% cost reduction on repeated documents.

---

## Security Considerations

### 1. API Keys Must Stay Server-Side

```bash
# ❌ NEVER do this (exposes key to browser)
VITE_OPENROUTER_KEY=sk-or-v1-xxxxx

# ✅ Server-side only (Next.js convention: no NEXT_PUBLIC_ prefix)
OPENROUTER_API_KEY=sk-or-v1-xxxxx
GROQ_API_KEY=gsk_xxxxx
```

**Enforcement:**

```typescript
// lib/env.ts
import { z } from 'zod';

const serverEnv = z.object({
  OPENROUTER_API_KEY: z.string().min(1),
  GROQ_API_KEY: z.string().min(1).optional(),
  DATABASE_URL: z.string().url(),
});

// This throws at build time if keys are missing
export const env = serverEnv.parse(process.env);
```

### 2. Data Privacy & Training Opt-Out

**OpenRouter Opt-Out:**

```typescript
export const llm = createOpenAICompatible({
  name: 'openrouter',
  baseURL: 'https://openrouter.ai/api/v1',
  apiKey: process.env.OPENROUTER_API_KEY!,
  headers: {
    'HTTP-Referer': 'https://veteransconnect.osakaoaks.com',
    'X-Title': 'VeteransConnect',
    'X-Data-Collection': 'deny', // ← Opt out of provider data collection
  },
});
```

**For CUI/PII Processing:**

- Use providers with **Business Associate Agreements (BAA)** for HIPAA compliance
- Check if provider has **FedRAMP Authorized** services
- Review data retention and deletion policies
- Log all AI interactions for audit trail

### 3. Rate Limiting

```typescript
// middleware.ts
import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';

const ratelimit = new Ratelimit({
  redis: Redis.fromEnv(),
  limiter: Ratelimit.slidingWindow(10, '1 m'), // 10 requests per minute
  analytics: true,
});

export async function middleware(req: NextRequest) {
  if (req.nextUrl.pathname.startsWith('/api/extract')) {
    const ip = req.ip ?? '127.0.0.1';
    const { success, limit, reset, remaining } = await ratelimit.limit(ip);

    if (!success) {
      return new NextResponse('Rate limit exceeded', {
        status: 429,
        headers: {
          'X-RateLimit-Limit': limit.toString(),
          'X-RateLimit-Remaining': remaining.toString(),
          'X-RateLimit-Reset': reset.toString(),
        },
      });
    }
  }

  return NextResponse.next();
}
```

---

## Performance Optimization

### 1. Streaming Responses

```typescript
// app/api/chat/route.ts
import { streamText } from 'ai';
import { llm } from '@/lib/llm';

export async function POST(req: Request) {
  const { messages } = await req.json();

  const result = streamText({
    model: llm('anthropic/claude-3.5-sonnet'),
    messages,
  });

  return result.toDataStreamResponse();
}
```

**Frontend:**

```typescript
"use client";

import { useChat } from "ai/react";

export function ChatInterface() {
  const { messages, input, handleInputChange, handleSubmit, isLoading } = useChat({
    api: "/api/chat",
  });

  return (
    <div>
      {messages.map((msg) => (
        <div key={msg.id}>{msg.content}</div>
      ))}
      <form onSubmit={handleSubmit}>
        <input value={input} onChange={handleInputChange} disabled={isLoading} />
      </form>
    </div>
  );
}
```

### 2. Parallel Requests

```typescript
// Extract multiple sections in parallel
const [summary, entities, sentiment] = await Promise.all([
  generateObject({ model: llm('fast-model'), schema: SummarySchema, prompt: `Summarize: ${text}` }),
  generateObject({
    model: llm('fast-model'),
    schema: EntitySchema,
    prompt: `Extract entities: ${text}`,
  }),
  generateObject({
    model: llm('fast-model'),
    schema: SentimentSchema,
    prompt: `Analyze sentiment: ${text}`,
  }),
]);
```

---

## Monitoring & Observability

```typescript
// lib/llm.ts with observability
import { createOpenAICompatible } from '@ai-sdk/openai-compatible';
import { logger } from '@/lib/logger';

export const llm = createOpenAICompatible({
  name: 'openrouter',
  baseURL: 'https://openrouter.ai/api/v1',
  apiKey: process.env.OPENROUTER_API_KEY!,
  onFinish: ({ usage, model, finishReason }) => {
    logger.info('LLM completion', {
      model,
      promptTokens: usage.promptTokens,
      completionTokens: usage.completionTokens,
      totalTokens: usage.totalTokens,
      finishReason,
    });
  },
});
```

**Track Costs:**

```typescript
// Track monthly spend
const COST_PER_1M_TOKENS = {
  'anthropic/claude-3.5-haiku': { prompt: 1.0, completion: 5.0 },
  'qwen/qwen-2.5-7b-instruct': { prompt: 0.0, completion: 0.0 }, // Free
};

function calculateCost(model: string, usage: { promptTokens: number; completionTokens: number }) {
  const costs = COST_PER_1M_TOKENS[model] ?? { prompt: 0, completion: 0 };
  return (
    (usage.promptTokens / 1_000_000) * costs.prompt +
    (usage.completionTokens / 1_000_000) * costs.completion
  );
}
```

---

## Migration Checklist

- [ ] **Sign up for providers**
  - [ ] OpenRouter account (primary)
  - [ ] Groq account (fast path)
  - [ ] Jina AI (embeddings, optional)

- [ ] **Add environment variables**
  - [ ] `OPENROUTER_API_KEY` in Vercel
  - [ ] `GROQ_API_KEY` in Vercel
  - [ ] Never commit to git

- [ ] **Update inference client**
  - [ ] Replace Ollama baseURL with OpenRouter
  - [ ] Add Groq client for latency-critical paths
  - [ ] Test structured output validation

- [ ] **Add caching layer**
  - [ ] Create `ExtractionCache` Prisma model
  - [ ] Implement `cachedExtraction()` wrapper
  - [ ] Set 30-day TTL

- [ ] **Add rate limiting**
  - [ ] Install `@upstash/ratelimit`
  - [ ] Add middleware protection
  - [ ] Set per-IP limits

- [ ] **Security audit**
  - [ ] Verify API keys never exposed to client
  - [ ] Add data collection opt-out headers
  - [ ] Review provider privacy policies

- [ ] **Monitoring**
  - [ ] Add token usage logging
  - [ ] Track monthly costs
  - [ ] Set up alerts for quota limits

- [ ] **Testing**
  - [ ] Test document extraction
  - [ ] Test streaming chat
  - [ ] Test failover (disable primary provider)
  - [ ] Load test rate limits

---

## Cost Estimation

**Typical VeteransConnect Usage (500 users/month):**

| Feature              | Requests/mo | Tokens/req     | Model               | Cost          |
| -------------------- | ----------- | -------------- | ------------------- | ------------- |
| Document extraction  | 2,000       | 8K in, 1K out  | Claude 3.5 Haiku    | $26.00        |
| Search query rewrite | 10,000      | 100 in, 50 out | Qwen (free)         | $0.00         |
| Chat assistance      | 5,000       | 2K in, 500 out | Claude 3.5 Haiku    | $17.50        |
| Embeddings           | 20,000      | 512 dims       | Jina AI (free tier) | $0.00         |
| **Total**            |             |                |                     | **$43.50/mo** |

**With caching (70% hit rate):** ~$13/month.

**Free tier limits:**

- OpenRouter community models: Unlimited at $0
- Groq: 30 req/min (enough for autofill)
- Jina Embeddings: 10K/day free

---

## Troubleshooting

### Error: "API key not found"

```typescript
// Check environment variable loading
console.log('OpenRouter key present:', !!process.env.OPENROUTER_API_KEY);

// Verify Vercel environment variables deployed
// Vercel Dashboard → Settings → Environment Variables
```

### Error: "Rate limit exceeded"

```typescript
// Groq free tier: 30 req/min
// Solution 1: Add retry with exponential backoff
// Solution 2: Implement request queue
// Solution 3: Upgrade to paid tier
```

### Error: "Model not found"

```bash
# Check available models
curl https://openrouter.ai/api/v1/models \
  -H "Authorization: Bearer $OPENROUTER_API_KEY"
```

### Slow responses

```typescript
// Use faster model for non-critical paths
const FAST_MODEL = 'qwen/qwen-2.5-7b-instruct'; // ~1s
const SMART_MODEL = 'anthropic/claude-3.5-sonnet'; // ~5s

// Pick based on task
const model = needsReasoning ? SMART_MODEL : FAST_MODEL;
```

---

## Resources

- **OpenRouter Docs:** https://openrouter.ai/docs
- **Groq Docs:** https://console.groq.com/docs
- **Vercel AI SDK:** https://sdk.vercel.ai/docs
- **Jina Reader:** https://jina.ai/reader
- **Chrome AI Prompt API:** https://developer.chrome.com/docs/ai/built-in-apis

---

**Last Updated:** 2026-08-03  
**Applies To:** VeteransConnect / Osaka Oaks LLC Platform  
**Status:** Production-Ready
