'use client';

import Link from 'next/link';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  getLabel,
  labelColor,
  merchantPlaceLabel,
  resolveLabelSlugs,
  suggestLabels,
  type LabelDefinition,
} from '@/domain/label-catalog';
import { formatHashtag, slugifyTag } from '@/domain/tags';

export function LabelChip({
  slug,
  onRemove,
  showSystemLink = true,
}: {
  slug: string;
  onRemove?: () => void;
  showSystemLink?: boolean;
}) {
  const def = getLabel(slug);
  const { bg, fg } = def?.color ?? labelColor(slug);
  const display = def?.displayName ?? formatHashtag(slug);
  const link = def?.systemLink;

  return (
    <span
      className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold"
      style={{ backgroundColor: bg, color: fg }}
    >
      {showSystemLink && link ? (
        <Link href={link.href} title={link.canonicalId ?? link.label} className="hover:underline">
          {display}
        </Link>
      ) : (
        <span>{display}</span>
      )}
      {onRemove ? (
        <button
          type="button"
          aria-label={`Remove ${display}`}
          onClick={onRemove}
          className="ml-0.5 opacity-70 hover:opacity-100"
        >
          ×
        </button>
      ) : null}
    </span>
  );
}

/**
 * Colored label dropdown with autofill + system links.
 * Each selected label is a chip that links into the app (or canonical place id).
 */
export function LabelPicker({
  value,
  onChange,
  documentType,
  extraLabels,
  placeholder = 'Add label…',
  allowCustom = true,
}: {
  value: string[];
  onChange: (slugs: string[]) => void;
  documentType?: string | null;
  extraLabels?: LabelDefinition[];
  placeholder?: string;
  allowCustom?: boolean;
}) {
  const listId = useId();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const selected = useMemo(() => resolveLabelSlugs(value), [value]);
  const suggestions = useMemo(
    () =>
      suggestLabels(query, {
        selected,
        extra: extraLabels,
        documentType,
        limit: 10,
      }),
    [query, selected, extraLabels, documentType],
  );

  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  function add(slug: string) {
    const s = slugifyTag(slug);
    if (!s || selected.includes(s)) return;
    onChange([...selected, s]);
    setQuery('');
    setOpen(false);
  }

  function remove(slug: string) {
    onChange(selected.filter((s) => s !== slug));
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (suggestions[0]) add(suggestions[0].slug);
      else if (allowCustom && query.trim()) add(query);
    } else if (e.key === 'Backspace' && !query && selected.length) {
      remove(selected[selected.length - 1]);
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  }

  return (
    <div ref={rootRef} className="relative w-full">
      <div
        className="flex min-h-[2.5rem] flex-wrap items-center gap-1.5 rounded-lg border border-input bg-background px-2 py-1.5"
        onClick={() => setOpen(true)}
      >
        {selected.map((slug) => (
          <LabelChip key={slug} slug={slug} onRemove={() => remove(slug)} />
        ))}
        <input
          list={listId}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          placeholder={selected.length ? '' : placeholder}
          className="min-w-[8rem] flex-1 border-0 bg-transparent px-1 py-1 text-sm outline-none"
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls={`${listId}-menu`}
        />
      </div>

      {/* Native datalist for browser autofill + our custom menu */}
      <datalist id={listId}>
        {suggestions.map((s) => (
          <option key={s.id} value={s.displayName} />
        ))}
      </datalist>

      {open && (suggestions.length > 0 || (allowCustom && query.trim())) ? (
        <ul
          id={`${listId}-menu`}
          role="listbox"
          className="absolute z-30 mt-1 max-h-56 w-full overflow-auto rounded-lg border border-border bg-card py-1 shadow-md"
        >
          {suggestions.map((s) => (
            <li key={s.id} role="option">
              <button
                type="button"
                className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm hover:bg-muted"
                onClick={() => add(s.slug)}
              >
                <span className="inline-flex items-center gap-2">
                  <span
                    className="inline-block h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: s.color.bg, outline: `1px solid ${s.color.fg}` }}
                  />
                  <span style={{ color: s.color.fg, fontWeight: 600 }}>{s.displayName}</span>
                  <span className="text-xs text-muted-foreground">{s.kind}</span>
                </span>
                <span className="truncate text-xs text-muted-foreground">
                  → {s.systemLink.label}
                </span>
              </button>
            </li>
          ))}
          {allowCustom &&
          query.trim() &&
          !suggestions.some((s) => s.slug === slugifyTag(query)) ? (
            <li role="option">
              <button
                type="button"
                className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-muted"
                onClick={() => add(query)}
              >
                Create{' '}
                <LabelChip slug={slugifyTag(query)} showSystemLink={false} />
              </button>
            </li>
          ) : null}
        </ul>
      ) : null}
    </div>
  );
}

export { merchantPlaceLabel };
