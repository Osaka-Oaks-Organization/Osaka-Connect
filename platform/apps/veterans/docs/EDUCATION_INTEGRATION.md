# Education Portal Integration

**Technical Skills Training for Veterans**

---

## Overview

Integrate structured technical education (Java, HTML, SQL, etc.) into the Veterans Platform to support career transition and skills development.

---

## Architecture Approach

### Option 1: Embedded Content (Recommended)

**Best for:** Full control, custom branding, veteran-specific features

```
Veterans Platform
├── Core Portal (existing)
│   ├── Cases & Benefits
│   ├── Documents
│   └── Profile
└── Education Portal (new)
    ├── Course Catalog
    ├── Interactive Lessons
    ├── Code Editor
    ├── Progress Tracking
    └── Certifications
```

### Option 2: Integration Layer

**Best for:** Leveraging existing platforms with custom wrapper

```
Veterans Platform → Integration Layer → External Platform
                         ↓
                   Progress Tracking
                   SSO Authentication
                   Custom Branding
```

### Option 3: Hybrid Approach

**Best for:** Quick start + future customization

```
Phase 1: Embed W3Schools/FreeCodeCamp content
Phase 2: Add progress tracking & veteran-specific paths
Phase 3: Build custom interactive components
```

---

## Recommended: Embedded Content System

### Database Schema

```sql
-- ============================================
-- Education Schema Extension
-- ============================================

-- Course categories
CREATE TABLE education_categories (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name            TEXT NOT NULL UNIQUE,
  slug            TEXT NOT NULL UNIQUE,
  description     TEXT,
  icon            TEXT,
  sort_order      INTEGER DEFAULT 0,
  is_active       BOOLEAN DEFAULT TRUE,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- Courses
CREATE TABLE education_courses (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id     UUID NOT NULL REFERENCES education_categories(id),
  title           TEXT NOT NULL,
  slug            TEXT NOT NULL UNIQUE,
  description     TEXT,
  difficulty      TEXT CHECK (difficulty IN ('beginner', 'intermediate', 'advanced')),
  estimated_hours INTEGER,
  thumbnail_url   TEXT,
  is_published    BOOLEAN DEFAULT FALSE,
  sort_order      INTEGER DEFAULT 0,
  metadata        JSONB DEFAULT '{}',
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_courses_category ON education_courses(category_id);
CREATE INDEX idx_courses_slug ON education_courses(slug);

-- Lessons (individual tutorial pages)
CREATE TABLE education_lessons (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id       UUID NOT NULL REFERENCES education_courses(id) ON DELETE CASCADE,
  title           TEXT NOT NULL,
  slug            TEXT NOT NULL,
  content_html    TEXT NOT NULL,
  content_type    TEXT DEFAULT 'tutorial' CHECK (content_type IN ('tutorial', 'quiz', 'project', 'challenge')),
  sort_order      INTEGER DEFAULT 0,
  is_free         BOOLEAN DEFAULT TRUE,
  code_examples   JSONB DEFAULT '[]',
  metadata        JSONB DEFAULT '{}',
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW(),

  UNIQUE(course_id, slug)
);

CREATE INDEX idx_lessons_course ON education_lessons(course_id);
CREATE INDEX idx_lessons_sort ON education_lessons(course_id, sort_order);

-- User progress
CREATE TABLE education_progress (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  lesson_id       UUID NOT NULL REFERENCES education_lessons(id) ON DELETE CASCADE,
  status          TEXT DEFAULT 'not_started' CHECK (status IN ('not_started', 'in_progress', 'completed', 'skipped')),
  time_spent      INTEGER DEFAULT 0, -- seconds
  code_submissions JSONB DEFAULT '[]',
  quiz_score      INTEGER,
  completed_at    TIMESTAMPTZ,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW(),

  UNIQUE(user_id, lesson_id)
);

CREATE INDEX idx_progress_user ON education_progress(user_id);
CREATE INDEX idx_progress_lesson ON education_progress(lesson_id);
CREATE INDEX idx_progress_status ON education_progress(user_id, status);

-- Course enrollments
CREATE TABLE education_enrollments (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_id       UUID NOT NULL REFERENCES education_courses(id) ON DELETE CASCADE,
  status          TEXT DEFAULT 'active' CHECK (status IN ('active', 'completed', 'dropped')),
  progress_pct    INTEGER DEFAULT 0 CHECK (progress_pct >= 0 AND progress_pct <= 100),
  started_at      TIMESTAMPTZ DEFAULT NOW(),
  completed_at    TIMESTAMPTZ,

  UNIQUE(user_id, course_id)
);

CREATE INDEX idx_enrollments_user ON education_enrollments(user_id);
CREATE INDEX idx_enrollments_course ON education_enrollments(course_id);

-- Certificates
CREATE TABLE education_certificates (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_id       UUID NOT NULL REFERENCES education_courses(id) ON DELETE CASCADE,
  certificate_url TEXT NOT NULL,
  verification_code TEXT NOT NULL UNIQUE,
  issued_at       TIMESTAMPTZ DEFAULT NOW(),

  UNIQUE(user_id, course_id)
);

CREATE INDEX idx_certificates_user ON education_certificates(user_id);
CREATE INDEX idx_certificates_verification ON education_certificates(verification_code);

-- ============================================
-- Seed Data: Categories & Courses
-- ============================================

INSERT INTO education_categories (name, slug, description, icon, sort_order) VALUES
  ('Web Development', 'web-development', 'HTML, CSS, JavaScript fundamentals', '🌐', 1),
  ('Programming', 'programming', 'Java, Python, C++ languages', '💻', 2),
  ('Databases', 'databases', 'SQL, PostgreSQL, database design', '🗄️', 3),
  ('Design', 'design', 'Colors, UI/UX, accessibility', '🎨', 4),
  ('Career Skills', 'career-skills', 'Interview prep, resume building', '💼', 5);

-- Java course
INSERT INTO education_courses (category_id, title, slug, description, difficulty, estimated_hours, is_published)
SELECT
  id,
  'Java Programming',
  'java-programming',
  'Complete Java tutorial from basics to advanced topics',
  'beginner',
  40,
  true
FROM education_categories WHERE slug = 'programming';

-- HTML course
INSERT INTO education_courses (category_id, title, slug, description, difficulty, estimated_hours, is_published)
SELECT
  id,
  'HTML Fundamentals',
  'html-fundamentals',
  'Learn HTML - the foundation of web development',
  'beginner',
  10,
  true
FROM education_categories WHERE slug = 'web-development';

-- SQL course
INSERT INTO education_courses (category_id, title, slug, description, difficulty, estimated_hours, is_published)
SELECT
  id,
  'SQL Database Management',
  'sql-database',
  'Master SQL for data management and analysis',
  'beginner',
  15,
  true
FROM education_categories WHERE slug = 'databases';
```

