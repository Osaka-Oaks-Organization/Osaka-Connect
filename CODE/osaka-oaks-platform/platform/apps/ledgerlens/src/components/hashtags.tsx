'use client';

import Link from 'next/link';
import {
  colorForTag,
  collectTags,
  formatHashtag,
  slugifyTag,
  tagHref,
} from '@/domain/tags';
import type { FinanceLine } from '@/domain/finance';

export function HashtagChip({
  tag,
  href,
  active,
  count,
}: {
  tag: string;
  href?: string;
  active?: boolean;
  count?: number;
}) {
  const slug = slugifyTag(tag);
  const { bg, fg } = colorForTag(slug);
  const label = formatHashtag(slug);
  const className =
    'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold transition ' +
    (active ? 'ring-2 ring-offset-1 ring-offset-background ring-foreground/40' : 'hover:opacity-90');

  const inner = (
    <>
      <span>{label}</span>
      {typeof count === 'number' ? (
        <span className="opacity-70">{count}</span>
      ) : null}
    </>
  );

  if (href) {
    return (
      <Link
        href={href}
        className={className}
        style={{ backgroundColor: bg, color: fg }}
        title={`Filter by ${label}`}
      >
        {inner}
      </Link>
    );
  }

  return (
    <span className={className} style={{ backgroundColor: bg, color: fg }}>
      {inner}
    </span>
  );
}

export function LineHashtags({
  line,
  basePath = '/transactions',
}: {
  line: FinanceLine;
  basePath?: string;
}) {
  const tags = Array.from(
    new Set(
      [line.flow, line.category, line.source, line.sourceDoc, ...(line.tags ?? [])]
        .filter(Boolean)
        .map((t) => slugifyTag(String(t))),
    ),
  ).filter(Boolean);

  if (!tags.length) return null;

  return (
    <div className="mt-1 flex flex-wrap gap-1">
      {tags.map((tag) => (
        <HashtagChip key={tag} tag={tag} href={tagHref(tag, basePath)} />
      ))}
    </div>
  );
}

export function TagFilterBar({
  lines,
  activeTag,
  basePath = '/transactions',
}: {
  lines: FinanceLine[];
  activeTag?: string | null;
  basePath?: string;
}) {
  const tags = collectTags(lines);
  const active = activeTag ? slugifyTag(activeTag) : null;

  if (!tags.length) {
    return (
      <p className="text-sm text-muted-foreground">
        No hashtags yet. Upload a statement or add a transaction to start routing.
      </p>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Link
        href={basePath}
        className={
          'rounded-full border px-2.5 py-0.5 text-xs font-semibold ' +
          (!active ? 'border-foreground bg-foreground text-background' : 'border-border text-muted-foreground')
        }
      >
        All
      </Link>
      {tags.map(({ tag, count }) => (
        <HashtagChip
          key={tag}
          tag={tag}
          count={count}
          active={active === tag}
          href={tagHref(tag, basePath)}
        />
      ))}
    </div>
  );
}
