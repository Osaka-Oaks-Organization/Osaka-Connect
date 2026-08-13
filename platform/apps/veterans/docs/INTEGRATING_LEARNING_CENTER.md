# Integrating the Learning & Reference Center

Phased plan for `/learn` on VeteransConnect — enhance the existing app, avoid
bloat and vendor lock-in.

## Hub layout

```text
/learn
  ├── /learn/java     (examples + quizzes outline)
  ├── /learn/html     (live DOM try-it)
  ├── /learn/sql     (Postgres/Neon-oriented examples)
  └── /learn/design   (contrast + CSS token studio)
```

Lessons: `/learn/{track}/{slug}` — curriculum in `src/lib/learn/curriculum.ts`.

## What is shipped (now)

| Capability                                     | Status                                                 |
| ---------------------------------------------- | ------------------------------------------------------ |
| Route registry + footer reachability           | Done                                                   |
| Full lesson outlines (4 tracks)                | Done                                                   |
| HTML iframe try-it (`HtmlTryIt`)               | Done                                                   |
| Design contrast + token studio (`ColorStudio`) | Done — wired on design lessons                         |
| Mark complete → `learn_user_progress` / memory | Done (`/api/learn/progress`)                           |
| SQL demo runner (`SqlTryIt`)                   | Done (in-memory SELECT demos; not WASM/Neon proxy yet) |
| Java example snippets                          | Done (no JVM sandbox yet)                              |

## Explicitly deferred

| Idea                                | Why deferred                                                    |
| ----------------------------------- | --------------------------------------------------------------- |
| CheerpJ / WASM JVM                  | Heavy image, license/ops cost; literacy track is enough for MVP |
| `/api/learn/java/run` containers    | Needs hardened sandboxing before public exposure                |
| WASM SQLite + Neon proxy SQL runner | Next phase; keep queries illustrative until then                |
| Cryptographic “certificates”        | Do not claim W3Schools-style certification; optional later      |

## Progress schema (Prisma)

```prisma
model LearnUserProgress {
  id          String   @id @default(cuid())
  personId    String   @map("person_id")
  trackId     String   @map("track_id")
  lessonSlug  String   @map("lesson_slug")
  completedAt DateTime @default(now()) @map("completed_at")

  @@unique([personId, trackId, lessonSlug])
  @@map("learn_user_progress")
}
```

Identity stays on Profile Service / IdPs. Progress keys off `person_id`
(ADR-0004), not a separate learn user table.

## Apply DB

```bash
npm run db:push
```

Without `DATABASE_URL`, progress uses in-memory storage for the process.

## Content policy

- Original summaries and starters only — do not paste third-party tutorial text.
- Link out to MDN, PostgreSQL, Oracle, Section 508 for depth.
- Public forms / sandboxes: no CUI, secrets, or PII beyond what the learner types locally in the iframe.
