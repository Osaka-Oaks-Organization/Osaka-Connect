# 🏗️ Full-Stack Shared Platform Architecture Summary

A comprehensive architectural blueprint for building a **unified platform** that powers both a **Customer-Facing Portal** and an **Organization/Admin Portal** from a single, shared codebase (80–90% code reuse).

---

## 🎯 1. Core Architectural Strategy

Instead of building two distinct web applications, build **one shared platform** with two tailored user experience layers:

```
                          Shared Core Platform
┌────────────────────────────────────────────────────────────────────────┐
│  Keycloak IAM · PostgreSQL 17 + RLS · NestJS API · Shared Design System  │
│  MinIO Storage · Valkey/BullMQ Jobs · OTel/Grafana · pgvector Search   │
└────────────────────────────────────────────────────────────────────────┘
                    │                                │
                    ▼                                ▼
       Customer-Facing Portal             Organization / Admin Portal
  (Simple, Guided, Mobile-First)       (Dense, Multi-Pane, Keyboard-First)
```

---

## 🎨 2. Dual Experience Design Specification

| Concern            | Customer Portal (B2C / End-User)           | Organization Portal (B2B / Internal Ops)                                        |
| ------------------ | ------------------------------------------ | ------------------------------------------------------------------------------- |
| **Goal**           | Speed, simplicity, minimal cognitive load  | Productivity, data density, rapid processing                                    |
| **Layout Pattern** | Single-column, progressive step wizards    | Multi-pane resizable grid, sidebar + inspector                                  |
| **Data Display**   | Simple cards, visual summaries, step flows | Dense data tables, virtualized grids, inline edits                              |
| **Key UI Tools**   | shadcn/ui, Radix, Motion, React Hook Form  | TanStack Table, TanStack Virtual, Glide Data Grid, cmdk, react-resizable-panels |
| **Input Style**    | Large touch targets, guided inputs         | Keyboard shortcuts, multi-select, bulk operations                               |

---

## 🛡️ 3. Separation of Concerns (The 5-Layer Identity Architecture)

Decouple identity, permissions, and business profiles into clear boundaries:

| Layer                | Responsibility                                       | Technology                           |
| -------------------- | ---------------------------------------------------- | ------------------------------------ |
| **1. Identity**      | Authentication, MFA, SAML/OIDC SSO, Passkeys         | **Keycloak** (Apache 2.0)            |
| **2. Authorization** | Organizations, Workspaces, Teams, Roles, Permissions | **PostgreSQL RBAC + RLS**            |
| **3. Profile**       | User preferences, avatars, notification settings     | **PostgreSQL** (`users`, `profiles`) |
| **4. Business**      | Domain data, documents, cases, billing               | **PostgreSQL 17 + Drizzle ORM**      |
| **5. Audit**         | Immutable event logs, IP, correlation IDs            | **PostgreSQL `audit_logs`**          |

---

## 2. Zero-Lock-In Open-Source Stack

This stack replaces expensive proprietary services with production-ready, open-source alternatives:

| Layer                | Proprietary Pick       | Free / Open-Source Replacement                          | License          |
| -------------------- | ---------------------- | ------------------------------------------------------- | ---------------- |
| **Identity & Auth**  | Okta / Auth0           | **Keycloak** (Self-Hosted)                              | Apache 2.0       |
| **Data Grids**       | AG Grid Enterprise     | **TanStack Table + TanStack Virtual + Glide Data Grid** | MIT              |
| **OCR / Doc AI**     | Azure Doc Intelligence | **Tesseract 5 + PaddleOCR**                             | Apache 2.0       |
| **Object Storage**   | AWS S3 / Cloudflare R2 | **MinIO**                                               | AGPL             |
| **Cache & Queues**   | Redis Cloud            | **Valkey + BullMQ**                                     | BSD / MIT        |
| **Search & Vectors** | Algolia / Pinecone     | **Meilisearch + pgvector**                              | MIT / PostgreSQL |
| **Monitoring**       | Datadog / Sentry Cloud | **OpenTelemetry + Prometheus + Grafana + Loki**         | Apache 2.0       |

---

## 🚀 5. Key Architectural Recommendations

1. **Abstract Identity behind OIDC**: Never bind application code directly to Keycloak SDKs. Authenticate via standard JWT/OIDC claims so identity providers (Azure AD, Okta, Keycloak) can be swapped seamlessly.
2. **Enforce Multi-Tenant Isolation with Postgres RLS**: Protect organization boundaries at the database level (`USING (org_id = current_setting('app.current_org_id')::uuid)`) to prevent cross-tenant data leaks.
3. **Unified Design System**: Maintain a single `@platform/ui` package using Tailwind CSS v4 design tokens and CSS variables so global theme or branding changes propagate across both portals simultaneously.
