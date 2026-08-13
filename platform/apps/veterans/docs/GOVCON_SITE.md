# Feasible stack decisions (Osaka Oaks / VeteransConnect)

## React Router v8 vs Next.js

This app stays on **Next.js App Router** (Vercel, SSR, existing Okta/Login.gov BFF).

We adopted the **feasible** parts of the RR v8 guide without rewriting the router:

| Guide idea        | What we shipped                                 |
| ----------------- | ----------------------------------------------- |
| Route registry    | `src/routes/registry.ts` + `path()`             |
| ≤4 click rule     | `npm run check:depth` / `make check-depth`      |
| ⌘K jump           | `CommandPalette`                                |
| Breadcrumbs       | `Breadcrumbs` from registry                     |
| Credentials strip | `GovCredentialsStrip`                           |
| No splash         | Landing is `/` with CO checklist above the fold |

`react-router` may remain in package.json for future isolated SPAs; **do not mount `RouterProvider` beside the App Router.**

## Free / OSS hosted inference (later)

Server-side only (`/api/...`), Zod validate structured output:

- OpenRouter gateway + Groq for low-latency
- Jina Reader for URL→markdown
- Supabase/Neon pgvector for retrieval
- Browser Prompt API only when `availability === "available"` (no download)

Never put provider keys in `NEXT_PUBLIC_*`.

## GovCon site map

See registry — everything ≤4 clicks (nav + footer):

`/`, `/capabilities/*` (cloud, cyber, data, app-modernization), `/contract-vehicles`,
`/past-performance`, `/certifications`, `/small-business`, `/capability-statement`, `/about`,
`/careers`, `/insights`, `/contact`, `/accessibility`, `/privacy`, `/terms`, `/sitemap`.

Leadership: **Melvin Jarrel Spiller**; partner **Shaun Coombs** (disabled veteran) and his
organization (`NEXT_PUBLIC_PARTNER_ORG_NAME`).

Replace UEI/CAGE via `NEXT_PUBLIC_UEI` / `NEXT_PUBLIC_CAGE` once in SAM.gov. Set
`NEXT_PUBLIC_SDVOSB_HELD=true` only when VetCert confirms.

## Navigation extras (from RR v8 guide, Next-adapted)

| Guide idea                   | File                                 |
| ---------------------------- | ------------------------------------ |
| Colored `#` sections         | `Section.tsx` + `section-tokens.ts`  |
| Hash scroll after lazy paint | `useHashScroll.ts`                   |
| On-this-page rail            | `OnThisPage.tsx` (wired on `/about`) |
| Sitemap (2-click)            | `/sitemap`                           |

Full hosted inference notes: `docs/HOSTED_INFERENCE.md`, `docs/AI_INFERENCE_PROVIDERS.md`.
API: `POST /api/llm` (server keys only). Client: `complete()` in `complete-client.ts`.