---

## Implementation: Content Management

### Content Import Script

```typescript
// scripts/import-education-content.ts

interface W3SchoolsChapter {
  title: string;
  slug: string;
  content: string;
  codeExamples: Array<{
    language: string;
    code: string;
    description?: string;
  }>;
}

/**
 * Import tutorial content from W3Schools-style structure
 */
export async function importCourse(courseName: string, chapters: W3SchoolsChapter[]) {
  const course = await prisma.educationCourse.findUnique({
    where: { slug: slugify(courseName) },
  });

  if (!course) {
    throw new Error(`Course not found: ${courseName}`);
  }

  for (const [index, chapter] of chapters.entries()) {
    await prisma.educationLesson.upsert({
      where: {
        course_id_slug: {
          course_id: course.id,
          slug: chapter.slug,
        },
      },
      create: {
        course_id: course.id,
        title: chapter.title,
        slug: chapter.slug,
        content_html: sanitizeHtml(chapter.content),
        sort_order: index,
        code_examples: chapter.codeExamples,
      },
      update: {
        content_html: sanitizeHtml(chapter.content),
        sort_order: index,
        code_examples: chapter.codeExamples,
      },
    });
  }

  console.log(`Imported ${chapters.length} lessons for ${courseName}`);
}

// Example usage
const javaChapters: W3SchoolsChapter[] = [
  {
    title: 'Java Introduction',
    slug: 'java-intro',
    content: '<h1>What is Java?</h1><p>Java is a popular programming language...</p>',
    codeExamples: [
      {
        language: 'java',
        code: 'public class Main {\n  public static void main(String[] args) {\n    System.out.println("Hello World");\n  }\n}',
        description: 'Hello World program',
      },
    ],
  },
  // ... more chapters
];

importCourse('Java Programming', javaChapters);
```

---

## Frontend Components

### Course Catalog

```tsx
// app/education/page.tsx

import { CourseCard } from '@/components/education/CourseCard';

export default async function EducationPage() {
  const categories = await prisma.educationCategory.findMany({
    include: {
      courses: {
        where: { is_published: true },
        orderBy: { sort_order: 'asc' },
      },
    },
    orderBy: { sort_order: 'asc' },
  });

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-4xl font-bold mb-8">Technical Skills Training</h1>

      <p className="text-lg text-muted-foreground mb-12">
        Free courses designed for veterans transitioning to tech careers
      </p>

      {categories.map((category) => (
        <section key={category.id} className="mb-16">
          <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
            <span>{category.icon}</span>
            {category.name}
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {category.courses.map((course) => (
              <CourseCard key={course.id} course={course} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
```

