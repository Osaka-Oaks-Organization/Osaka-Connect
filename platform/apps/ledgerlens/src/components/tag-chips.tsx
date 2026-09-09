'use client';

import { useState } from 'react';
import { formatHashtag, mergeTags, normalizeTag, parseHashtags } from '@/domain/labels';
import { rememberTags, useCachedTags } from '@/lib/label-cache';

export function TagList({ tags }: { tags?: string[] }) {
  const clean = mergeTags(tags);
  if (!clean.length) return null;
  return (
    <span className="tag-list">
      {clean.map((tag) => (
        <span key={tag} className="hash-chip">
          {formatHashtag(tag)}
        </span>
      ))}
    </span>
  );
}

export function TagEditor({
  value,
  onChange,
  placeholder = '#rent #grocery',
}: {
  value: string[];
  onChange: (tags: string[]) => void;
  placeholder?: string;
}) {
  const [draft, setDraft] = useState('');
  const suggestions = useCachedTags();

  function commit(raw: string) {
    const parsed = parseHashtags(raw.startsWith('#') ? raw : `#${raw}`);
    const extra = raw
      .split(/[\s,]+/)
      .map((part) => normalizeTag(part))
      .filter(Boolean);
    const next = mergeTags(value, parsed.tags, extra);
    rememberTags(next);
    onChange(next);
    setDraft('');
  }

  return (
    <div className="tag-editor">
      <div className="tag-list">
        {value.map((tag) => (
          <button
            key={tag}
            type="button"
            className="hash-chip is-on"
            onClick={() => onChange(value.filter((item) => item !== tag))}
          >
            {formatHashtag(tag)} ×
          </button>
        ))}
        <input
          value={draft}
          placeholder={placeholder}
          aria-label="Hashtags"
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ',' || event.key === ' ') {
              event.preventDefault();
              if (draft.trim()) commit(draft);
            }
          }}
          onBlur={() => {
            if (draft.trim()) commit(draft);
          }}
        />
      </div>
      {suggestions.length > 0 ? (
        <div className="tag-suggestions">
          {suggestions
            .filter((tag) => !value.includes(tag))
            .slice(0, 8)
            .map((tag) => (
              <button
                key={tag}
                type="button"
                className="hash-chip"
                onClick={() => {
                  const next = mergeTags(value, [tag]);
                  rememberTags(next);
                  onChange(next);
                }}
              >
                {formatHashtag(tag)}
              </button>
            ))}
        </div>
      ) : null}
    </div>
  );
}