# Hosted inference migration path

Architecture stays the same. Only the **baseURL** (and API key) change. Everything is OpenAI wire-format, so swapping Ollama for a hosted endpoint is a one-line diff:

```diff
- baseURL: "http://localhost:11434/v1"
+ baseURL: "https://openrouter.ai/api/v1"
```

Or for latency-critical calls:

```diff
+ baseURL: "https://api.groq.com/openai/v1"
```

**GovCon rule:** marketing pages do **not** ship a public AI chatbot. Contracting officers want a named human POC. Use LLM only for internal autofill, rewrite, or staff tools — via `/api/llm`.

Implementation in this repo:

- [`src/lib/llm.ts`](../src/lib/llm.ts) — server-only OpenAI-compatible client
- [`app/api/llm/route.ts`](../app/api/llm/route.ts) — BFF proxy (keys never in the browser)
- [`src/lib/complete-client.ts`](../src/lib/complete-client.ts) — Prompt API when `available`, else `/api/llm`

---

## Layer 1+2 — Hosted inference (open weights)

| Provider               | Free tier (verify current)   | Strength                          | Watch out                           |
| ---------------------- | ---------------------------- | --------------------------------- | ----------------------------------- |
| **Groq** ⭐            | ~30 RPM, often no card       | Lowest first-token latency        | Models deprecated with short notice |
| **OpenRouter** ⭐      | $0/M community models        | One key, failover, multi-provider | Platform fee on paid traffic        |
| Cerebras               | High free throughput         | Sustained tok/s                   | Narrow / preview catalog            |
| Fireworks              | Signup credit / low RPM free | Strong structured output          | Per-token costs add up              |
| Together               | Limited / paid               | Fine-tune + infer                 | Tier-gated models                   |
| DeepInfra              | Credits                      | Low $/token                       | Fewer enterprise features           |
| Cloudflare Workers AI  | Daily neuron quota           | Edge, next to app                 | Smaller catalog                     |
| Hugging Face Inference | Monthly credit               | Widest open-weights               | Complex billing layers              |

**Recommendation for this stack**

1. **OpenRouter as gateway** — one integration, failover when a provider yanks a model.
2. **Groq as fast path** — autofill / query rewrite when ~30 RPM is enough (`LLM_PROVIDER=groq`).
3. **Always Zod `.parse()`** after structured output. “JSON mode” ≠ schema-correct. Prefer providers that support constrained decoding (Fireworks / OpenRouter structured-output routes).

Rate limits change often — re-check before committing a free-tier design.

---

## In-browser without a download

| Option                 | Download    | Verdict                                 |
| ---------------------- | ----------- | --------------------------------------- |
| Chrome/Edge Prompt API | 0 bytes     | Use when `availability === "available"` |
| Transformers.js        | 100 MB–2 GB | Skip                                    |
| WebLLM                 | 1–4 GB      | Skip                                    |
| wllama                 | Varies      | Skip                                    |

Check for **`available`** specifically. **`downloadable`** means the browser would fetch weights — avoid that path.

---

## Hosted equivalents for the rest of the stack

| Layer            | Self-hosted (before) | Hosted (now)                           | Free-tier notes        |
| ---------------- | -------------------- | -------------------------------------- | ---------------------- |
| Embeddings       | nomic-embed / Ollama | Jina, Cohere, Voyage, OpenRouter       | Jina / Cohere free     |
| Document parsing | Docling              | LlamaParse, Unstructured, Reducto      | LlamaParse ~1k pages/d |
| Web → text       | Trafilatura          | **Jina Reader** `r.jina.ai/<url>`      | No key needed          |
| Crawl            | Crawl4AI             | Firecrawl, Apify, ScrapingBee          | Firecrawl credits      |
| Search / RAG API | pgvector only        | Exa, Tavily                            | Free tiers             |
| Vector DB        | pgvector container   | **Neon** (this app), Supabase, Upstash | Neon already in stack  |
| Keyword search   | Meilisearch          | Meili Cloud, Typesense, Algolia        | Meili free             |
| Orchestration    | n8n                  | n8n Cloud, Make, Pipedream             | Limited free           |

Jina Reader (no signup):

```bash
curl https://r.jina.ai/https://example.com/article
# → clean markdown, ready to chunk
```

### Zero-download target stack (this monorepo)

**Neon (Postgres + Prisma)** → **OpenRouter (LLM)** → **Jina (reader / embeddings)** → **optional Firecrawl** → **Next.js BFF** (`/api/llm`).

Identity stays Login.gov / ID.me / Okta + Profile Service — do not replace with Supabase Auth for VeteransConnect.

---

## Three rules when going hosted

1. **Keys never reach the browser.** Only call models from `/api/llm`. Never `NEXT_PUBLIC_OPENROUTER_API_KEY` / `VITE_*`.
2. **Training opt-in.** Free tiers often trade privacy. For documents/PII, set OpenRouter routing `data_collection: "deny"` (see `src/lib/llm.ts`) and read the provider policy.
3. **Cache + rate limit.** Hash input (`sha256`), store extraction results in Neon, cut spend 60–80% on re-processing.

```ts
const key = await sha256(text);
// SELECT result FROM llm_cache WHERE hash = key
// miss → call model → INSERT
```

---

## Env

```bash
# .env.local — server only
OPENROUTER_API_KEY=
# optional fast path
GROQ_API_KEY=
LLM_PROVIDER=openrouter   # or groq
LLM_MODEL=openai/gpt-oss-20b   # override per env; verify free-tier id
LLM_DATA_COLLECTION=deny
```

See also [`FULL_STACK_CLI.md`](./FULL_STACK_CLI.md) and [`WEB_UI_GLOSSARY.md`](./WEB_UI_GLOSSARY.md).