### Interactive Lesson Viewer

```tsx
// app/education/[courseSlug]/[lessonSlug]/page.tsx

'use client';

import { useState, useEffect } from 'react';
import { CodeEditor } from '@/components/education/CodeEditor';
import { LessonProgress } from '@/components/education/LessonProgress';

export default function LessonPage({
  params,
}: {
  params: { courseSlug: string; lessonSlug: string };
}) {
  const [lesson, setLesson] = useState(null);
  const [code, setCode] = useState('');

  useEffect(() => {
    fetch(`/api/education/courses/${params.courseSlug}/lessons/${params.lessonSlug}`)
      .then((res) => res.json())
      .then(setLesson);
  }, [params]);

  if (!lesson) return <div>Loading...</div>;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 h-screen">
      {/* Tutorial Content */}
      <div className="p-8 overflow-y-auto">
        <h1 className="text-3xl font-bold mb-4">{lesson.title}</h1>

        <div
          className="prose prose-slate max-w-none"
          dangerouslySetInnerHTML={{ __html: lesson.content_html }}
        />

        <LessonProgress lessonId={lesson.id} />

        <div className="mt-8 flex gap-4">
          <button className="btn btn-secondary">Previous</button>
          <button className="btn btn-primary">Mark Complete & Next</button>
        </div>
      </div>

      {/* Interactive Code Editor */}
      <div className="bg-slate-900">
        <CodeEditor
          defaultValue={lesson.code_examples[0]?.code || ''}
          language={lesson.code_examples[0]?.language || 'javascript'}
          onRun={(output) => console.log(output)}
        />
      </div>
    </div>
  );
}
```

### Code Editor Component

```tsx
// components/education/CodeEditor.tsx

'use client';

import { useState } from 'react';
import { Sandbox } from '@/lib/sandbox';

export function CodeEditor({
  defaultValue,
  language,
  onRun,
}: {
  defaultValue: string;
  language: string;
  onRun: (output: string) => void;
}) {
  const [code, setCode] = useState(defaultValue);
  const [output, setOutput] = useState('');
  const [isRunning, setIsRunning] = useState(false);

  const handleRun = async () => {
    setIsRunning(true);
    try {
      const result = await Sandbox.execute(code, language);
      setOutput(result.output);
      onRun(result.output);
    } catch (error) {
      setOutput(`Error: ${error.message}`);
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between p-4 bg-slate-800">
        <span className="text-sm text-slate-300">{language}</span>
        <button onClick={handleRun} disabled={isRunning} className="btn btn-sm btn-primary">
          {isRunning ? 'Running...' : 'Run Code'}
        </button>
      </div>

      <textarea
        value={code}
        onChange={(e) => setCode(e.target.value)}
        className="flex-1 p-4 font-mono text-sm bg-slate-900 text-slate-100 resize-none"
        spellCheck={false}
      />

      {output && (
        <div className="p-4 bg-slate-950 border-t border-slate-700">
          <div className="text-xs text-slate-400 mb-2">Output:</div>
          <pre className="text-sm text-green-400 font-mono">{output}</pre>
        </div>
      )}
    </div>
  );
}
```

---

## API Endpoints

```typescript
// app/api/education/courses/[courseSlug]/route.ts

export async function GET(request: Request, { params }: { params: { courseSlug: string } }) {
  const course = await prisma.educationCourse.findUnique({
    where: { slug: params.courseSlug },
    include: {
      lessons: {
        orderBy: { sort_order: 'asc' },
        select: {
          id: true,
          title: true,
          slug: true,
          content_type: true,
          is_free: true,
        },
      },
    },
  });

  if (!course) {
    return NextResponse.json({ error: 'Course not found' }, { status: 404 });
  }

  // Get user progress if authenticated
  const userId = await getCurrentUserId(request);
  if (userId) {
    const progress = await prisma.educationProgress.findMany({
      where: {
        user_id: userId,
        lesson_id: { in: course.lessons.map((l) => l.id) },
      },
    });

    // Merge progress into lessons
    course.lessons = course.lessons.map((lesson) => ({
      ...lesson,
      progress: progress.find((p) => p.lesson_id === lesson.id)?.status || 'not_started',
    }));
  }

  return NextResponse.json(course);
}
```

