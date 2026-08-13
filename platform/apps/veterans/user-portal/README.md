# VeteransConnect User Portal (Vite)

React + TypeScript + Vite portal with Tailwind CSS, shadcn-style UI primitives, and an HTML5 CSS Grid shell (sidebar, top nav, hero banner, main container, footer).

Auth and APIs stay on the Next.js BFF (`apps/veterans` on port **3003**). This app is the UI shell; `/api` is proxied to that backend.

## Local (no Docker)

```bash
# from apps/veterans
npm run portal:dev
# → http://localhost:5173
```

Optionally run the Next API in another terminal: `npm run dev` (port 3003).

## Docker live

```bash
# from apps/veterans — requires Docker Desktop running
npm run docker:portal
# Portal: http://localhost:5173
# API:    http://localhost:3003
```

Stop:

```bash
npm run docker:portal:down
```

## Layout

| Area    | Role                      |
| ------- | ------------------------- |
| Sidebar | Primary navigation        |
| Top nav | Page title + mobile menu  |
| Hero    | Welcome banner            |
| Main    | Dashboard / route content |
| Footer  | Links + copyright         |

Routes: `/` (dashboard), `/claims`, `/benefits`, `/forms`, `/facilities`, `/service-history`, `/track`, `/profile`.
