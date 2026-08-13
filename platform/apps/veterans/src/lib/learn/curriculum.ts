/**
 * Learning curriculum — original Osaka Oaks outlines (not third-party copy).
 * Structure mirrors common tutorial TOCs; prose is ours.
 */

export type LearnLesson = {
  slug: string;
  title: string;
  summary: string;
  /** Optional starter for try-it sandboxes */
  starter?: string;
};

export type LearnSection = {
  id: string;
  title: string;
  lessons: LearnLesson[];
};

export type LearnTrack = {
  id: 'java' | 'html' | 'sql' | 'design';
  title: string;
  tagline: string;
  badge: string;
  sections: LearnSection[];
};

export const LEARN_TRACKS: LearnTrack[] = [
  {
    id: 'java',
    title: 'Java',
    tagline: 'Syntax → OOP → collections → I/O → concurrency basics.',
    badge: 'Examples + quizzes',
    sections: [
      {
        id: 'basics',
        title: 'Basics',
        lessons: [
          {
            slug: 'intro',
            title: 'Introduction',
            summary: 'What Java is used for in enterprise and how the JDK fits our stack.',
          },
          {
            slug: 'get-started',
            title: 'Get started',
            summary: 'JDK install options, javac/java, and a minimal Hello World.',
          },
          {
            slug: 'syntax',
            title: 'Syntax',
            summary: 'Classes, main methods, statements, and packages at a glance.',
          },
          {
            slug: 'output',
            title: 'Output',
            summary: 'System.out and formatting console results for debugging.',
          },
          {
            slug: 'comments',
            title: 'Comments',
            summary: 'Single-line, multi-line, and Javadoc conventions.',
          },
          {
            slug: 'variables',
            title: 'Variables',
            summary: 'Declaring locals, finals, and naming conventions.',
          },
          {
            slug: 'data-types',
            title: 'Data types',
            summary: 'Primitives vs references; when to use which.',
          },
          {
            slug: 'type-casting',
            title: 'Type casting',
            summary: 'Widening, narrowing, and safe conversions.',
          },
          {
            slug: 'operators',
            title: 'Operators',
            summary: 'Arithmetic, comparison, logical, and assignment.',
          },
          {
            slug: 'strings',
            title: 'Strings',
            summary: 'Immutability, concatenation, and common String APIs.',
          },
          {
            slug: 'math',
            title: 'Math',
            summary: 'java.lang.Math helpers for numbers and rounding.',
          },
          {
            slug: 'booleans',
            title: 'Booleans',
            summary: 'Truth values and short-circuit evaluation.',
          },
          {
            slug: 'if-else',
            title: 'If / else',
            summary: 'Branching and nesting without deep pyramids.',
          },
          { slug: 'switch', title: 'Switch', summary: 'Classic and modern switch expressions.' },
          {
            slug: 'while',
            title: 'While loops',
            summary: 'Condition-first and do-while patterns.',
          },
          { slug: 'for', title: 'For loops', summary: 'Indexed and enhanced for-each.' },
          {
            slug: 'break-continue',
            title: 'Break / continue',
            summary: 'Early exit and skip without spaghetti.',
          },
          {
            slug: 'arrays',
            title: 'Arrays',
            summary: 'Fixed-length arrays and multidimensional basics.',
          },
        ],
      },
      {
        id: 'methods',
        title: 'Methods',
        lessons: [
          {
            slug: 'methods',
            title: 'Methods',
            summary: 'Defining and calling instance and static methods.',
          },
          {
            slug: 'parameters',
            title: 'Parameters',
            summary: 'Pass-by-value semantics for primitives and references.',
          },
          {
            slug: 'overloading',
            title: 'Overloading',
            summary: 'Same name, different signatures.',
          },
          { slug: 'scope', title: 'Scope', summary: 'Block, method, and class visibility.' },
          {
            slug: 'recursion',
            title: 'Recursion',
            summary: 'Base cases and stack depth awareness.',
          },
        ],
      },
      {
        id: 'oop',
        title: 'Classes & OOP',
        lessons: [
          {
            slug: 'oop',
            title: 'OOP overview',
            summary: 'Encapsulation, inheritance, polymorphism, abstraction.',
          },
          {
            slug: 'classes-objects',
            title: 'Classes / objects',
            summary: 'Instantiation and object identity.',
          },
          { slug: 'attributes', title: 'Attributes', summary: 'Fields vs locals; access levels.' },
          {
            slug: 'class-methods',
            title: 'Class methods',
            summary: 'Behavior that belongs on the type.',
          },
          {
            slug: 'constructors',
            title: 'Constructors',
            summary: 'Initialization and constructor chaining.',
          },
          {
            slug: 'this',
            title: 'this keyword',
            summary: 'Disambiguating fields and forwarding calls.',
          },
          {
            slug: 'modifiers',
            title: 'Modifiers',
            summary: 'public, private, protected, static, final.',
          },
          {
            slug: 'encapsulation',
            title: 'Encapsulation',
            summary: 'Getters/setters and invariant protection.',
          },
          {
            slug: 'inheritance',
            title: 'Inheritance',
            summary: 'extends, overrides, and Liskov-friendly design.',
          },
          {
            slug: 'polymorphism',
            title: 'Polymorphism',
            summary: 'Runtime dispatch via interfaces and subclasses.',
          },
          { slug: 'interfaces', title: 'Interfaces', summary: 'Contracts and default methods.' },
          { slug: 'enums', title: 'Enums', summary: 'Typed constants with behavior.' },
          {
            slug: 'exceptions',
            title: 'Exceptions',
            summary: 'Checked vs unchecked; try / catch / finally.',
          },
          {
            slug: 'try-with-resources',
            title: 'try-with-resources',
            summary: 'AutoCloseable and leak-free I/O.',
          },
        ],
      },
      {
        id: 'collections',
        title: 'Collections',
        lessons: [
          {
            slug: 'collections',
            title: 'Collections overview',
            summary: 'List, Set, Map and when to pick each.',
          },
          { slug: 'arraylist', title: 'ArrayList', summary: 'Dynamic arrays for most list work.' },
          { slug: 'hashmap', title: 'HashMap', summary: 'Key/value lookup and collision basics.' },
          { slug: 'iterator', title: 'Iterator', summary: 'Safe traversal and remove patterns.' },
        ],
      },
    ],
  },
  {
    id: 'html',
    title: 'HTML5',
    tagline: 'Markup, forms, media, and accessible structure — with live try-it.',
    badge: 'Live DOM sandbox',
    sections: [
      {
        id: 'core',
        title: 'Core HTML',
        lessons: [
          {
            slug: 'intro',
            title: 'Introduction',
            summary: 'HTML as structure; CSS/JS as presentation and behavior.',
            starter: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Page Title</title>
</head>
<body>
  <h1>This is a Heading</h1>
  <p>This is a paragraph.</p>
</body>
</html>`,
          },
          {
            slug: 'editors',
            title: 'Editors',
            summary: 'Browser DevTools and what “source of truth” means.',
          },
          {
            slug: 'basic',
            title: 'Basic document',
            summary: 'DOCTYPE, html, head, body — the skeleton every page needs.',
            starter: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Basic</title>
</head>
<body>
  <header><h1>Site name</h1></header>
  <main><p>Main content.</p></main>
</body>
</html>`,
          },
          { slug: 'elements', title: 'Elements', summary: 'Tags, nesting, and void elements.' },
          {
            slug: 'attributes',
            title: 'Attributes',
            summary: 'id, class, href, alt — and why alt matters for 508.',
          },
          {
            slug: 'headings',
            title: 'Headings',
            summary: 'One h1, logical outline, no skipping levels casually.',
          },
          {
            slug: 'paragraphs',
            title: 'Paragraphs',
            summary: 'Text blocks and whitespace behavior.',
          },
          {
            slug: 'links',
            title: 'Links',
            summary: 'Anchors, relative paths, and link purpose text.',
          },
          { slug: 'images', title: 'Images', summary: 'img, srcset basics, and meaningful alt.' },
          {
            slug: 'tables',
            title: 'Tables',
            summary: 'Data tables with th/scope — not layout tables.',
          },
          { slug: 'lists', title: 'Lists', summary: 'ul, ol, and description lists.' },
          {
            slug: 'div-span',
            title: 'Div & span',
            summary: 'Generic boxes vs semantic alternatives.',
          },
          {
            slug: 'semantics',
            title: 'Semantics',
            summary: 'header, nav, main, article, footer for assistive tech.',
          },
          { slug: 'responsive', title: 'Responsive', summary: 'Viewport meta and fluid layouts.' },
        ],
      },
      {
        id: 'forms',
        title: 'Forms',
        lessons: [
          {
            slug: 'forms',
            title: 'Forms',
            summary: 'form, label, and accessible name associations.',
            starter: `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8" /><title>Form</title></head>
<body>
  <form>
    <label for="email">Email</label>
    <input id="email" name="email" type="email" required />
    <button type="submit">Send</button>
  </form>
</body>
</html>`,
          },
          {
            slug: 'input-types',
            title: 'Input types',
            summary: 'text, email, number, date, checkbox, radio.',
          },
          {
            slug: 'form-attributes',
            title: 'Form attributes',
            summary: 'action, method, novalidate, autocomplete.',
          },
        ],
      },
      {
        id: 'media-apis',
        title: 'Media & APIs',
        lessons: [
          {
            slug: 'video-audio',
            title: 'Video & audio',
            summary: 'Native media elements and captions.',
          },
          {
            slug: 'canvas-svg',
            title: 'Canvas & SVG',
            summary: 'When to draw vs when to use vectors.',
          },
          {
            slug: 'web-storage',
            title: 'Web storage',
            summary: 'localStorage vs sessionStorage (never secrets).',
          },
        ],
      },
    ],
  },
  {
    id: 'sql',
    title: 'SQL & Neon Postgres',
    tagline: 'Query language for Postgres — the engine behind our Neon app data.',
    badge: 'Query examples',
    sections: [
      {
        id: 'query',
        title: 'Querying',
        lessons: [
          {
            slug: 'intro',
            title: 'Introduction',
            summary: 'SQL as the language of relational data; Postgres dialect we use.',
          },
          {
            slug: 'select',
            title: 'SELECT',
            summary: 'Projection and reading rows without mutating state.',
          },
          {
            slug: 'where',
            title: 'WHERE',
            summary: 'Filtering with predicates and indexes in mind.',
          },
          {
            slug: 'order-by',
            title: 'ORDER BY',
            summary: 'Stable sorts and LIMIT/OFFSET pagination.',
          },
          { slug: 'and-or-not', title: 'AND / OR / NOT', summary: 'Boolean logic in filters.' },
          { slug: 'insert', title: 'INSERT', summary: 'Adding rows and returning generated ids.' },
          {
            slug: 'update',
            title: 'UPDATE',
            summary: 'Targeted mutations; always constrain with WHERE.',
          },
          { slug: 'delete', title: 'DELETE', summary: 'Soft-delete patterns vs hard delete.' },
          { slug: 'aggregates', title: 'Aggregates', summary: 'COUNT, SUM, AVG, MIN, MAX.' },
          {
            slug: 'group-by',
            title: 'GROUP BY / HAVING',
            summary: 'Rollups and post-aggregate filters.',
          },
          { slug: 'joins', title: 'Joins', summary: 'INNER, LEFT, and why RIGHT/FULL are rarer.' },
          { slug: 'union', title: 'UNION', summary: 'Combining result sets carefully.' },
          { slug: 'case', title: 'CASE', summary: 'Conditional expressions in SELECT.' },
          {
            slug: 'nulls',
            title: 'NULL handling',
            summary: 'IS NULL, COALESCE, and three-valued logic.',
          },
        ],
      },
      {
        id: 'schema',
        title: 'Schema & safety',
        lessons: [
          { slug: 'create-table', title: 'CREATE TABLE', summary: 'Types, defaults, and naming.' },
          {
            slug: 'constraints',
            title: 'Constraints',
            summary: 'PRIMARY KEY, UNIQUE, CHECK, FOREIGN KEY.',
          },
          {
            slug: 'indexes',
            title: 'Indexes',
            summary: 'B-tree indexes and write/read trade-offs.',
          },
          { slug: 'views', title: 'Views', summary: 'Reusable query shapes.' },
          {
            slug: 'injection',
            title: 'SQL injection',
            summary: 'Why parameterized queries are mandatory.',
          },
          {
            slug: 'rls',
            title: 'Row-Level Security',
            summary: 'Tenant isolation for multi-org SaaS (Postgres RLS).',
          },
          {
            slug: 'neon',
            title: 'Neon serverless',
            summary: 'How Neon Postgres maps to our Prisma DATABASE_URL.',
          },
        ],
      },
    ],
  },
  {
    id: 'design',
    title: 'Design tokens & color',
    tagline: 'Color systems, contrast, UTF-8 references — tied to our CSS variables.',
    badge: 'Studio tools',
    sections: [
      {
        id: 'color',
        title: 'Color',
        lessons: [
          {
            slug: 'intro',
            title: 'Color systems',
            summary: 'Named colors vs RGB/HEX/HSL in product UI.',
          },
          { slug: 'hex-rgb', title: 'HEX & RGB', summary: 'Web hex and channel mixing.' },
          { slug: 'hsl', title: 'HSL', summary: 'Hue/saturation/lightness for adjustable themes.' },
          {
            slug: 'contrast',
            title: 'WCAG contrast',
            summary: 'AA/AAA ratios for text on surfaces (508-relevant).',
          },
          {
            slug: 'palettes',
            title: 'Palettes',
            summary: 'Monochrome, complementary, and brand-safe sets.',
          },
          {
            slug: 'tokens',
            title: 'Design tokens',
            summary: 'CSS variables → Tailwind — one change, both portals.',
          },
        ],
      },
      {
        id: 'unicode',
        title: 'UTF-8 & symbols',
        lessons: [
          {
            slug: 'utf8',
            title: 'UTF-8 intro',
            summary: 'Encoding vs glyphs; why charset=utf-8 matters.',
          },
          {
            slug: 'entities',
            title: 'HTML entities',
            summary: 'Safe escaping of &lt; &amp; and friends.',
          },
          {
            slug: 'emoji',
            title: 'Emoji',
            summary: 'When emoji help vs when they hurt accessibility.',
          },
        ],
      },
    ],
  },
];

export function getTrack(id: string): LearnTrack | undefined {
  return LEARN_TRACKS.find((t) => t.id === id);
}

export function getLesson(
  trackId: string,
  slug: string
): { track: LearnTrack; section: LearnSection; lesson: LearnLesson } | null {
  const track = getTrack(trackId);
  if (!track) return null;
  for (const section of track.sections) {
    const lesson = section.lessons.find((l) => l.slug === slug);
    if (lesson) return { track, section, lesson };
  }
  return null;
}

export function allLessons(track: LearnTrack): LearnLesson[] {
  return track.sections.flatMap((s) => s.lessons);
}

export function adjacentLessons(track: LearnTrack, slug: string) {
  const list = allLessons(track);
  const i = list.findIndex((l) => l.slug === slug);
  return {
    prev: i > 0 ? list[i - 1] : null,
    next: i >= 0 && i < list.length - 1 ? list[i + 1] : null,
  };
}