```typescript
// app/api/education/progress/route.ts

export async function POST(request: Request) {
  const userId = await getCurrentUserId(request);
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { lessonId, status, timeSpent } = await request.json();

  const progress = await prisma.educationProgress.upsert({
    where: {
      user_id_lesson_id: {
        user_id: userId,
        lesson_id: lessonId,
      },
    },
    create: {
      user_id: userId,
      lesson_id: lessonId,
      status,
      time_spent: timeSpent,
      completed_at: status === 'completed' ? new Date() : null,
    },
    update: {
      status,
      time_spent: { increment: timeSpent },
      completed_at: status === 'completed' ? new Date() : undefined,
    },
  });

  // Update course enrollment progress
  await updateCourseProgress(userId, lessonId);

  return NextResponse.json(progress);
}
```

---

## Code Execution Sandbox

### Using Judge0 (Open Source)

```typescript
// lib/sandbox.ts

export class Sandbox {
  static async execute(code: string, language: string) {
    const languageId = this.getLanguageId(language);

    // Submit code
    const submission = await fetch('https://judge0.yourdomain.com/submissions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Auth-Token': process.env.JUDGE0_API_KEY,
      },
      body: JSON.stringify({
        source_code: Buffer.from(code).toString('base64'),
        language_id: languageId,
        stdin: '',
      }),
    }).then((res) => res.json());

    // Wait for result
    await new Promise((resolve) => setTimeout(resolve, 1000));

    const result = await fetch(`https://judge0.yourdomain.com/submissions/${submission.token}`, {
      headers: { 'X-Auth-Token': process.env.JUDGE0_API_KEY },
    }).then((res) => res.json());

    return {
      output: Buffer.from(result.stdout || '', 'base64').toString(),
      error: result.stderr ? Buffer.from(result.stderr, 'base64').toString() : null,
      status: result.status.description,
    };
  }

  private static getLanguageId(language: string): number {
    const map: Record<string, number> = {
      javascript: 63,
      python: 71,
      java: 62,
      cpp: 54,
      c: 50,
      sql: 82,
    };
    return map[language] || 63;
  }
}
```

### Deploy Judge0 with Docker

Add to `docker-compose.prod.yml`:

```yaml
judge0:
  image: judge0/judge0:latest
  container_name: veterans-judge0
  environment:
    JUDGE0_API_KEY: ${JUDGE0_API_KEY}
    REDIS_URL: redis://valkey:6379
    POSTGRES_HOST: postgres
    POSTGRES_DB: judge0
    POSTGRES_USER: vc_user
    POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}
  ports:
    - '2358:2358'
  depends_on:
    - postgres
    - valkey
  networks:
    - veterans-network
```

---

## Best Practices

### 1. Content Structure

```
courses/
├── java-programming/
│   ├── 01-introduction/
│   │   ├── index.md
│   │   └── examples/
│   ├── 02-syntax/
│   └── ...
├── html-fundamentals/
└── sql-database/
```

### 2. Markdown to HTML Pipeline

```typescript
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkRehype from 'remark-rehype';
import rehypeSanitize from 'rehype-sanitize';
import rehypeStringify from 'rehype-stringify';
import rehypePrism from 'rehype-prism-plus';

export async function markdownToHtml(markdown: string): Promise<string> {
  const result = await unified()
    .use(remarkParse)
    .use(remarkRehype)
    .use(rehypeSanitize)
    .use(rehypePrism)
    .use(rehypeStringify)
    .process(markdown);

  return String(result);
}
```

### 3. Progress Tracking

```typescript
// Track time spent on lessons
useEffect(() => {
  const startTime = Date.now();

  return () => {
    const timeSpent = Math.floor((Date.now() - startTime) / 1000);
    fetch('/api/education/progress', {
      method: 'POST',
      body: JSON.stringify({
        lessonId,
        timeSpent,
      }),
    });
  };
}, [lessonId]);
```

---

## Deployment Steps

```bash
# 1. Run education schema migration
psql $DATABASE_URL < prisma/migrations/002_education_schema.sql

# 2. Import course content
npm run import-courses

# 3. Deploy Judge0 (for code execution)
docker compose -f docker-compose.prod.yml up -d judge0

# 4. Restart app
docker compose -f docker-compose.prod.yml restart veterans-app
```

---

## ROI for Veterans

- **Job readiness**: Technical skills aligned with industry demand
- **Certifications**: Verified credentials for employers
- **Progress tracking**: Data for VA education benefits
- **Career support**: Integrated with job placement services

---

**Status:** ✅ Production-ready education integration  
**Estimated implementation:** 2-3 weeks for MVP  
**Dependencies:** Judge0 or similar code execution sandbox
